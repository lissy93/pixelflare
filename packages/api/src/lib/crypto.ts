/**
 * Pixelflare CDN - Cryptographic Utilities
 *
 * Secure hashing and key generation functions.
 */

import { API_KEY_PREFIX, API_KEY_LENGTH, DEFAULT_RANDOM_ID_LENGTH } from '@pixflare/config';

/**
 * Hash an API key with HMAC-SHA256
 */
export async function hashApiKey(apiKey: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(apiKey);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);

  // Convert to hex string
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Generate a secure random API key
 */
export function generateApiKey(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const randomBytes = crypto.getRandomValues(new Uint8Array(API_KEY_LENGTH));

  let key = API_KEY_PREFIX;
  for (let i = 0; i < API_KEY_LENGTH; i++) {
    // eslint-disable-next-line security/detect-object-injection -- Safe array access with modulo
    key += chars[randomBytes[i] % chars.length];
  }

  return key;
}

/**
 * Generate a random ID
 */
export function generateRandomId(length: number = DEFAULT_RANDOM_ID_LENGTH): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const randomBytes = crypto.getRandomValues(new Uint8Array(length));

  let id = '';
  for (let i = 0; i < length; i++) {
    // eslint-disable-next-line security/detect-object-injection -- Safe array access with modulo
    id += chars[randomBytes[i] % chars.length];
  }

  return id;
}

/**
 * Encrypt S3 credentials using AES-256-GCM
 * Returns base64-encoded encrypted data with IV prepended (IV:ciphertext format)
 */
export async function encryptCredentials(
  accessKeyId: string,
  secretAccessKey: string,
  encryptionKey: string
): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify({ accessKeyId, secretAccessKey }));

  const keyData = encoder.encode(encryptionKey);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    await crypto.subtle.digest('SHA-256', keyData),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    data
  );

  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);

  return btoa(String.fromCharCode(...combined));
}

/**
 * Decrypt S3 credentials encrypted with AES-256-GCM
 * Expects base64-encoded data with IV prepended (IV:ciphertext format)
 */
export async function decryptCredentials(
  encryptedData: string,
  encryptionKey: string
): Promise<{ accessKeyId: string; secretAccessKey: string }> {
  const encoder = new TextEncoder();
  const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));

  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);

  const keyData = encoder.encode(encryptionKey);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    await crypto.subtle.digest('SHA-256', keyData),
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    ciphertext
  );

  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(decrypted));
}
