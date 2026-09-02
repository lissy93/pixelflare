import type { VariantPreset } from '@pixflare/config';

export interface ImageResource {
  id: string;
  owner: string;
  filename: string;
  album: string;
  tags: string[];
  urls: {
    default: string;
    variants: Record<string, string>;
    original: string; // r2:// protocol
  };
  upload: {
    upload_url: string;
    expires_at: string;
  } | null;
  info: {
    content_type: string | null;
    size_bytes: number | null;
    width: number | null;
    height: number | null;
  };
  status: {
    uploaded: boolean;
    deleted_at: string | null;
    variants_ready: VariantPreset[];
    is_encrypted: boolean;
  };
  alt: string | null;
  nsfw: boolean;
  license: string;
  visibility: 'public' | 'private' | 'unlisted';
  permission: 'public' | 'private' | 'inherit';
  expiration_date: string | null;
  is_private: boolean;
  is_favourited: boolean;
  created_at: string;
  updated_at: string;
}

export interface AlbumResource {
  album: string;
  title: string;
  description: string | null;
  permission: 'public' | 'private';
  count: number;
  created_at: string;
  updated_at: string;
  cover_url?: string | null;
  color?: string | null;
  is_favourited?: boolean;
}

export interface TagResource {
  tag: string;
  description?: string | null;
  color?: string | null;
  count: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProfileResource {
  owner: string;
  name: string | null;
  profile_picture: string | null;
  bio: string | null;
  website: string | null;
  github: string | null;
  profile_visibility: 'public' | 'private';
}

export interface PublicProfileResource {
  owner: string;
  name: string | null;
  profile_picture: string | null;
  bio: string | null;
  website: string | null;
  github: string | null;
  public_albums_count: number;
  public_images_count: number;
}

export interface ApiKeyResource {
  key_id: string;
  key?: string; // Only present on creation
  name: string | null;
  scopes: string[];
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  allowed_ips: string[] | null;
}

export interface CustomLicenseResource {
  id: string;
  name: string;
  spdx_identifier: string | null;
  copyright_notice: string | null;
  author: string | null;
  attribution_required: boolean;
  commercial_use: boolean;
  derivatives_allowed: boolean;
  share_alike: boolean;
  created_at: string;
  updated_at: string;
}
