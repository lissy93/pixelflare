export type WebhookEvent =
  | 'image.uploaded'
  | 'image.updated'
  | 'image.deleted'
  | 'image.permanently_deleted'
  | 'image.restored'
  | 'album.created'
  | 'album.updated'
  | 'album.deleted';

export interface WebhookResource {
  id: string;
  url: string;
  events: WebhookEvent[];
  description: string | null;
  enabled: boolean;
  failure_count: number;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
  secret?: string; // Only returned on creation
}

export interface WebhookDeliveryResource {
  id: string;
  event_type: string;
  status: number;
  duration_ms: number | null;
  attempt: number;
  delivered_at: string;
}

export interface CreateWebhookRequest {
  url: string;
  events: WebhookEvent[];
  description?: string;
}

export interface UpdateWebhookRequest {
  url?: string;
  events?: WebhookEvent[];
  description?: string | null;
  enabled?: boolean;
}

export interface WebhookQueueMessage {
  webhook_id: string;
  owner: string;
  event_type: WebhookEvent;
  payload: Record<string, unknown>;
  retry_count?: number;
  triggered_at: string;
}
