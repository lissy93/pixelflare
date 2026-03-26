export function base64UrlDecode(str: string): string {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

export function toHex(buffer: ArrayBuffer, length?: number): string {
  const bytes = Array.from(new Uint8Array(buffer));
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return length ? hex.slice(0, length) : hex;
}

export function sanitizeUsername(username: string): string {
  return username
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function hashUsername(sub: string, length: number): Promise<string> {
  const data = new TextEncoder().encode(sub);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return toHex(hashBuffer, length);
}

export function parseMockAuthHeader(header: string): { owner: string; email: string } | null {
  try {
    const mockAuth = JSON.parse(header) as { owner: string; email?: string };
    if (!mockAuth.owner || typeof mockAuth.owner !== 'string') return null;

    const owner = sanitizeUsername(mockAuth.owner);
    if (!owner) return null;

    return { owner, email: mockAuth.email || `${owner}@mock.local` };
  } catch {
    return null;
  }
}

export function createAuthContext(
  owner: string,
  email: string,
  isApiKey = false,
  scopes?: string[]
): import('./types').AuthContext {
  return { owner, email, isApiKey, scopes };
}

/**
 * Parse an IPv4 address string into a 32-bit unsigned integer.
 * Returns null if the address is invalid.
 */
function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;

  let result = 0;
  for (const part of parts) {
    const n = parseInt(part, 10);
    if (isNaN(n) || n < 0 || n > 255) return null;
    result = (result << 8) | n;
  }
  return result >>> 0; // Ensure unsigned
}

/**
 * Check if client IP matches allowed IPs (supports IPv4 CIDR ranges with arbitrary masks)
 */
export function isIpAllowed(clientIp: string | undefined, allowedIps: string[] | null): boolean {
  if (!allowedIps || allowedIps.length === 0) return true;
  if (!clientIp) return false;

  const clientInt = ipv4ToInt(clientIp);
  if (clientInt === null) return false;

  return allowedIps.some((allowed) => {
    if (allowed.includes('/')) {
      const [network, bitsStr] = allowed.split('/');
      const networkInt = ipv4ToInt(network);
      const bits = parseInt(bitsStr, 10);
      if (networkInt === null || isNaN(bits) || bits < 0 || bits > 32) return false;

      const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
      return (clientInt & mask) === (networkInt & mask);
    }
    return clientIp === allowed;
  });
}
