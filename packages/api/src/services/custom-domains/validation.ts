/**
 * Custom Domain Validation
 * Validates hostname format and checks availability
 */

import type { D1Database } from '@cloudflare/workers-types';
import {
  SUBDOMAIN_REGEX,
  MAX_HOSTNAME_LENGTH,
  MIN_HOSTNAME_LENGTH,
  MAX_LABEL_LENGTH,
  FORBIDDEN_SUBDOMAINS,
  ERROR_MESSAGES,
} from '@pixflare/config';
import { ValidationError } from '../../lib/errors';
import { isHostnameAvailable } from './queries';

interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate hostname format and rules
 */
export function validateHostnameFormat(hostname: string): ValidationResult {
  const normalized = hostname.toLowerCase().trim();

  if (normalized.length < MIN_HOSTNAME_LENGTH) {
    return { valid: false, error: ERROR_MESSAGES.TOO_SHORT };
  }

  if (normalized.length > MAX_HOSTNAME_LENGTH) {
    return { valid: false, error: ERROR_MESSAGES.TOO_LONG };
  }

  if (!SUBDOMAIN_REGEX.test(normalized)) {
    return { valid: false, error: ERROR_MESSAGES.INVALID_FORMAT };
  }

  const labels = normalized.split('.');

  if (labels.length < 2) {
    return { valid: false, error: ERROR_MESSAGES.APEX_NOT_SUPPORTED };
  }

  for (const label of labels) {
    if (label.length > MAX_LABEL_LENGTH) {
      return { valid: false, error: ERROR_MESSAGES.TOO_LONG };
    }
  }

  const firstLabel = labels[0];
  if (FORBIDDEN_SUBDOMAINS.includes(firstLabel)) {
    return { valid: false, error: ERROR_MESSAGES.FORBIDDEN_SUBDOMAIN };
  }

  if (labels.length === 2) {
    return { valid: false, error: ERROR_MESSAGES.APEX_NOT_SUPPORTED };
  }

  return { valid: true };
}

/**
 * Validate and check hostname availability
 */
export async function validateHostname(
  db: D1Database,
  hostname: string
): Promise<void> {
  const formatValidation = validateHostnameFormat(hostname);
  if (!formatValidation.valid) {
    throw new ValidationError(formatValidation.error!);
  }

  const available = await isHostnameAvailable(db, hostname.toLowerCase().trim());
  if (!available) {
    throw new ValidationError(ERROR_MESSAGES.ALREADY_EXISTS);
  }
}

/**
 * Normalize hostname (lowercase, trim)
 */
export function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().trim();
}
