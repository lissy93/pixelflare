/**
 * Tests for analytics utility functions
 */

import { describe, it, expect } from 'vitest';
import { extractDomain } from '@/lib/analytics-utils';

describe('extractDomain', () => {
  it('should extract domain from valid URL', () => {
    expect(extractDomain('https://example.com/page')).toBe('example.com');
    expect(extractDomain('http://example.com/page?query=1')).toBe('example.com');
    expect(extractDomain('https://subdomain.example.com')).toBe('subdomain.example.com');
  });

  it('should remove www prefix', () => {
    expect(extractDomain('https://www.example.com')).toBe('example.com');
    expect(extractDomain('https://www.subdomain.example.com')).toBe('subdomain.example.com');
  });

  it('should return "Direct" for empty referrers', () => {
    expect(extractDomain('')).toBe('Direct');
    expect(extractDomain('Direct')).toBe('Direct');
  });

  it('should return input as-is for invalid URLs', () => {
    expect(extractDomain('not-a-url')).toBe('not-a-url');
    expect(extractDomain('just some text')).toBe('just some text');
  });

  it('should handle edge cases', () => {
    expect(extractDomain('https://localhost:3000')).toBe('localhost');
    expect(extractDomain('https://192.168.1.1')).toBe('192.168.1.1');
  });
});
