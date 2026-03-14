/**
 * Custom License Service
 * Handles CRUD operations for user-defined licenses
 */

import type { D1Database } from '@cloudflare/workers-types';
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
import { NotFoundError, ValidationError, QuotaExceededError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { sanitizeText } from '@/lib/security-validation';

interface CustomLicenseRow {
  id: string;
  owner: string;
  name: string;
  spdx_identifier: string | null;
  copyright_notice: string | null;
  author: string | null;
  attribution_required: number;
  commercial_use: number;
  derivatives_allowed: number;
  share_alike: number;
  created_at: string;
  updated_at: string;
}

function rowToResource(row: CustomLicenseRow): CustomLicenseResource {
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
  db: D1Database,
  owner: string
): Promise<CustomLicenseResource[]> {
  const result = await db
    .prepare('SELECT * FROM custom_licenses WHERE owner = ? ORDER BY created_at DESC')
    .bind(owner)
    .all<CustomLicenseRow>();

  return (result.results || []).map(rowToResource);
}

export async function getCustomLicense(
  db: D1Database,
  id: string,
  owner: string
): Promise<CustomLicenseResource> {
  const row = await db
    .prepare('SELECT * FROM custom_licenses WHERE id = ? AND owner = ?')
    .bind(id, owner)
    .first<CustomLicenseRow>();

  if (!row) {
    throw new NotFoundError('Custom license not found');
  }

  return rowToResource(row);
}

export async function createCustomLicense(
  db: D1Database,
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
  const countResult = await db
    .prepare('SELECT COUNT(*) as count FROM custom_licenses WHERE owner = ?')
    .bind(owner)
    .first<{ count: number }>();

  if (countResult && countResult.count >= MAX_CUSTOM_LICENSES) {
    throw new QuotaExceededError(`Maximum ${MAX_CUSTOM_LICENSES} custom licenses allowed`);
  }

  // Check for duplicate name
  const existing = await db
    .prepare('SELECT id FROM custom_licenses WHERE owner = ? AND name = ?')
    .bind(owner, data.name.trim())
    .first();

  if (existing) {
    throw new ValidationError('A custom license with this name already exists');
  }

  const now = new Date().toISOString();
  const id = `lic_${generateRandomId(12)}`;

  const sanitizedName = sanitizeText(data.name.trim(), MAX_LICENSE_NAME_LENGTH);
  if (!sanitizedName) {
    throw new ValidationError('License name cannot be empty');
  }
  const sanitizedSpdx = data.spdx_identifier
    ? sanitizeText(data.spdx_identifier.trim(), MAX_SPDX_IDENTIFIER_LENGTH)
    : null;
  const sanitizedCopyright = data.copyright_notice
    ? sanitizeText(data.copyright_notice.trim(), MAX_COPYRIGHT_NOTICE_LENGTH)
    : null;
  const sanitizedAuthor = data.author ? sanitizeText(data.author.trim(), MAX_AUTHOR_LENGTH) : null;

  await db
    .prepare(
      `INSERT INTO custom_licenses (id, owner, name, spdx_identifier, copyright_notice, author,
       attribution_required, commercial_use, derivatives_allowed, share_alike, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      owner,
      sanitizedName,
      sanitizedSpdx,
      sanitizedCopyright,
      sanitizedAuthor,
      data.attribution_required ? 1 : 0,
      data.commercial_use ? 1 : 0,
      data.derivatives_allowed ? 1 : 0,
      data.share_alike ? 1 : 0,
      now,
      now
    )
    .run();

  return getCustomLicense(db, id, owner);
}

export async function updateCustomLicense(
  db: D1Database,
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
  // Verify ownership
  const existing = await getCustomLicense(db, id, owner);

  // Check duplicate name if changing
  if (data.name && data.name.trim() !== existing.name) {
    const duplicate = await db
      .prepare('SELECT id FROM custom_licenses WHERE owner = ? AND name = ? AND id != ?')
      .bind(owner, data.name.trim(), id)
      .first();

    if (duplicate) {
      throw new ValidationError('A custom license with this name already exists');
    }
  }

  const now = new Date().toISOString();
  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (data.name !== undefined) {
    const sanitizedName = sanitizeText(data.name.trim(), MAX_LICENSE_NAME_LENGTH);
    if (!sanitizedName) {
      throw new ValidationError('License name cannot be empty');
    }
    updates.push('name = ?');
    values.push(sanitizedName);
  }
  if (data.spdx_identifier !== undefined) {
    updates.push('spdx_identifier = ?');
    values.push(
      data.spdx_identifier
        ? sanitizeText(data.spdx_identifier.trim(), MAX_SPDX_IDENTIFIER_LENGTH)
        : null
    );
  }
  if (data.copyright_notice !== undefined) {
    updates.push('copyright_notice = ?');
    values.push(
      data.copyright_notice
        ? sanitizeText(data.copyright_notice.trim(), MAX_COPYRIGHT_NOTICE_LENGTH)
        : null
    );
  }
  if (data.author !== undefined) {
    updates.push('author = ?');
    values.push(data.author ? sanitizeText(data.author.trim(), MAX_AUTHOR_LENGTH) : null);
  }
  if (data.attribution_required !== undefined) {
    updates.push('attribution_required = ?');
    values.push(data.attribution_required ? 1 : 0);
  }
  if (data.commercial_use !== undefined) {
    updates.push('commercial_use = ?');
    values.push(data.commercial_use ? 1 : 0);
  }
  if (data.derivatives_allowed !== undefined) {
    updates.push('derivatives_allowed = ?');
    values.push(data.derivatives_allowed ? 1 : 0);
  }
  if (data.share_alike !== undefined) {
    updates.push('share_alike = ?');
    values.push(data.share_alike ? 1 : 0);
  }

  if (updates.length === 0) {
    return existing;
  }

  updates.push('updated_at = ?');
  values.push(now);
  values.push(id);
  values.push(owner);

  await db
    .prepare(`UPDATE custom_licenses SET ${updates.join(', ')} WHERE id = ? AND owner = ?`)
    .bind(...values)
    .run();

  return getCustomLicense(db, id, owner);
}

export async function deleteCustomLicense(
  db: D1Database,
  id: string,
  owner: string
): Promise<void> {
  // Verify ownership
  await getCustomLicense(db, id, owner);

  // Reset images using this license to 'none'
  const licenseKey = `custom:${id}`;
  const resetResult = await db
    .prepare('UPDATE images SET license = ?, updated_at = ? WHERE owner = ? AND license = ?')
    .bind('none', new Date().toISOString(), owner, licenseKey)
    .run();

  const resetCount = resetResult.meta?.changes || 0;
  if (resetCount > 0) {
    logger.info('Reset images from deleted custom license', {
      owner,
      licenseId: id,
      count: resetCount,
    });
  }

  // Delete the license
  await db.prepare('DELETE FROM custom_licenses WHERE id = ? AND owner = ?').bind(id, owner).run();
}

/**
 * Resolve a custom license reference for metadata embedding
 */
export async function resolveCustomLicense(
  db: D1Database,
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
  db: D1Database,
  owner: string,
  licenseKey: string
): Promise<boolean> {
  const licenseId = parseCustomLicenseId(licenseKey);

  const row = await db
    .prepare('SELECT id FROM custom_licenses WHERE id = ? AND owner = ?')
    .bind(licenseId, owner)
    .first();

  return row !== null;
}
