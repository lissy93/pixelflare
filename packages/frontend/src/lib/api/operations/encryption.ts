/**
 * Encryption API
 *
 * Operations for managing image encryption, TMK rotation, and key bundles
 */

import type {
  EncryptionStatusResponse,
  EnableEncryptionResponse,
  RotateKeyResponse,
  KeyBundle,
  ExportKeyBundleRequest,
  GenerateImageTokenRequest,
  ImageAccessTokenResponse,
} from '@pixflare/shared/types';
import { apiRequest } from '../request';

/**
 * Get encryption status for the authenticated user
 */
export async function getEncryptionStatus(
  fetch?: typeof globalThis.fetch
): Promise<EncryptionStatusResponse> {
  return apiRequest('/v1/encryption/status', {
    errorContext: 'Get encryption status',
    fetch,
  });
}

/**
 * Enable encryption for the authenticated user
 * Creates a TMK (Tenant Master Key) if not already enabled
 */
export async function enableEncryption(
  fetch?: typeof globalThis.fetch
): Promise<EnableEncryptionResponse> {
  return apiRequest('/v1/encryption/enable', {
    method: 'POST',
    errorContext: 'Enable encryption',
    fetch,
  });
}

/**
 * Rotate TMK to a new version
 * Old images continue working with their original key version
 */
export async function rotateEncryptionKey(
  fetch?: typeof globalThis.fetch
): Promise<RotateKeyResponse> {
  return apiRequest('/v1/encryption/rotate', {
    method: 'POST',
    errorContext: 'Rotate encryption key',
    fetch,
  });
}

/**
 * Export key bundle for offline decryption
 * The bundle is wrapped with a user-provided passphrase
 */
export async function exportKeyBundle(
  request: ExportKeyBundleRequest,
  fetch?: typeof globalThis.fetch
): Promise<KeyBundle> {
  return apiRequest('/v1/encryption/bundle/export', {
    method: 'POST',
    body: JSON.stringify(request),
    errorContext: 'Export key bundle',
    fetch,
  });
}

/**
 * Generate access token for an encrypted image
 * Returns a time-limited token that can be used to view the encrypted image
 */
export async function generateImageToken(
  imageId: string,
  request: GenerateImageTokenRequest = {},
  fetch?: typeof globalThis.fetch
): Promise<ImageAccessTokenResponse> {
  return apiRequest(`/v1/images/${imageId}/token`, {
    method: 'POST',
    body: JSON.stringify(request),
    errorContext: 'Generate image access token',
    fetch,
  });
}
