/**
 * Custom Domain Handler
 * Handles routing logic for custom domains
 */

import type { KVNamespace, D1Database } from '@cloudflare/workers-types';
import { getCustomDomainByHostname } from '../services/custom-domains/queries';
import { getCachedOwner } from '../services/custom-domains/verification';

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
  db: D1Database,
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
 * - /:id - Image by ID
 * - /:id/:variant - Image by ID with variant
 * - /:album/:filename - Image in album
 * - /:album/:filename/:variant - Image in album with variant
 */
export function parseCustomDomainPath(pathname: string): {
  type: 'id' | 'album' | 'invalid';
  imageId?: string;
  album?: string;
  filename?: string;
  variant?: string;
} {
  const parts = pathname.split('/').filter(Boolean);

  if (parts.length === 0) {
    return { type: 'invalid' };
  }

  // Check if first part is a 6-character ID (short format)
  if (parts.length === 1 && parts[0].length === 6) {
    return { type: 'id', imageId: parts[0] };
  }

  // Short format with variant: /:id/:variant
  if (parts.length === 2 && parts[0].length === 6) {
    return { type: 'id', imageId: parts[0], variant: parts[1] };
  }

  // Full format: /:album/:filename
  if (parts.length === 2) {
    return { type: 'album', album: parts[0], filename: parts[1] };
  }

  // Full format with variant: /:album/:filename/:variant
  if (parts.length === 3) {
    return { type: 'album', album: parts[0], filename: parts[1], variant: parts[2] };
  }

  return { type: 'invalid' };
}
