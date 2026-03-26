/**
 * Custom Domains Database Queries
 * Handles database operations for custom domain management
 */

import { customDomains } from '@database';
import { eq, and, sql, count } from 'drizzle-orm';
import type {
  CustomDomainResource,
  CustomDomainStatus,
  CustomDomainVerificationMethod,
} from '@pixflare/shared/types';
import type { Database } from '@/lib/db';

/**
 * Get custom domain for a user
 */
export async function getCustomDomain(
  db: Database,
  owner: string
): Promise<CustomDomainResource | null> {
  const row = await db.select().from(customDomains).where(eq(customDomains.owner, owner)).get();

  if (!row) return null;

  return mapRowToResource(row);
}

/**
 * Get custom domain by hostname (for CDN routing)
 */
export async function getCustomDomainByHostname(
  db: Database,
  hostname: string
): Promise<{ owner: string; status: CustomDomainStatus } | null> {
  const row = await db
    .select({ owner: customDomains.owner, status: customDomains.status })
    .from(customDomains)
    .where(eq(customDomains.hostname, hostname))
    .get();

  if (!row) return null;

  return { owner: row.owner, status: row.status as CustomDomainStatus };
}

/**
 * Check if hostname is already taken
 */
export async function isHostnameAvailable(db: Database, hostname: string): Promise<boolean> {
  const row = await db
    .select({ id: customDomains.id })
    .from(customDomains)
    .where(eq(customDomains.hostname, hostname))
    .get();

  return row === undefined;
}

/**
 * Check if user already has a custom domain
 */
export async function hasCustomDomain(db: Database, owner: string): Promise<boolean> {
  const row = await db
    .select({ id: customDomains.id })
    .from(customDomains)
    .where(eq(customDomains.owner, owner))
    .get();

  return row !== undefined;
}

/**
 * Get total count of custom domains (for instance limit checking)
 */
export async function getCustomDomainCount(db: Database): Promise<number> {
  const [result] = await db.select({ value: count() }).from(customDomains);
  return result?.value ?? 0;
}

/**
 * Create a new custom domain
 */
export async function createCustomDomain(
  db: Database,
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

  await db.insert(customDomains).values({
    id,
    owner,
    hostname,
    status,
    cf_id: cfId,
    verification_method: verificationDetails?.method || null,
    cname_target: verificationDetails?.cnameTarget || null,
    txt_name: verificationDetails?.txtName || null,
    txt_value: verificationDetails?.txtValue || null,
    created_at: now,
    updated_at: now,
  });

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
  db: Database,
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
  const set: Record<string, string | null> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.status !== undefined) set.status = updates.status;
  if (updates.verificationMethod !== undefined)
    set.verification_method = updates.verificationMethod;
  if (updates.cnameTarget !== undefined) set.cname_target = updates.cnameTarget;
  if (updates.txtName !== undefined) set.txt_name = updates.txtName;
  if (updates.txtValue !== undefined) set.txt_value = updates.txtValue;
  if (updates.lastError !== undefined) set.last_error = updates.lastError;

  await db.update(customDomains).set(set).where(eq(customDomains.owner, owner)).run();
}

/**
 * Delete custom domain
 */
export async function deleteCustomDomain(
  db: Database,
  owner: string
): Promise<{ cfId: string | null }> {
  const existing = await db
    .select({ cf_id: customDomains.cf_id })
    .from(customDomains)
    .where(eq(customDomains.owner, owner))
    .get();

  const cfId = existing?.cf_id || null;

  await db.delete(customDomains).where(eq(customDomains.owner, owner)).run();

  return { cfId };
}

/**
 * Get all pending custom domains (for queue processing)
 */
export async function getPendingCustomDomains(
  db: Database,
  limit: number = 50
): Promise<Array<{ owner: string; hostname: string; cfId: string }>> {
  const rows = await db
    .select({
      owner: customDomains.owner,
      hostname: customDomains.hostname,
      cfId: customDomains.cf_id,
    })
    .from(customDomains)
    .where(and(eq(customDomains.status, 'pending'), sql`${customDomains.cf_id} IS NOT NULL`))
    .limit(limit);

  return rows.filter(
    (r): r is { owner: string; hostname: string; cfId: string } => r.cfId !== null
  );
}

/**
 * Map database row to API resource
 */
function mapRowToResource(row: typeof customDomains.$inferSelect): CustomDomainResource {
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
