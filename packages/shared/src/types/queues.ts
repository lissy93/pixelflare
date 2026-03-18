import type { VariantPreset } from '@pixflare/config';

export interface VariantQueueMessage {
  image_id: string;
  owner: string;
  album_slug: string;
  filename: string;
  variant: VariantPreset;
}
