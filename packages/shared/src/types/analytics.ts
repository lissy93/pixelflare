export interface UsageStatsResource {
  enabled: boolean;
  period: { start: string; end: string; days: number };
  storage: {
    total_images: number;
    total_bytes: number;
    by_day?: Array<{ date: string; images: number; bytes: number }>;
  };
  bandwidth: {
    total_bytes: number;
    by_day?: Array<{ date: string; bytes: number }>;
    by_variant_by_day?: Array<{ date: string; variant: string; bytes: number }>;
    by_format_by_day?: Array<{ date: string; format: string; bytes: number }>;
  };
  requests: {
    total_count: number;
    by_day?: Array<{ date: string; count: number }>;
    by_variant_by_day?: Array<{ date: string; variant: string; count: number }>;
    by_format_by_day?: Array<{ date: string; format: string; count: number }>;
    by_format?: Record<string, number>;
    by_country?: Record<string, number>;
    by_referrer?: Array<{ referrer: string; count: number; bandwidth_bytes?: number }>;
  };
  image_flow?: Array<{
    owner: string;
    album_slug: string;
    filename: string;
    image_id: string;
    variant: string;
    requests: number;
  }>;
}

export interface ImageStatsResource {
  enabled: boolean;
  image_id: string;
  period: { start: string; end: string; days: number };
  bandwidth: {
    total_bytes: number;
    by_variant: Record<string, number>;
    by_format: Record<string, number>;
    by_day?: Array<{ date: string; bytes: number }>;
  };
  requests: {
    total_count: number;
    by_variant: Record<string, number>;
    by_format: Record<string, number>;
    by_country?: Record<string, number>;
    by_referrer?: Array<{ referrer: string; count: number; bandwidth_bytes?: number }>;
    by_day?: Array<{ date: string; count: number }>;
  };
}

export interface ImageFlowRow {
  owner: string;
  album_slug: string;
  filename: string;
  image_id: string;
  variant: string;
  requests: number;
}

export interface UsageLimitCheck {
  allowed: boolean;
  current: number;
  limit: number | null;
  percentage: number;
  plan: string;
}

export interface UsageLimitInfo {
  enabled: boolean;
  current: number;
  limit: number | null;
  percentage: number;
  plan: string;
  grace_percentage: number;
}
