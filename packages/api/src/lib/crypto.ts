/**
 * PixelFlare CDN - Cryptographic Utilities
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
