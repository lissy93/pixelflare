/**
 * Webhook Service - Internal Types
 */

import type { Webhook } from '@database';
import type { WebhookEvent } from '@pixflare/shared/types';

// Configuration constants
export const WEBHOOK_CONFIG = {
  MAX_WEBHOOKS_PER_USER: 10,
  MAX_FAILURE_COUNT: 10, // Auto-disable after this many consecutive failures
  DELIVERY_TIMEOUT_MS: 10000, // 10 second timeout for HTTP requests
  RETRY_DELAYS: [30, 300, 1800], // 30s, 5min, 30min
  MAX_RETRIES: 3,
  MAX_RESPONSE_SIZE: 1024, // Truncate response body to 1KB
  MAX_DELIVERY_HISTORY: 100, // Max delivery records to return
  SECRET_BYTES: 32, // 32 bytes = 64 hex characters
} as const;

// Webhook with parsed events array
export interface WebhookWithEvents extends Omit<Webhook, 'events'> {
  events: WebhookEvent[];
}

// Delivery result
export interface DeliveryResult {
  success: boolean;
  status: number;
  response?: string;
  duration_ms: number;
  error?: string;
}
