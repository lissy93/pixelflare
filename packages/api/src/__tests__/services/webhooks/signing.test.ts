/**
 * Tests for webhook signing
 */

import { describe, it, expect } from 'vitest';
import { signPayload } from '@/services/webhooks/signing';

describe('signPayload', () => {
  it('should generate HMAC-SHA256 signature', async () => {
    const payload = JSON.stringify({ event: 'test', data: { id: '123' } });
    const secret = 'test-secret-key';

    const signature = await signPayload(payload, secret);

    expect(signature).toBeDefined();
    expect(typeof signature).toBe('string');
    expect(signature).toHaveLength(64); // SHA-256 = 64 hex chars
    expect(signature).toMatch(/^[0-9a-f]{64}$/);
  });

  it('should generate consistent signatures for same input', async () => {
    const payload = JSON.stringify({ event: 'test', data: { id: '123' } });
    const secret = 'test-secret-key';

    const signature1 = await signPayload(payload, secret);
    const signature2 = await signPayload(payload, secret);
    const signature3 = await signPayload(payload, secret);

    expect(signature1).toBe(signature2);
    expect(signature2).toBe(signature3);
  });

  it('should generate different signatures for different payloads', async () => {
    const payload1 = JSON.stringify({ event: 'test1' });
    const payload2 = JSON.stringify({ event: 'test2' });
    const secret = 'test-secret-key';

    const signature1 = await signPayload(payload1, secret);
    const signature2 = await signPayload(payload2, secret);

    expect(signature1).not.toBe(signature2);
  });

  it('should generate different signatures for different secrets', async () => {
    const payload = JSON.stringify({ event: 'test' });
    const secret1 = 'secret-key-1';
    const secret2 = 'secret-key-2';

    const signature1 = await signPayload(payload, secret1);
    const signature2 = await signPayload(payload, secret2);

    expect(signature1).not.toBe(signature2);
  });

  it('should handle empty payload', async () => {
    const signature = await signPayload('', 'test-secret');
    expect(signature).toBeDefined();
    expect(signature).toMatch(/^[0-9a-f]{64}$/);
  });

  it('should handle special characters in payload', async () => {
    const payload = JSON.stringify({
      message: 'Test with emoji 🎉 and unicode 日本語',
      special: '<>&"\'',
    });
    const secret = 'test-secret';

    const signature = await signPayload(payload, secret);
    expect(signature).toBeDefined();
    expect(signature).toMatch(/^[0-9a-f]{64}$/);
  });

  it('should handle large payloads', async () => {
    const largePayload = JSON.stringify({ data: 'x'.repeat(100000) });
    const secret = 'test-secret';

    const signature = await signPayload(largePayload, secret);
    expect(signature).toBeDefined();
    expect(signature).toMatch(/^[0-9a-f]{64}$/);
  });

  it('should be sensitive to whitespace changes', async () => {
    const payload1 = JSON.stringify({ event: 'test' });
    const payload2 = JSON.stringify({ event: 'test' }, null, 2); // Pretty-printed
    const secret = 'test-secret';

    const signature1 = await signPayload(payload1, secret);
    const signature2 = await signPayload(payload2, secret);

    // Different formatting = different signature
    expect(signature1).not.toBe(signature2);
  });

  it('should produce known signature for test vector', async () => {
    // Test vector for verification
    const payload = 'test-payload';
    const secret = 'test-secret';

    const signature = await signPayload(payload, secret);

    // Generate expected signature using Web Crypto API
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
    const expected = Array.from(new Uint8Array(sig))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    expect(signature).toBe(expected);
  });
});
