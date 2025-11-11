/**
 * Tests for Turnstile verification
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { verifyTurnstileToken } from '@/lib/turnstile';

// Mock logger to suppress error logs during tests
vi.mock('@/lib/logger', () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

// Mock global fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('verifyTurnstileToken', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return success for valid token', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        challenge_ts: '2024-01-01T00:00:00Z',
        hostname: 'example.com',
      }),
    });

    const result = await verifyTurnstileToken('valid-token', 'secret-key', '1.2.3.4');

    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      expect.objectContaining({
        method: 'POST',
      })
    );
  });

  it('should return failure for invalid token', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: false,
        'error-codes': ['invalid-input-response'],
      }),
    });

    const result = await verifyTurnstileToken('invalid-token', 'secret-key', '1.2.3.4');

    expect(result.success).toBe(false);
    expect(result.errors).toContain('invalid-input-response');
  });

  it('should handle missing IP address', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
      }),
    });

    const result = await verifyTurnstileToken('valid-token', 'secret-key');

    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalled();
  });

  it('should handle network errors', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    const result = await verifyTurnstileToken('valid-token', 'secret-key', '1.2.3.4');

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Verification request failed');
  });

  it('should handle non-ok HTTP responses', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: async () => {
        throw new Error('Not JSON');
      },
    });

    const result = await verifyTurnstileToken('valid-token', 'secret-key', '1.2.3.4');

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Verification request failed');
  });

  it('should handle malformed JSON response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => {
        throw new Error('Invalid JSON');
      },
    });

    const result = await verifyTurnstileToken('valid-token', 'secret-key', '1.2.3.4');

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Verification request failed');
  });

  it('should include remoteip in request body when provided', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    await verifyTurnstileToken('valid-token', 'secret-key', '1.2.3.4');

    const fetchCall = mockFetch.mock.calls[0];
    const requestBody = fetchCall[1].body as FormData;

    expect(requestBody).toBeInstanceOf(FormData);
    expect(requestBody.get('remoteip')).toBe('1.2.3.4');
    expect(requestBody.get('secret')).toBe('secret-key');
    expect(requestBody.get('response')).toBe('valid-token');
  });

  it('should not include remoteip when not provided', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    await verifyTurnstileToken('valid-token', 'secret-key');

    const fetchCall = mockFetch.mock.calls[0];
    const requestBody = fetchCall[1].body as FormData;

    expect(requestBody).toBeInstanceOf(FormData);
    expect(requestBody.get('remoteip')).toBeNull();
    expect(requestBody.get('secret')).toBe('secret-key');
    expect(requestBody.get('response')).toBe('valid-token');
  });
});
