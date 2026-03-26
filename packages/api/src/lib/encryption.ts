/**
 * Pixelflare CDN - Image Encryption Utilities
 *
 * Handles encryption/decryption of images at rest using AES-GCM.
 * Implements a two-tier key hierarchy:
 * - TMK (Tenant Master Key): Per-owner key wrapped under root key, stored in KV
 * - CEK (Content Encryption Key): Per-image key wrapped under TMK, stored with image metadata
 */

import {
  KEY_LENGTH_BYTES,
  IV_LENGTH_BYTES,
  TAG_LENGTH_BYTES,
  buildTMKKey,
  ENCRYPTION_METADATA_VERSION,
  ACCESS_TOKEN_SEPARATOR,
  BUNDLE_KDF_ITERATIONS,
  BUNDLE_KDF_HASH,
  BUNDLE_SALT_LENGTH_BYTES,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';

/**
 * Encryption metadata structure stored alongside encrypted images
 */
export interface EncryptionMetadata {
  v: number; // Metadata schema version
  enc: string; // Encryption algorithm (AES-GCM)
  iv: string; // Initialization vector (base64url)
  tag_len: number; // Authentication tag length in bytes
  wrapped_cek: string; // CEK wrapped under TMK (base64url)
  kver: number; // TMK version used to wrap CEK
  aad: {
    owner: string;
    id: string;
    variant: string | null;
  };
  contentType: string; // Original content type
}

/**
 * Key bundle structure for offline decryption
 */
export interface KeyBundle {
  v: number; // Bundle version
  owner: string;
  kver: number; // TMK version
  kdf: {
    name: string; // PBKDF2
    iterations: number;
    hash: string; // SHA-256
    salt: string; // base64url
  };
  alg: string; // AES-GCM
  iv: string; // base64url
  wrapped_tmk: string; // TMK encrypted with passphrase-derived key (base64url)
}

/**
 * Base64url encoding (URL-safe without padding)
 */
function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Base64url decoding
 */
function fromBase64Url(str: string): Uint8Array {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

/**
 * Compares two strings byte-by-byte with consistent execution time
 * Early return on length mismatch is fine, as HMAC should always be same length
 */
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

// ============================================================================
// Common Encryption Helpers
// ============================================================================

/**
 * Wrap (encrypt) data using AES-GCM
 * @param data - Data to encrypt
 * @param wrappingKey - Key to encrypt with
 * @param aad - Optional Additional Authenticated Data
 * @returns Base64url-encoded IV || ciphertext_with_tag
 */
async function wrapData(
  data: BufferSource,
  wrappingKey: BufferSource,
  aad?: BufferSource
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH_BYTES));

  const key = await crypto.subtle.importKey(
    'raw',
    wrappingKey,
    { name: 'AES-GCM', length: KEY_LENGTH_BYTES * 8 },
    false,
    ['encrypt']
  );

  const encryptParams: AesGcmParams = {
    name: 'AES-GCM',
    iv,
    tagLength: TAG_LENGTH_BYTES * 8,
  };

  if (aad) {
    encryptParams.additionalData = aad;
  }

  const ciphertext = await crypto.subtle.encrypt(encryptParams, key, data);

  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), iv.length);

  return toBase64Url(combined);
}

/**
 * Unwrap (decrypt) data using AES-GCM
 * @param wrappedData - Base64url-encoded IV || ciphertext_with_tag
 * @param unwrappingKey - Key to decrypt with
 * @param aad - Optional Additional Authenticated Data (must match encryption)
 * @returns Decrypted data
 */
async function unwrapData(
  wrappedData: string,
  unwrappingKey: BufferSource,
  aad?: BufferSource
): Promise<Uint8Array> {
  const combined = fromBase64Url(wrappedData);
  const iv = combined.slice(0, IV_LENGTH_BYTES);
  const ciphertext = combined.slice(IV_LENGTH_BYTES);

  const key = await crypto.subtle.importKey(
    'raw',
    unwrappingKey,
    { name: 'AES-GCM', length: KEY_LENGTH_BYTES * 8 },
    false,
    ['decrypt']
  );

  const decryptParams: AesGcmParams = {
    name: 'AES-GCM',
    iv,
    tagLength: TAG_LENGTH_BYTES * 8,
  };

  if (aad) {
    decryptParams.additionalData = aad;
  }

  const decrypted = await crypto.subtle.decrypt(decryptParams, key, ciphertext);

  return new Uint8Array(decrypted);
}

// ============================================================================
// TMK (Tenant Master Key) Management
// ============================================================================

/**
 * Generate a new random TMK (32 bytes / 256 bits)
 */
export function generateTMK(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(KEY_LENGTH_BYTES));
}

/**
 * Wrap a TMK under the root key using AES-GCM
 * Returns base64url-encoded IV + ciphertext
 */
