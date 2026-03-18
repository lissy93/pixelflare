export interface InvoiceInfo {
  id: string;
  amount_paid: number;
  amount_due: number;
  status: string;
  created: string;
  invoice_pdf: string | null;
  hosted_invoice_url: string | null;
}

export interface PaymentMethodInfo {
  type: string;
  last4: string;
  brand: string;
  exp_month?: number;
  exp_year?: number;
}

export interface SubscriptionInfo {
  plan_tier: string;
  status: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  billing_cycle: 'monthly' | 'annual' | null;
  price_usd: number;
  invoices: InvoiceInfo[];
  payment_method: PaymentMethodInfo | null;
  is_sponsor?: boolean;
}

export interface BillingPlanInfo {
  tier: string;
  name: string;
  price_monthly_usd: number;
  price_annual_usd: number;
  stripe_price_monthly?: string;
  stripe_price_annual?: string;
  max_images: number;
  features: string[];
  is_current: boolean;
}

export interface CheckoutSessionResponse {
  url: string;
}

export interface PortalSessionResponse {
  url: string;
}

export interface CreateCheckoutRequest {
  price_id: string;
  plan_tier: 'starter' | 'pro';
  billing_cycle: 'monthly' | 'annual';
}
