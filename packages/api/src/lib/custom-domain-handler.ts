/**
 * Custom Domain Handler
 * Handles routing logic for custom domains
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { extractRequestedFormat } from '@pixflare/shared';
import { getCustomDomainByHostname } from '../services/custom-domains/queries';
import { getCachedOwner } from '../services/custom-domains/verification';
import type { Database } from './db';

interface CustomDomainResult {
  isCustomDomain: boolean;
  owner?: string;
  isActive?: boolean;
}

/**
 * Check if the request is for a custom domain and get the owner
 */
export async function resolveCustomDomain(
  hostname: string,
  kv: KVNamespace,
  db: Database,
  defaultHosts: string[]
): Promise<CustomDomainResult> {
  if (defaultHosts.includes(hostname)) {
    return { isCustomDomain: false };
  }

  const cachedOwner = await getCachedOwner(kv, hostname);
  if (cachedOwner) {
    return {
      isCustomDomain: true,
      owner: cachedOwner,
      isActive: true,
    };
  }

  const domainRecord = await getCustomDomainByHostname(db, hostname);
  if (!domainRecord) {
    return { isCustomDomain: false };
  }

  if (domainRecord.status !== 'active') {
    return {
      isCustomDomain: true,
      isActive: false,
    };
  }

  return {
    isCustomDomain: true,
    owner: domainRecord.owner,
    isActive: true,
  };
}

/**
 * Parse custom domain path
 * Supports:
 * - / - Profile landing page
 * - /u/:owner/* - Profile pages (proxied and rewritten)
 * - /:id - Image by ID
 * - /:id/:variant - Image by ID with variant
 * - /:album/:filename - Image in album
 * - /:album/:filename/:variant - Image in album with variant
 */
export function parseCustomDomainPath(
  pathname: string,
  owner?: string
): {
  type: 'id' | 'album' | 'profile' | 'profile-path' | 'invalid';
  imageId?: string;
  album?: string;
  filename?: string;
  variant?: string;
  profilePath?: string;
} {
  const parts = pathname.split('/').filter(Boolean);

  // Check for /u/{owner}/* pattern - these are profile pages that need proxying
  if (owner && parts.length >= 2 && parts[0] === 'u' && parts[1] === owner) {
    return {
      type: 'profile-path',
      profilePath: pathname,
    };
  }

  if (parts.length === 0) {
    return { type: 'profile' };
  }

  // Check if first part is a 6-character alphanumeric ID (short format)
  // Support format extensions: "abc123" or "abc123.webp"
  // IDs are exactly 6 alphanumeric characters (base filename without extension)
  if (parts.length === 1) {
    const { baseFilename } = extractRequestedFormat(parts[0]);
    if (baseFilename.length === 6 && /^[a-zA-Z0-9]{6}$/.test(baseFilename)) {
      return { type: 'id', imageId: parts[0] }; // Keep full imageId with extension
    }
  }

  // Short format with variant: /:id/:variant
  // Support format extensions: "abc123/w1024" or "abc123.webp/w1024"
  if (parts.length === 2) {
    const { baseFilename } = extractRequestedFormat(parts[0]);
    if (baseFilename.length === 6 && /^[a-zA-Z0-9]{6}$/.test(baseFilename)) {
      return { type: 'id', imageId: parts[0], variant: parts[1] }; // Keep full imageId with extension
    }

    // Not an ID, treat as album/filename
    return { type: 'album', album: parts[0], filename: parts[1] };
  }

  // Full format with variant: /:album/:filename/:variant
  if (parts.length === 3) {
    return { type: 'album', album: parts[0], filename: parts[1], variant: parts[2] };
  }

  return { type: 'invalid' };
}