export async function wrapTMK(tmk: Uint8Array, rootKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(rootKey);
  const derivedKey = await crypto.subtle.digest('SHA-256', keyData);

  return wrapData(tmk as BufferSource, derivedKey);
}

/**
 * Unwrap a TMK from KV storage
 * Returns the raw TMK bytes
 */
export async function unwrapTMK(wrappedTMK: string, rootKey: string): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(rootKey);
  const derivedKey = await crypto.subtle.digest('SHA-256', keyData);

  return unwrapData(wrappedTMK, derivedKey);
}

/**
 * Fetch TMK from KV and unwrap it
 * Returns null if not found
 */
export async function getTMK(
  owner: string,
  version: number,
  kv: Env['KV_CACHE'],
  rootKey: string
): Promise<Uint8Array | null> {
  const kvKey = buildTMKKey(owner, version);
  const wrappedTMK = await kv.get(kvKey, 'text');

  if (!wrappedTMK) {
    return null;
  }

  return unwrapTMK(wrappedTMK, rootKey);
}

/**
 * Store a wrapped TMK in KV
 */
export async function storeTMK(
  owner: string,
  version: number,
  wrappedTMK: string,
  kv: Env['KV_CACHE']
): Promise<void> {
  const kvKey = buildTMKKey(owner, version);
  await kv.put(kvKey, wrappedTMK);
}

// ============================================================================
// CEK (Content Encryption Key) Management
// ============================================================================

/**
 * Generate a new random CEK (32 bytes / 256 bits)
 */
export function generateCEK(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(KEY_LENGTH_BYTES));
}

/**
 * Wrap a CEK under a TMK using AES-GCM with AAD
 * Returns base64url-encoded IV + ciphertext
 */
export async function wrapCEK(
  cek: Uint8Array,
  tmk: Uint8Array,
  aad: { owner: string; id: string; variant: string | null }
): Promise<string> {
  const encoder = new TextEncoder();
  const aadBytes = encoder.encode(JSON.stringify(aad));

  return wrapData(cek as BufferSource, tmk as BufferSource, aadBytes);
}

/**
 * Unwrap a CEK using TMK
 * Returns the raw CEK bytes
 */
export async function unwrapCEK(
  wrappedCEK: string,
  tmk: Uint8Array,
  aad: { owner: string; id: string; variant: string | null }
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const aadBytes = encoder.encode(JSON.stringify(aad));

  return unwrapData(wrappedCEK, tmk as BufferSource, aadBytes);
}

// ============================================================================
// Image Content Encryption/Decryption
// ============================================================================

/**
 * Encrypt image bytes using AES-GCM
 * Returns { ciphertext, iv } where ciphertext includes the auth tag
 */
export async function encryptImageBytes(
  plainBytes: Uint8Array,
  cek: Uint8Array,
  aad: { owner: string; id: string; variant: string | null }
): Promise<{ ciphertext: Uint8Array; iv: Uint8Array }> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    cek as BufferSource,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const encoder = new TextEncoder();
  const aadBytes = encoder.encode(JSON.stringify(aad));

  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH_BYTES));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aadBytes, tagLength: TAG_LENGTH_BYTES * 8 },
    cryptoKey,
    plainBytes as BufferSource
  );

  return {
    ciphertext: new Uint8Array(encrypted),
    iv,
  };
}

/**
 * Decrypt image bytes using AES-GCM
 * Returns plaintext bytes
 */
export async function decryptImageBytes(
  cipherBytes: Uint8Array,
  cek: Uint8Array,
  iv: Uint8Array,
  aad: { owner: string; id: string; variant: string | null }
): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    cek as BufferSource,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const encoder = new TextEncoder();
  const aadBytes = encoder.encode(JSON.stringify(aad));

  const decrypted = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: iv as BufferSource,
      additionalData: aadBytes as BufferSource,
      tagLength: TAG_LENGTH_BYTES * 8,
    },
    cryptoKey,
    cipherBytes as BufferSource
  );

  return new Uint8Array(decrypted);
}

// ============================================================================
// Metadata Management
// ============================================================================

/**
 * Build encryption metadata JSON
 */
export function buildEncryptionMetadata(
  iv: Uint8Array,
  wrappedCEK: string,
  kver: number,
  aad: { owner: string; id: string; variant: string | null },
  contentType: string
): EncryptionMetadata {
  return {
    v: ENCRYPTION_METADATA_VERSION,
    enc: 'AES-GCM',
    iv: toBase64Url(iv),
    tag_len: TAG_LENGTH_BYTES,
    wrapped_cek: wrappedCEK,
    kver,
    aad,
    contentType,
  };
}

/**
 * Parse encryption metadata JSON
 */
