/**
 * Billing API Routes
 * Stripe subscription management endpoints
 */

import { users } from '@database';
import { eq } from 'drizzle-orm';
import {
  BILLING,
  isBillingEnabled,
  getPlanConfig,
  getStripePriceId,
  type PlanTier,
} from '@pixflare/config';
import type {
  SubscriptionInfo,
  BillingPlanInfo,
  CheckoutSessionResponse,
  PortalSessionResponse,
  CreateCheckoutRequest,
} from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { createRouter } from '@/lib/router';
import { checkAndUpdateSponsorStatus } from '@/lib/sponsor-access';
import { getLogger } from '@/middleware/logging';

export const billingRouter = createRouter();

/**
 * GET /billing/subscription
 * Get comprehensive billing info including subscription, invoices, and payment method
 */
billingRouter.get('/subscription', async (c) => {
  const auth = c.get('auth');
  const logger = getLogger(c);

  if (!isBillingEnabled(c.env)) {
    return c.json<SubscriptionInfo>({
      plan_tier: 'free',
      status: null,
      current_period_start: null,
      current_period_end: null,
      cancel_at_period_end: false,
      canceled_at: null,
      billing_cycle: null,
      price_usd: 0,
      invoices: [],
      payment_method: null,
    });
  }

  try {
    const db = getDb(c.env.DB);
    const userResult = await db.select().from(users).where(eq(users.owner, auth.owner)).limit(1);

    if (userResult.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = userResult[0];

    // Check and update sponsor status
    const sponsorCheck = await checkAndUpdateSponsorStatus(
      c.env,
      db,
      c.env.KV_CACHE,
      auth.owner,
      user.authjs_user_id
    );

    // Use updated plan tier from sponsor check
    const planTier = sponsorCheck.planTier;
    const planConfig = getPlanConfig(planTier);

    logger.debug('User subscription data from DB', {
      plan_tier: planTier,
      is_sponsor: sponsorCheck.isSponsor,
      stripe_subscription_id: user.stripe_subscription_id,
      subscription_status: user.subscription_status,
      billing_cycle: user.billing_cycle,
    });

    // Default response for free/sponsor users
    const response: SubscriptionInfo = {
      plan_tier: planTier,
      status: user.subscription_status,
      current_period_start: null,
      current_period_end: user.subscription_current_period_end,
      cancel_at_period_end: !!user.cancel_at_period_end,
      canceled_at: null,
      billing_cycle: (user.billing_cycle as 'monthly' | 'annual') || null,
      price_usd: 0,
      invoices: [],
      payment_method: null,
      is_sponsor: sponsorCheck.isSponsor,
    };

    // Fetch additional data from Stripe if user has active subscription
    if (user.stripe_subscription_id && c.env.STRIPE_SECRET_KEY) {
      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(c.env.STRIPE_SECRET_KEY, {
        apiVersion: '2025-12-15.clover',
      });

      try {
        // Fetch subscription details
        const subscription = await stripe.subscriptions.retrieve(user.stripe_subscription_id);

        const billingCycle = user.billing_cycle as 'monthly' | 'annual';
        const priceUsd =
          billingCycle === 'annual' ? planConfig.price_annual_usd : planConfig.price_monthly_usd;

        // Get timestamps from subscription items (API version 2025-12-15.clover structure)
        const subscriptionItem = subscription.items?.data?.[0];
        if (
          subscriptionItem?.current_period_start &&
          typeof subscriptionItem.current_period_start === 'number'
        ) {
          response.current_period_start = new Date(
            subscriptionItem.current_period_start * 1000
          ).toISOString();
        }
        if (
          subscriptionItem?.current_period_end &&
          typeof subscriptionItem.current_period_end === 'number'
        ) {
          response.current_period_end = new Date(
            subscriptionItem.current_period_end * 1000
          ).toISOString();
        }

        response.cancel_at_period_end = subscription.cancel_at_period_end || false;
        response.canceled_at =
          subscription.canceled_at && typeof subscription.canceled_at === 'number'
            ? new Date(subscription.canceled_at * 1000).toISOString()
            : null;
        response.billing_cycle = billingCycle;
        response.price_usd = priceUsd;

        // Fetch invoices (last 12)
        if (user.stripe_customer_id) {
          const invoices = await stripe.invoices.list({
            customer: user.stripe_customer_id,
            limit: 12,
          });

          response.invoices = invoices.data.map((inv) => ({
            id: inv.id,
            amount_paid: inv.amount_paid / 100,
            amount_due: inv.amount_due / 100,
            status: inv.status || 'unknown',
            created: new Date(inv.created * 1000).toISOString(),
            invoice_pdf: inv.invoice_pdf || null,
            hosted_invoice_url: inv.hosted_invoice_url || null,
          }));

          // Fetch default payment method
          if (subscription.default_payment_method) {
            const pmId =
              typeof subscription.default_payment_method === 'string'
                ? subscription.default_payment_method
                : subscription.default_payment_method.id;

            const paymentMethod = await stripe.paymentMethods.retrieve(pmId);

            if (paymentMethod.card) {
              response.payment_method = {
                type: paymentMethod.type,
                last4: paymentMethod.card.last4,
                brand: paymentMethod.card.brand,
                exp_month: paymentMethod.card.exp_month,
                exp_year: paymentMethod.card.exp_year,
              };
            }
          }
        }
      } catch (stripeError) {
        const errorMsg = stripeError instanceof Error ? stripeError.message : String(stripeError);
        logger.warn(
          `Failed to fetch Stripe data: ${errorMsg} (subId: ${user.stripe_subscription_id})`
        );
      }
    }

    return c.json(response);
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error('Failed to get subscription info', error);
    throw new ValidationError('Failed to retrieve subscription', { reason: 'database_error' });
  }
});

/**
 * GET /billing/plans
 * Get all available billing plans
 */
billingRouter.get('/plans', async (c) => {
  const auth = c.get('auth');

  if (!isBillingEnabled(c.env)) {
    return c.json<BillingPlanInfo[]>([]);
  }

  try {
    const db = getDb(c.env.DB);
    const userResult = await db.select().from(users).where(eq(users.owner, auth.owner)).limit(1);

    // Check and update sponsor status
    let currentPlan: PlanTier = 'free';
    if (userResult.length > 0) {
      const user = userResult[0];
      const sponsorCheck = await checkAndUpdateSponsorStatus(
        c.env,
        db,
        c.env.KV_CACHE,
        auth.owner,
        user.authjs_user_id
      );
      currentPlan = sponsorCheck.planTier;
    }

    const plans: BillingPlanInfo[] = Object.entries(BILLING.PLANS).map(([tier, config]) => ({
      tier,
      name: config.name,
      price_monthly_usd: config.price_monthly_usd,
      price_annual_usd: config.price_annual_usd,
      stripe_price_monthly:
        'stripe_price_monthly' in config ? config.stripe_price_monthly : undefined,
      stripe_price_annual: 'stripe_price_annual' in config ? config.stripe_price_annual : undefined,
      max_images: config.MAX_IMAGES,
      features: [...config.features], // Copy to mutable array
      is_current: tier === currentPlan,
    }));

    return c.json(plans);
  } catch (error) {
    const logger = getLogger(c);
    logger.error('Failed to get plans', error);
    throw new ValidationError('Failed to retrieve plans', { reason: 'database_error' });
  }
});

/**
 * POST /billing/create-checkout-session
 * Create a Stripe Checkout session for subscription
 */
billingRouter.post('/create-checkout-session', async (c) => {
  const auth = c.get('auth');
  const logger = getLogger(c);

  if (!isBillingEnabled(c.env)) {
    throw new ValidationError('Billing is not enabled on this instance', {
      reason: 'billing_disabled',
    });
  }

  if (!c.env.STRIPE_SECRET_KEY) {
    throw new ValidationError('Stripe is not configured', { reason: 'stripe_not_configured' });
  }

  try {
    const body = await c.req.json<CreateCheckoutRequest>();
    const { price_id, plan_tier, billing_cycle } = body;

    if (!price_id || !plan_tier || !billing_cycle) {
      throw new ValidationError('Missing required fields', {
        required: ['price_id', 'plan_tier', 'billing_cycle'],
      });
    }

    if (!['starter', 'pro'].includes(plan_tier)) {
      throw new ValidationError('Invalid plan tier', { tier: plan_tier });
    }

    if (!['monthly', 'annual'].includes(billing_cycle)) {
      throw new ValidationError('Invalid billing cycle', { cycle: billing_cycle });
    }

    // Verify price_id matches the plan
    const expectedPriceId = getStripePriceId(plan_tier, billing_cycle);
    if (price_id !== expectedPriceId) {
      throw new ValidationError('Price ID mismatch', {
        expected: expectedPriceId,
        received: price_id,
      });
    }

    const db = getDb(c.env.DB);
    const userResult = await db.select().from(users).where(eq(users.owner, auth.owner)).limit(1);

    if (userResult.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = userResult[0];

    // Import Stripe
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(c.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-12-15.clover',
    });

    // Create or retrieve Stripe customer
    let customerId = user.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: auth.email || undefined,
        metadata: {
          owner: auth.owner,
        },
      });
      customerId = customer.id;

      // Save customer ID to database
      await db
        .update(users)
        .set({
          stripe_customer_id: customerId,
          updated_at: new Date().toISOString(),
        })
        .where(eq(users.owner, auth.owner));

      logger.info('Created Stripe customer', { customerId, owner: auth.owner });
    }

    // Create checkout session
    // Use CDN_PUBLIC_HOST for base domain (e.g., pixelflare.cc)
    const baseUrl = c.env.CDN_PUBLIC_HOST?.startsWith('http')
      ? c.env.CDN_PUBLIC_HOST
      : `https://${c.env.CDN_PUBLIC_HOST}`;
    const successUrl = `${baseUrl}${BILLING.CHECKOUT.SUCCESS_PATH}`;
    const cancelUrl = `${baseUrl}${BILLING.CHECKOUT.CANCEL_PATH}`;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: price_id,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      subscription_data: {
        metadata: {
          plan_tier,
          billing_cycle,
        },
      },
      metadata: {
        owner: auth.owner,
        plan_tier,
        billing_cycle,
      },
    });

    logger.info('Created checkout session', {
      sessionId: session.id,
      customerId,
      plan_tier,
      billing_cycle,
    });

    return c.json<CheckoutSessionResponse>({ url: session.url! });
  } catch (error) {
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      throw error;
    }
    logger.error('Failed to create checkout session', error);
    throw new ValidationError('Failed to create checkout session', {
      reason: error instanceof Error ? error.message : 'unknown_error',
    });
  }
});

