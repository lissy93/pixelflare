/**
 * Stripe Webhook Handler
 *
 * Processes Stripe webhook events for subscription lifecycle management
 * This handler MUST be mounted BEFORE auth middleware as Stripe webhooks
 * use signature verification instead of Bearer tokens
 */

import { users } from '@database';
import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import type { Stripe } from 'stripe';
import {
  BILLING,
  getPlanTierFromPriceId,
  isSubscriptionActive,
  type SubscriptionStatus,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { createLogger } from '@/lib/logger';

/**
 * Handle Stripe webhook events
 * POST /billing/webhook
 */
export async function handleStripeWebhook(c: Context<{ Bindings: Env }>) {
  const logger = createLogger({ operation: 'stripe-webhook' });

  // Verify billing is enabled
  if (c.env.STRIPE_ENABLED !== 'true') {
    return c.json({ received: false, error: 'Billing not enabled' }, 400);
  }

  if (!c.env.STRIPE_SECRET_KEY || !c.env.STRIPE_WEBHOOK_SECRET) {
    return c.json({ received: false, error: 'Stripe not configured' }, 500);
  }

  try {
    // Verify webhook signature
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(c.env.STRIPE_SECRET_KEY, {
      apiVersion: BILLING.STRIPE.API_VERSION,
    });

    const signature = c.req.header('stripe-signature');
    if (!signature) {
      logger.warn('Missing Stripe signature');
      return c.json({ received: false, error: 'Missing signature' }, 400);
    }

    const body = await c.req.text();
    const event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      c.env.STRIPE_WEBHOOK_SECRET
    );
    logger.info('Processing webhook event', { type: event.type, id: event.id });

    const db = getDb(c.env.DB);

    // Process event based on type
    switch (event.type) {
      case BILLING.WEBHOOK_EVENTS.SUBSCRIPTION_CREATED:
      case BILLING.WEBHOOK_EVENTS.SUBSCRIPTION_UPDATED:
        await handleSubscriptionUpdate(event, db, logger);
        break;

      case BILLING.WEBHOOK_EVENTS.SUBSCRIPTION_DELETED:
        await handleSubscriptionDeleted(event, db, logger);
        break;

      case BILLING.WEBHOOK_EVENTS.PAYMENT_FAILED:
        await handlePaymentFailed(event, db, logger);
        break;

      case BILLING.WEBHOOK_EVENTS.PAYMENT_SUCCEEDED:
        await handlePaymentSucceeded(event, db, logger);
        break;

      default:
        logger.info('Unhandled webhook event type', { type: event.type });
    }

    return c.json({ received: true });
  } catch (error) {
    // Log error for manual review
    logger.error('Webhook processing failed', error);

    // Return 400 only for signature verification failures
    if (error instanceof Error && error.message.includes('signature')) {
      return c.json({ received: false, error: 'Invalid signature' }, 400);
    }

    // Return 200 for processing errors to acknowledge receipt
    // This prevents Stripe from retrying non-transient errors
    // Errors are logged and should be monitored/alerted
    return c.json({ received: true, error: 'Processing failed - logged for review' });
  }
}

/**
 * Handle subscription created/updated events
 */