export function parseEncryptionMetadata(json: string): EncryptionMetadata {
  const metadata = JSON.parse(json) as EncryptionMetadata;

  if (!metadata.v || !metadata.enc || !metadata.iv || !metadata.wrapped_cek || !metadata.kver) {
    throw new Error('Invalid encryption metadata');
  }

  return metadata;
}

// ============================================================================
// Access Tokens (HMAC-based)
// ============================================================================

/**
 * Generate an HMAC-based access token for encrypted images
 * Token format: imageId|variant|expiresAt|kver|hmac
 */
export async function generateAccessToken(
  imageId: string,
  variant: string | null,
  expiresAt: number, // Unix timestamp in seconds
  kver: number,
  secret: string
): Promise<string> {
  const payload = `${imageId}${ACCESS_TOKEN_SEPARATOR}${variant || ''}${ACCESS_TOKEN_SEPARATOR}${expiresAt}${ACCESS_TOKEN_SEPARATOR}${kver}`;

  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(payload);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
  const hmac = toBase64Url(new Uint8Array(signature));

  return `${payload}${ACCESS_TOKEN_SEPARATOR}${hmac}`;
}

/**
 * Verify an HMAC access token
 * Returns { valid, imageId, variant, expiresAt, kver } or null if invalid
 */
export async function verifyAccessToken(
  token: string,
  secret: string
): Promise<{
  valid: boolean;
  imageId: string;
  variant: string | null;
  expiresAt: number;
  kver: number;
} | null> {
  const parts = token.split(ACCESS_TOKEN_SEPARATOR);
  if (parts.length !== 5) {
    return null;
  }

  const [imageId, variantStr, expiresAtStr, kverStr, providedHmac] = parts;
  const payload = `${imageId}${ACCESS_TOKEN_SEPARATOR}${variantStr}${ACCESS_TOKEN_SEPARATOR}${expiresAtStr}${ACCESS_TOKEN_SEPARATOR}${kverStr}`;

  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(payload);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
  const expectedHmac = toBase64Url(new Uint8Array(signature));

  // Constant-time comparison to prevent timing attacks
  if (!constantTimeEqual(expectedHmac, providedHmac)) {
    return null;
  }

  const expiresAt = parseInt(expiresAtStr, 10);
  const kver = parseInt(kverStr, 10);

  if (isNaN(expiresAt) || isNaN(kver)) {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  if (now > expiresAt) {
    return { valid: false, imageId, variant: variantStr || null, expiresAt, kver };
  }

  return { valid: true, imageId, variant: variantStr || null, expiresAt, kver };
}

// ============================================================================
// Key Bundle Export (for offline decryption)
// ============================================================================

/**
 * Create a key bundle for offline decryption
 * Wraps TMK under a passphrase-derived key using PBKDF2
 */
export async function createKeyBundle(
  owner: string,
  kver: number,
  tmk: Uint8Array,
  passphrase: string
): Promise<KeyBundle> {
  const encoder = new TextEncoder();
  const passphraseBytes = encoder.encode(passphrase);

  const salt = crypto.getRandomValues(new Uint8Array(BUNDLE_SALT_LENGTH_BYTES));

  const baseKey = await crypto.subtle.importKey('raw', passphraseBytes, 'PBKDF2', false, [
    'deriveBits',
    'deriveKey',
  ]);

  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: BUNDLE_KDF_ITERATIONS,
      hash: BUNDLE_KDF_HASH,
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH_BYTES));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: TAG_LENGTH_BYTES * 8 },
    derivedKey,
    tmk as BufferSource
  );

  return {
    v: 1,
    owner,
    kver,
    kdf: {
      name: 'PBKDF2',
      iterations: BUNDLE_KDF_ITERATIONS,
      hash: BUNDLE_KDF_HASH,
      salt: toBase64Url(salt),
    },
    alg: 'AES-GCM',
    iv: toBase64Url(iv),
    wrapped_tmk: toBase64Url(new Uint8Array(encrypted)),
  };
}

/**
 * Unwrap TMK from a key bundle using passphrase
 */
export async function unwrapKeyBundle(bundle: KeyBundle, passphrase: string): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const passphraseBytes = encoder.encode(passphrase);
  const salt = fromBase64Url(bundle.kdf.salt);

  const baseKey = await crypto.subtle.importKey('raw', passphraseBytes, 'PBKDF2', false, [
    'deriveBits',
    'deriveKey',
  ]);

  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: bundle.kdf.iterations,
      hash: bundle.kdf.hash,
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const iv = fromBase64Url(bundle.iv);
  const ciphertext = fromBase64Url(bundle.wrapped_tmk);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, tagLength: TAG_LENGTH_BYTES * 8 },
    derivedKey,
    ciphertext as BufferSource
  );

  return new Uint8Array(decrypted);
}
