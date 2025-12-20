/**
 * Billing API
 *
 * Stripe subscription and billing management operations
 */

import type {
  SubscriptionInfo,
  BillingPlanInfo,
  CheckoutSessionResponse,
  PortalSessionResponse,
  CreateCheckoutRequest,
} from '@pixflare/shared/types';
import { apiRequest } from '../request';

/**
 * Get current subscription information
 */
export async function getSubscription(fetch?: typeof globalThis.fetch): Promise<SubscriptionInfo> {
  return apiRequest('/v1/billing/subscription', {
    errorContext: 'Get subscription',
    fetch,
  });
}

/**
 * Get all available billing plans
 */
export async function getBillingPlans(fetch?: typeof globalThis.fetch): Promise<BillingPlanInfo[]> {
  return apiRequest('/v1/billing/plans', {
    errorContext: 'Get billing plans',
    fetch,
  });
}

/**
 * Create a Stripe Checkout session to start/change subscription
 */
export async function createCheckoutSession(
  request: CreateCheckoutRequest,
  fetch?: typeof globalThis.fetch
): Promise<CheckoutSessionResponse> {
  return apiRequest('/v1/billing/create-checkout-session', {
    method: 'POST',
    body: JSON.stringify(request),
    errorContext: 'Create checkout session',
    fetch,
  });
}

/**
 * Create a Stripe Customer Portal session for managing billing
 */
export async function createPortalSession(
  fetch?: typeof globalThis.fetch
): Promise<PortalSessionResponse> {
  return apiRequest('/v1/billing/create-portal-session', {
    method: 'POST',
    errorContext: 'Create portal session',
    fetch,
  });
}
