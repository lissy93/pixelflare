/**
 * Tests for grouping referrer URLs by host, which the API and web app both rely on
 */

import { describe, it, expect } from 'vitest';
import { getReferrerHost } from '@pixflare/shared/utils';

describe('getReferrerHost', () => {
  it('should extract domain from valid URL', () => {
    expect(getReferrerHost('https://example.com/page')).toBe('example.com');
    expect(getReferrerHost('http://example.com/page?query=1')).toBe('example.com');
    expect(getReferrerHost('https://subdomain.example.com')).toBe('subdomain.example.com');
  });

  it('should remove www prefix', () => {
    expect(getReferrerHost('https://www.example.com')).toBe('example.com');
    expect(getReferrerHost('https://www.subdomain.example.com')).toBe('subdomain.example.com');
  });

  it('should return "Direct" for empty referrers', () => {
    expect(getReferrerHost('')).toBe('Direct');
    expect(getReferrerHost('Direct')).toBe('Direct');
    expect(getReferrerHost('Unknown')).toBe('Direct');
  });

  it('should return input as-is for invalid URLs', () => {
    expect(getReferrerHost('not-a-url')).toBe('not-a-url');
    expect(getReferrerHost('just some text')).toBe('just some text');
    expect(getReferrerHost('data:text/plain,hi')).toBe('data:text/plain,hi');
    expect(getReferrerHost('https://www./')).toBe('https://www./');
  });

  it('should handle edge cases', () => {
    expect(getReferrerHost('https://localhost:3000')).toBe('localhost');
    expect(getReferrerHost('https://192.168.1.1')).toBe('192.168.1.1');
  });
});
