/**
 * Tests for the Stripe webhook handler
 */

import { Hono } from 'hono';
import { Stripe } from 'stripe';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BILLING } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { createMockEnv, createMockSubscription } from '@/__tests__/utils/test-helpers';
import { handleStripeWebhook } from '@/routes/api/billing-webhook';

const mockSet = vi.fn();

vi.mock('@/lib/db', () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({ where: () => ({ limit: () => Promise.resolve([{ owner: 'alice' }]) }) }),
    }),
    update: () => ({
      set: (values: unknown) => {
        mockSet(values);
        return { where: () => Promise.resolve() };
      },
    }),
  }),
}));

const WEBHOOK_SECRET = 'whsec_test';
const PERIOD_END = 1702592000;
const PERIOD_END_ISO = new Date(PERIOD_END * 1000).toISOString();

const app = new Hono<{ Bindings: Env }>();
app.post('/webhook', handleStripeWebhook);

/** Sends a signed subscription.updated event, then returns what was saved to the user */
async function saveSubscription(subscription: Record<string, unknown>) {
  const payload = JSON.stringify({
    id: 'evt_test',
    object: 'event',
    type: BILLING.WEBHOOK_EVENTS.SUBSCRIPTION_UPDATED,
    data: { object: subscription },
  });
  const signature = await new Stripe('sk_test').webhooks.generateTestHeaderStringAsync({
    payload,
    secret: WEBHOOK_SECRET,
  });

  const res = await app.request(
    '/webhook',
    { method: 'POST', headers: { 'stripe-signature': signature }, body: payload },
    {
      ...createMockEnv(),
      STRIPE_ENABLED: 'true',
      STRIPE_SECRET_KEY: 'sk_test',
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
    }
  );

  expect(await res.json()).toEqual({ received: true });
  expect(mockSet).toHaveBeenCalledOnce();
  return mockSet.mock.calls[0][0];
}

/** A subscription with the period on its item, as Stripe has sent it since 2025-03-31 */
const buildSubscription = (status: string, itemPeriodEnd: number | undefined = PERIOD_END) => ({
  ...createMockSubscription({ status, customer: 'cus_test' }),
  current_period_end: undefined,
  items: {
    data: [
      {
        price: { id: BILLING.STRIPE.PRICES.PRO_MONTHLY },
        current_period_end: itemPeriodEnd,
      },
    ],
  },
});

describe('handleStripeWebhook', () => {
  beforeEach(() => {
    mockSet.mockClear();
  });

  it.each(['active', 'trialing', 'past_due'])(
    'saves the period end from the subscription item when %s',
    async (status) => {
      expect(await saveSubscription(buildSubscription(status))).toMatchObject({
        subscription_status: status,
        subscription_current_period_end: PERIOD_END_ISO,
        plan_tier: 'pro',
      });
    }
  );

  it('falls back to the subscription for endpoints on an older API version', async () => {
    const subscription = { ...buildSubscription('active'), current_period_end: PERIOD_END };
    delete (subscription.items.data[0] as { current_period_end?: number }).current_period_end;

    expect(await saveSubscription(subscription)).toMatchObject({
      subscription_current_period_end: PERIOD_END_ISO,
    });
  });

  // A saved date grants the grace period, which would be a free plan for these
  it.each(['incomplete', 'incomplete_expired', 'unpaid', 'canceled', 'paused'])(
    'does not save a period end when %s',
    async (status) => {
      expect(await saveSubscription(buildSubscription(status))).toMatchObject({
        subscription_status: status,
        subscription_current_period_end: null,
      });
    }
  );
});