/**
 * POST /billing/create-portal-session
 * Create a Stripe Customer Portal session
 */
billingRouter.post('/create-portal-session', async (c) => {
  const auth = c.get('auth');
  const logger = getLogger(c);

  if (!isBillingEnabled(c.env)) {
    throw new ValidationError('Billing is not enabled on this instance', {
      reason: 'billing_disabled',
    });
  }

  if (!c.env.STRIPE_SECRET_KEY) {
    throw new ValidationError('Stripe is not configured', { reason: 'stripe_not_configured' });
  }

  try {
    const db = getDb(c.env.DB);
    const userResult = await db.select().from(users).where(eq(users.owner, auth.owner)).limit(1);

    if (userResult.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = userResult[0];

    if (!user.stripe_customer_id) {
      throw new ValidationError('No billing account found', {
        message: 'Please subscribe to a plan first',
      });
    }

    // Import Stripe
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(c.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-12-15.clover',
    });

    const baseUrl = c.env.CDN_PUBLIC_HOST?.startsWith('http')
      ? c.env.CDN_PUBLIC_HOST
      : `https://${c.env.CDN_PUBLIC_HOST}`;
    const returnUrl = `${baseUrl}/app/settings/usage`;

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: returnUrl,
    });

    logger.info('Created portal session', {
      customerId: user.stripe_customer_id,
      owner: auth.owner,
    });

    return c.json<PortalSessionResponse>({ url: session.url });
  } catch (error) {
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      throw error;
    }
    logger.error('Failed to create portal session', error);
    throw new ValidationError('Failed to create portal session', {
      reason: error instanceof Error ? error.message : 'unknown_error',
    });
  }
});

/**
 * POST /billing/webhook
 * Handle Stripe webhook events
 */
// Note: Webhook handler is in index.ts (mounted before auth middleware)
// to allow Stripe to POST without authentication
