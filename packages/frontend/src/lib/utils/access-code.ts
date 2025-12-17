/**
 * Utilities for handling access codes (encrypted image tokens)
 * Supports both pipe-separated and base64url formats
 */

/**
 * Encode a pipe-separated token to base64url format
 * @param token - Token in format: imageId|variant|expiresAt|kver|hmac (with || after imageId)
 * @returns Base64url-encoded token
 */
export function encodeTokenToBase64url(token: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(token);
  const base64 = btoa(String.fromCharCode(...bytes));
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Decode a base64url token back to pipe-separated format
 * @param encoded - Base64url-encoded token
 * @returns Pipe-separated token, or null if invalid
 */
export function decodeBase64urlToToken(encoded: string): string | null {
  try {
    let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const decoder = new TextDecoder();
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Check if a string is a valid pipe-separated token format
 */
export function isValidTokenFormat(token: string): boolean {
  const parts = token.split('|');
  return parts.length === 5 && parts[0].length > 0 && parts[1] === '';
}

/**
 * Smart parser that accepts multiple input formats:
 * - Full URL with ?t= parameter
 * - Just the token (pipe-separated)
 * - Base64url-encoded token
 *
 * @param input - User input (URL or token)
 * @returns Pipe-separated token ready for use in URL, or null if invalid
 */
export function parseAccessCodeInput(input: string): string | null {
  if (!input || input.trim() === '') return null;

  const trimmed = input.trim();

  // Try to extract from full URL
  try {
    const url = new URL(trimmed);
    const tokenParam = url.searchParams.get('t');
    if (tokenParam) {
      // Recursively parse the extracted token
      return parseAccessCodeInput(tokenParam);
    }
  } catch {
    // Not a valid URL, continue to other formats
  }

  // Check if it's already a valid pipe-separated token
  if (isValidTokenFormat(trimmed)) {
    return trimmed;
  }

  // Try to decode as base64url
  const decoded = decodeBase64urlToToken(trimmed);
  if (decoded && isValidTokenFormat(decoded)) {
    return decoded;
  }

  return null;
}

/**
 * Validate if a token is expired based on timestamp
 */
export function isTokenExpired(token: string): boolean {
  const parts = token.split('|');
  if (parts.length !== 5) return true;

  const expiresAt = parseInt(parts[2], 10);
  if (isNaN(expiresAt)) return true;

  return Date.now() / 1000 > expiresAt;
}
