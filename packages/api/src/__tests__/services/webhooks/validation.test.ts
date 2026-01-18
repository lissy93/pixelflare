/**
 * Tests for webhook validation
 */

import { describe, it, expect } from 'vitest';
import { ValidationError } from '@/lib/errors';
import { validateWebhookUrl, generateWebhookSecret } from '@/services/webhooks/validation';

describe('validateWebhookUrl', () => {
  it('should accept valid HTTPS URLs', () => {
    expect(() => validateWebhookUrl('https://example.com/webhook')).not.toThrow();
    expect(() => validateWebhookUrl('https://api.example.com/hooks/receive')).not.toThrow();
    expect(() => validateWebhookUrl('https://subdomain.example.co.uk/path')).not.toThrow();
  });

  it('should reject HTTP URLs', () => {
    expect(() => validateWebhookUrl('http://example.com/webhook')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('http://example.com/webhook')).toThrow(
      'Webhook URL must use HTTPS protocol'
    );
  });

  it('should reject non-URL strings', () => {
    expect(() => validateWebhookUrl('not a url')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('not a url')).toThrow('Invalid URL format');
    expect(() => validateWebhookUrl('')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('ftp://example.com')).toThrow(ValidationError);
  });

  it('should reject localhost URLs', () => {
    expect(() => validateWebhookUrl('https://localhost/webhook')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('https://localhost/webhook')).toThrow(
      'Localhost URLs are not allowed'
    );
    expect(() => validateWebhookUrl('https://127.0.0.1/webhook')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('https://[::1]/webhook')).toThrow(ValidationError);
  });

  it('should reject private IP ranges (RFC 1918)', () => {
    // 10.0.0.0/8
    expect(() => validateWebhookUrl('https://10.0.0.1/webhook')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('https://10.255.255.255/webhook')).toThrow(ValidationError);

    // 172.16.0.0/12
    expect(() => validateWebhookUrl('https://172.16.0.1/webhook')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('https://172.31.255.255/webhook')).toThrow(ValidationError);

    // 192.168.0.0/16
    expect(() => validateWebhookUrl('https://192.168.1.1/webhook')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('https://192.168.255.255/webhook')).toThrow(ValidationError);
  });

  it('should reject IP-based URLs', () => {
    expect(() => validateWebhookUrl('https://8.8.8.8/webhook')).toThrow(ValidationError);
    expect(() => validateWebhookUrl('https://8.8.8.8/webhook')).toThrow(
      'IP-based URLs are not allowed, use domain names'
    );
    expect(() => validateWebhookUrl('https://1.1.1.1/webhook')).toThrow(ValidationError);
  });

  it('should accept URLs with ports', () => {
    expect(() => validateWebhookUrl('https://example.com:8443/webhook')).not.toThrow();
    expect(() => validateWebhookUrl('https://api.example.com:443/webhook')).not.toThrow();
  });

  it('should accept URLs with query parameters', () => {
    expect(() => validateWebhookUrl('https://example.com/webhook?token=abc123')).not.toThrow();
    expect(() =>
      validateWebhookUrl('https://example.com/webhook?foo=bar&baz=qux')
    ).not.toThrow();
  });

  it('should accept URLs with fragments', () => {
    expect(() => validateWebhookUrl('https://example.com/webhook#section')).not.toThrow();
  });

  it('should accept URLs with authentication', () => {
    expect(() => validateWebhookUrl('https://user:pass@example.com/webhook')).not.toThrow();
  });
});

describe('generateWebhookSecret', () => {
  it('should generate a 64-character hex string', () => {
    const secret = generateWebhookSecret();
    expect(secret).toHaveLength(64); // 32 bytes = 64 hex chars
    expect(secret).toMatch(/^[0-9a-f]{64}$/);
  });

  it('should generate unique secrets', () => {
    const secret1 = generateWebhookSecret();
    const secret2 = generateWebhookSecret();
    const secret3 = generateWebhookSecret();

    expect(secret1).not.toBe(secret2);
    expect(secret2).not.toBe(secret3);
    expect(secret1).not.toBe(secret3);
  });

  it('should generate cryptographically random secrets', () => {
    const secrets = new Set();
    for (let i = 0; i < 100; i++) {
      secrets.add(generateWebhookSecret());
    }
    // All 100 secrets should be unique
    expect(secrets.size).toBe(100);
  });
});
