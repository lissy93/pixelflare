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

export function createAuthContext(
  owner: string,
  email: string,
  isApiKey = false,
  scopes?: string[]
): import('./types').AuthContext {
  return { owner, email, isApiKey, scopes };
}

/**
 * Check if client IP matches allowed IPs (supports CIDR ranges)
 *
 * NOTE: CIDR implementation is simplified and uses basic prefix matching.
 * For production use with complex CIDR requirements, consider using a proper
 * CIDR library like 'ipaddr.js' or 'ip-cidr' which properly handle:
 * - Arbitrary subnet masks (e.g., /25, /27)
 * - IPv6 CIDR ranges
 * - Edge cases in IP range calculations
 */
export function isIpAllowed(clientIp: string | undefined, allowedIps: string[] | null): boolean {
  if (!allowedIps || allowedIps.length === 0) return true;
  if (!clientIp) return false;

  return allowedIps.some((allowed) => {
    if (allowed.includes('/')) {
      const [network, bits] = allowed.split('/');
      return (
        clientIp === network ||
        clientIp.startsWith(
          network
            .split('.')
            .slice(0, parseInt(bits) / 8)
            .join('.')
        )
      );
    }
    return clientIp === allowed;
  });
}