async function handleSubscriptionUpdate(
  event: Stripe.Event,
  db: ReturnType<typeof getDb>,
  logger: ReturnType<typeof createLogger>
) {
  const subscription = event.data.object as Stripe.Subscription;
  const customerId =
    typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
  const subscriptionId = subscription.id;
  const status = subscription.status;

  // Lives on the items since API version 2025-03-31, but older webhook endpoints still send it here
  const periodEnd =
    subscription.items?.data[0]?.current_period_end ??
    (subscription as { current_period_end?: number | null }).current_period_end;

  // A future date grants the grace period, so skip it if never paid for or out of retries
  const isPaidFor =
    isSubscriptionActive(status as SubscriptionStatus) ||
    status === BILLING.SUBSCRIPTION_STATUS.PAST_DUE;

  let currentPeriodEnd: string | null = null;
  if (periodEnd && isPaidFor) {
    try {
      currentPeriodEnd = new Date(periodEnd * 1000).toISOString();
    } catch {
      logger.warn('Invalid current_period_end', { value: periodEnd });
    }
  }

  // CRITICAL: Determine plan from price ID (source of truth)
  const priceId = subscription.items?.data[0]?.price?.id;
  const planInfo = priceId ? getPlanTierFromPriceId(priceId) : null;

  // Use price ID lookup as source of truth, metadata as fallback, default to free
  const planTier = planInfo?.tier || subscription.metadata?.plan_tier || 'free';
  const billingCycle =
    planInfo?.cycle ||
    subscription.metadata?.billing_cycle ||
    subscription.items?.data[0]?.plan?.interval;

  // CRITICAL: If we couldn't determine plan tier from price or metadata, log error for manual review
  if (
    planTier === 'free' &&
    status === 'active' &&
    !planInfo &&
    !subscription.metadata?.plan_tier
  ) {
    logger.error('Cannot determine plan tier for active subscription - defaulting to free', {
      subscriptionId,
      priceId,
      metadata: subscription.metadata,
      status,
    });
  }

  // Normalize billing cycle
  const normalizedCycle =
    billingCycle === 'year' ? 'annual' : billingCycle === 'month' ? 'monthly' : billingCycle;

  const cancelAtPeriodEnd = subscription.cancel_at_period_end || false;

  // Find user by Stripe customer ID
  const userResult = await db
    .select()
    .from(users)
    .where(eq(users.stripe_customer_id, customerId))
    .limit(1);

  if (userResult.length > 0) {
    // Update user subscription information
    await db
      .update(users)
      .set({
        stripe_subscription_id: subscriptionId,
        subscription_status: status,
        subscription_current_period_end: currentPeriodEnd,
        plan_tier: planTier,
        billing_cycle: normalizedCycle,
        cancel_at_period_end: cancelAtPeriodEnd,
        updated_at: new Date().toISOString(),
      })
      .where(eq(users.stripe_customer_id, customerId));

    logger.info('Updated subscription', {
      customerId,
      subscriptionId,
      status,
      planTier,
      billingCycle: normalizedCycle,
      cancelAtPeriodEnd,
    });
  } else {
    logger.warn('User not found for customer', { customerId });
  }
}

/**
 * Handle subscription deleted event
 */
async function handleSubscriptionDeleted(
  event: Stripe.Event,
  db: ReturnType<typeof getDb>,
  logger: ReturnType<typeof createLogger>
) {
  const subscription = event.data.object as Stripe.Subscription;
  const customerId =
    typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;

  await db
    .update(users)
    .set({
      stripe_subscription_id: null,
      subscription_status: 'canceled',
      plan_tier: 'free',
      billing_cycle: null,
      cancel_at_period_end: false,
      updated_at: new Date().toISOString(),
    })
    .where(eq(users.stripe_customer_id, customerId));

  logger.info('Subscription canceled', { customerId });
}

/**
 * Handle payment failed event
 */
async function handlePaymentFailed(
  event: Stripe.Event,
  db: ReturnType<typeof getDb>,
  logger: ReturnType<typeof createLogger>
) {
  const invoice = event.data.object as Stripe.Invoice;
  const customerId =
    typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id || '';

  await db
    .update(users)
    .set({
      subscription_status: 'past_due',
      updated_at: new Date().toISOString(),
    })
    .where(eq(users.stripe_customer_id, customerId));

  logger.warn('Payment failed', { customerId });
}

/**
 * Handle payment succeeded event
 */
async function handlePaymentSucceeded(
  event: Stripe.Event,
  db: ReturnType<typeof getDb>,
  logger: ReturnType<typeof createLogger>
) {
  const invoice = event.data.object as Stripe.Invoice;
  const customerId =
    typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id || '';

  await db
    .update(users)
    .set({
      subscription_status: 'active',
      updated_at: new Date().toISOString(),
    })
    .where(eq(users.stripe_customer_id, customerId));

  logger.info('Payment succeeded', { customerId });
}
