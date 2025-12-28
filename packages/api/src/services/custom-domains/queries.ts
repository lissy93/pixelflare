/**
 * Custom Domains Database Queries
 * Handles database operations for custom domain management
 */

import type { D1Database } from '@cloudflare/workers-types';
import type {
  CustomDomainResource,
  CustomDomainStatus,
  CustomDomainVerificationMethod,
} from '@pixflare/shared/types';

interface CustomDomainRow {
  id: string;
  owner: string;
  hostname: string;
  status: string;
  cf_id: string | null;
  verification_method: string | null;
  cname_target: string | null;
  txt_name: string | null;
  txt_value: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Get custom domain for a user
 */
export async function getCustomDomain(
  db: D1Database,
  owner: string
): Promise<CustomDomainResource | null> {
  const stmt = db.prepare(
    `SELECT id, owner, hostname, status, cf_id, verification_method,
            cname_target, txt_name, txt_value, last_error,
            created_at, updated_at
     FROM custom_domains
     WHERE owner = ?`
  );

  const result = await stmt.bind(owner).first<CustomDomainRow>();

  if (!result) {
    return null;
  }

  return mapRowToResource(result);
}

/**
 * Get custom domain by hostname (for CDN routing)
 */
export async function getCustomDomainByHostname(
  db: D1Database,
  hostname: string
): Promise<{ owner: string; status: CustomDomainStatus } | null> {
  const stmt = db.prepare(
    `SELECT owner, status
     FROM custom_domains
     WHERE hostname = ?`
  );

  const result = await stmt.bind(hostname).first<{ owner: string; status: string }>();

  if (!result) {
    return null;
  }

  return {
    owner: result.owner,
    status: result.status as CustomDomainStatus,
  };
}

/**
 * Check if hostname is already taken
 */
export async function isHostnameAvailable(db: D1Database, hostname: string): Promise<boolean> {
  const stmt = db.prepare(`SELECT 1 FROM custom_domains WHERE hostname = ?`);

  const result = await stmt.bind(hostname).first();
  return result === null;
}

/**
 * Check if user already has a custom domain
 */
export async function hasCustomDomain(db: D1Database, owner: string): Promise<boolean> {
  const stmt = db.prepare(`SELECT 1 FROM custom_domains WHERE owner = ?`);

  const result = await stmt.bind(owner).first();
  return result !== null;
}

/**
 * Get total count of custom domains (for instance limit checking)
 */
export async function getCustomDomainCount(db: D1Database): Promise<number> {
  const stmt = db.prepare(`SELECT COUNT(*) as count FROM custom_domains`);
  const result = await stmt.first<{ count: number }>();
  return result?.count ?? 0;
}

/**
 * Create a new custom domain
 */
export async function createCustomDomain(
  db: D1Database,
  owner: string,
  hostname: string,
  cfId: string,
  status: CustomDomainStatus,
  verificationDetails?: {
    method?: CustomDomainVerificationMethod;
    cnameTarget?: string;
    txtName?: string;
    txtValue?: string;
  }
): Promise<CustomDomainResource> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = db.prepare(
    `INSERT INTO custom_domains (
      id, owner, hostname, status, cf_id, verification_method,
      cname_target, txt_name, txt_value, last_error,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
  );

  await stmt
    .bind(
      id,
      owner,
      hostname,
      status,
      cfId,
      verificationDetails?.method || null,
      verificationDetails?.cnameTarget || null,
      verificationDetails?.txtName || null,
      verificationDetails?.txtValue || null,
      now,
      now
    )
    .run();

  return {
    id,
    hostname,
    status,
    verification_method: verificationDetails?.method,
    cname_target: verificationDetails?.cnameTarget,
    txt_name: verificationDetails?.txtName,
    txt_value: verificationDetails?.txtValue,
    created_at: now,
    updated_at: now,
  };
}

/**
 * Update custom domain status and details
 */
export async function updateCustomDomain(
  db: D1Database,
  owner: string,
  updates: {
    status?: CustomDomainStatus;
    verificationMethod?: CustomDomainVerificationMethod;
    cnameTarget?: string;
    txtName?: string;
    txtValue?: string;
    lastError?: string | null;
  }
): Promise<void> {
  const now = new Date().toISOString();
  const setClauses: string[] = ['updated_at = ?'];
  const values: (string | null)[] = [now];

  if (updates.status !== undefined) {
    setClauses.push('status = ?');
    values.push(updates.status);
  }
  if (updates.verificationMethod !== undefined) {
    setClauses.push('verification_method = ?');
    values.push(updates.verificationMethod);
  }
  if (updates.cnameTarget !== undefined) {
    setClauses.push('cname_target = ?');
    values.push(updates.cnameTarget);
  }
  if (updates.txtName !== undefined) {
    setClauses.push('txt_name = ?');
    values.push(updates.txtName);
  }
  if (updates.txtValue !== undefined) {
    setClauses.push('txt_value = ?');
    values.push(updates.txtValue);
  }
  if (updates.lastError !== undefined) {
    setClauses.push('last_error = ?');
    values.push(updates.lastError);
  }

  const stmt = db.prepare(`UPDATE custom_domains SET ${setClauses.join(', ')} WHERE owner = ?`);

  await stmt.bind(...values, owner).run();
}

/**
 * Delete custom domain
 */
export async function deleteCustomDomain(
  db: D1Database,
  owner: string
): Promise<{ cfId: string | null }> {
  const existing = await db
    .prepare(`SELECT cf_id FROM custom_domains WHERE owner = ?`)
    .bind(owner)
    .first<{ cf_id: string | null }>();

  const cfId = existing?.cf_id || null;

  await db.prepare(`DELETE FROM custom_domains WHERE owner = ?`).bind(owner).run();

  return { cfId };
}

/**
 * Get all pending custom domains (for queue processing)
 */
export async function getPendingCustomDomains(
  db: D1Database,
  limit: number = 50
): Promise<Array<{ owner: string; hostname: string; cfId: string }>> {
  const stmt = db.prepare(
    `SELECT owner, hostname, cf_id as cfId
     FROM custom_domains
     WHERE status = 'pending' AND cf_id IS NOT NULL
     LIMIT ?`
  );

  const results = await stmt.bind(limit).all<{ owner: string; hostname: string; cfId: string }>();

  return results.results || [];
}

/**
 * Map database row to API resource
 */
function mapRowToResource(row: CustomDomainRow): CustomDomainResource {
  return {
    id: row.id,
    hostname: row.hostname,
    status: row.status as CustomDomainStatus,
    verification_method: row.verification_method as CustomDomainVerificationMethod | undefined,
    cname_target: row.cname_target || undefined,
    txt_name: row.txt_name || undefined,
    txt_value: row.txt_value || undefined,
    last_error: row.last_error || undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
