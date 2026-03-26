/**
 * Custom License Service
 * Handles CRUD operations for user-defined licenses
 */

import { customLicenses, images } from '@database';
import { eq, and, sql, ne, count } from 'drizzle-orm';
import {
  MAX_CUSTOM_LICENSES,
  MAX_LICENSE_NAME_LENGTH,
  MAX_SPDX_IDENTIFIER_LENGTH,
  MAX_COPYRIGHT_NOTICE_LENGTH,
  MAX_AUTHOR_LENGTH,
  parseCustomLicenseId,
} from '@pixflare/config';
import type { CustomLicenseResource } from '@pixflare/shared/types';
import { generateRandomId } from '@/lib/crypto';
import type { Database } from '@/lib/db';
import { NotFoundError, ValidationError, QuotaExceededError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { sanitizeText } from '@/lib/security-validation';

function rowToResource(row: typeof customLicenses.$inferSelect): CustomLicenseResource {
  return {
    id: row.id,
    name: row.name,
    spdx_identifier: row.spdx_identifier,
    copyright_notice: row.copyright_notice,
    author: row.author,
    attribution_required: row.attribution_required === 1,
    commercial_use: row.commercial_use === 1,
    derivatives_allowed: row.derivatives_allowed === 1,
    share_alike: row.share_alike === 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listCustomLicenses(
  db: Database,
  owner: string
): Promise<CustomLicenseResource[]> {
  const rows = await db
    .select()
    .from(customLicenses)
    .where(eq(customLicenses.owner, owner))
    .orderBy(sql`${customLicenses.created_at} DESC`);

  return rows.map(rowToResource);
}

export async function getCustomLicense(
  db: Database,
  id: string,
  owner: string
): Promise<CustomLicenseResource> {
  const row = await db
    .select()
    .from(customLicenses)
    .where(and(eq(customLicenses.id, id), eq(customLicenses.owner, owner)))
    .get();

  if (!row) {
    throw new NotFoundError('Custom license not found');
  }

  return rowToResource(row);
}

export async function createCustomLicense(
  db: Database,
  owner: string,
  data: {
    name: string;
    spdx_identifier?: string;
    copyright_notice?: string;
    author?: string;
    attribution_required?: boolean;
    commercial_use?: boolean;
    derivatives_allowed?: boolean;
    share_alike?: boolean;
  }
): Promise<CustomLicenseResource> {
  // Check quota
  const [countResult] = await db
    .select({ value: count() })
    .from(customLicenses)
    .where(eq(customLicenses.owner, owner));

  if (countResult && countResult.value >= MAX_CUSTOM_LICENSES) {
    throw new QuotaExceededError(`Maximum ${MAX_CUSTOM_LICENSES} custom licenses allowed`);
  }

  // Check for duplicate name
  const existing = await db
    .select({ id: customLicenses.id })
    .from(customLicenses)
    .where(and(eq(customLicenses.owner, owner), eq(customLicenses.name, data.name.trim())))
    .get();

  if (existing) {
    throw new ValidationError('A custom license with this name already exists');
  }

  const sanitizedName = sanitizeText(data.name.trim(), MAX_LICENSE_NAME_LENGTH);
  if (!sanitizedName) {
    throw new ValidationError('License name cannot be empty');
  }

  const now = new Date().toISOString();
  const id = `lic_${generateRandomId(12)}`;

  await db.insert(customLicenses).values({
    id,
    owner,
    name: sanitizedName,
    spdx_identifier: data.spdx_identifier
      ? sanitizeText(data.spdx_identifier.trim(), MAX_SPDX_IDENTIFIER_LENGTH)
      : null,
    copyright_notice: data.copyright_notice
      ? sanitizeText(data.copyright_notice.trim(), MAX_COPYRIGHT_NOTICE_LENGTH)
      : null,
    author: data.author ? sanitizeText(data.author.trim(), MAX_AUTHOR_LENGTH) : null,
    attribution_required: data.attribution_required ? 1 : 0,
    commercial_use: data.commercial_use ? 1 : 0,
    derivatives_allowed: data.derivatives_allowed ? 1 : 0,
    share_alike: data.share_alike ? 1 : 0,
    created_at: now,
    updated_at: now,
  });

  return getCustomLicense(db, id, owner);
}

export async function updateCustomLicense(
  db: Database,
  id: string,
  owner: string,
  data: {
    name?: string;
    spdx_identifier?: string | null;
    copyright_notice?: string | null;
    author?: string | null;
    attribution_required?: boolean;
    commercial_use?: boolean;
    derivatives_allowed?: boolean;
    share_alike?: boolean;
  }
): Promise<CustomLicenseResource> {
  const existing = await getCustomLicense(db, id, owner);

  // Check duplicate name if changing
  if (data.name && data.name.trim() !== existing.name) {
    const duplicate = await db
      .select({ id: customLicenses.id })
      .from(customLicenses)
      .where(
        and(
          eq(customLicenses.owner, owner),
          eq(customLicenses.name, data.name.trim()),
          ne(customLicenses.id, id)
        )
      )
      .get();

    if (duplicate) {
      throw new ValidationError('A custom license with this name already exists');
    }
  }

  const set: Record<string, string | number | null> = {
    updated_at: new Date().toISOString(),
  };

  if (data.name !== undefined) {
    const sanitizedName = sanitizeText(data.name.trim(), MAX_LICENSE_NAME_LENGTH);
    if (!sanitizedName) throw new ValidationError('License name cannot be empty');
    set.name = sanitizedName;
  }
  if (data.spdx_identifier !== undefined) {
    set.spdx_identifier = data.spdx_identifier
      ? sanitizeText(data.spdx_identifier.trim(), MAX_SPDX_IDENTIFIER_LENGTH)
      : null;
  }
  if (data.copyright_notice !== undefined) {
    set.copyright_notice = data.copyright_notice
      ? sanitizeText(data.copyright_notice.trim(), MAX_COPYRIGHT_NOTICE_LENGTH)
      : null;
  }
  if (data.author !== undefined) {
    set.author = data.author ? sanitizeText(data.author.trim(), MAX_AUTHOR_LENGTH) : null;
  }
  if (data.attribution_required !== undefined)
    set.attribution_required = data.attribution_required ? 1 : 0;
  if (data.commercial_use !== undefined) set.commercial_use = data.commercial_use ? 1 : 0;
  if (data.derivatives_allowed !== undefined)
    set.derivatives_allowed = data.derivatives_allowed ? 1 : 0;
  if (data.share_alike !== undefined) set.share_alike = data.share_alike ? 1 : 0;

  // Only updated_at — nothing meaningful changed
  if (Object.keys(set).length === 1) {
    return existing;
  }

  await db
    .update(customLicenses)
    .set(set)
    .where(and(eq(customLicenses.id, id), eq(customLicenses.owner, owner)))
    .run();

  return getCustomLicense(db, id, owner);
}

export async function deleteCustomLicense(db: Database, id: string, owner: string): Promise<void> {
  await getCustomLicense(db, id, owner);

  // Reset images using this license to 'none'
  const licenseKey = `custom:${id}`;
  const result = await db
    .update(images)
    .set({ license: 'none', updated_at: new Date().toISOString() })
    .where(and(eq(images.owner, owner), eq(images.license, licenseKey)))
    .run();

  const resetCount = result.meta?.changes || 0;
  if (resetCount > 0) {
    logger.info('Reset images from deleted custom license', {
      owner,
      licenseId: id,
      count: resetCount,
    });
  }

  await db
    .delete(customLicenses)
    .where(and(eq(customLicenses.id, id), eq(customLicenses.owner, owner)))
    .run();
}

/**
 * Resolve a custom license reference for metadata embedding
 */
export async function resolveCustomLicense(
  db: Database,
  owner: string,
  licenseId: string
): Promise<CustomLicenseResource | null> {
  try {
    return await getCustomLicense(db, licenseId, owner);
  } catch {
    return null;
  }
}

/**
 * Validate that a custom license key references a license owned by the user
 */
export async function validateCustomLicenseOwnership(
  db: Database,
  owner: string,
  licenseKey: string
): Promise<boolean> {
  const licenseId = parseCustomLicenseId(licenseKey);

  const row = await db
    .select({ id: customLicenses.id })
    .from(customLicenses)
    .where(and(eq(customLicenses.id, licenseId), eq(customLicenses.owner, owner)))
    .get();

  return row !== null;
}
