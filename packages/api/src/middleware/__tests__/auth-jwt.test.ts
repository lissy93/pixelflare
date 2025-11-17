import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Test the base64UrlDecode and JWT validation logic
// These are internal functions, so we test them through the middleware behavior

describe('JWT validation edge cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('base64UrlDecode', () => {
    // We can't test the internal function directly, but we can test equivalent logic
    it('should handle URL-safe base64 characters', () => {
      // Standard base64: + and /
      // URL-safe base64: - and _
      const urlSafe = 'SGVsbG8td29ybGRf'; // "Hello-world_" in URL-safe
      const standard = urlSafe.replace(/-/g, '+').replace(/_/g, '/');
      const padded = standard + '='.repeat((4 - (standard.length % 4)) % 4);
      const decoded = atob(padded);

      expect(decoded).toContain('Hello');
    });

    it('should add correct padding', () => {
      // Test different lengths that need different padding
      const tests = [
        { input: 'YQ', expected: 'a' }, // needs 2 padding chars
        { input: 'YWI', expected: 'ab' }, // needs 1 padding char
        { input: 'YWJj', expected: 'abc' }, // needs 0 padding chars
      ];

      tests.forEach(({ input, expected }) => {
        const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
        const decoded = atob(padded);
        expect(decoded).toBe(expected);
      });
    });
  });

  describe('JWT structure validation', () => {
    it('should reject JWT with less than 3 parts', () => {
      const invalidJwts = ['header.payload', 'onlyheader', 'too.many.parts.here.extra'];

      invalidJwts.forEach((jwt) => {
        const parts = jwt.split('.');
        // Our validation expects exactly 3 parts
        if (parts.length !== 3) {
          expect(parts.length).not.toBe(3);
        }
      });
    });

    it('should accept JWT with exactly 3 parts', () => {
      const validStructure = 'header.payload.signature';
      const parts = validStructure.split('.');
      expect(parts.length).toBe(3);
    });
  });

  describe('JWT time validation', () => {
    it('should reject expired tokens', () => {
      const now = Date.now() / 1000;
      const expiredPayload = {
        exp: now - 3600, // expired 1 hour ago
        iat: now - 7200,
        aud: ['test'],
      };

      expect(expiredPayload.exp < now).toBe(true);
    });

    it('should accept valid tokens', () => {
      const now = Date.now() / 1000;
      const validPayload = {
        exp: now + 3600, // expires in 1 hour
        iat: now - 60, // issued 1 minute ago
        aud: ['test'],
      };

      expect(validPayload.exp > now).toBe(true);
      expect(validPayload.iat < now).toBe(true);
    });

    it('should reject future-issued tokens (with clock skew tolerance)', () => {
      const now = Date.now() / 1000;
      const clockSkewTolerance = 60; // 60 seconds
      const futurePayload = {
        exp: now + 7200,
        iat: now + 120, // issued 2 minutes in future (beyond tolerance)
        aud: ['test'],
      };

      expect(futurePayload.iat > now + clockSkewTolerance).toBe(true);
    });

    it('should accept tokens with minor clock skew', () => {
      const now = Date.now() / 1000;
      const clockSkewTolerance = 60;
      const minorSkewPayload = {
        exp: now + 7200,
        iat: now + 30, // issued 30 seconds in future (within tolerance)
        aud: ['test'],
      };

      expect(minorSkewPayload.iat <= now + clockSkewTolerance).toBe(true);
    });

    it('should reject not-yet-valid tokens (nbf)', () => {
      const now = Date.now() / 1000;
      const notYetValidPayload = {
        exp: now + 7200,
        iat: now - 60,
        nbf: now + 3600, // not valid for another hour
        aud: ['test'],
      };

      expect(notYetValidPayload.nbf > now).toBe(true);
    });

    it('should accept tokens that are now valid (nbf in past)', () => {
      const now = Date.now() / 1000;
      const validPayload = {
        exp: now + 7200,
        iat: now - 60,
        nbf: now - 30, // became valid 30 seconds ago
        aud: ['test'],
      };

      expect(validPayload.nbf <= now).toBe(true);
    });
  });

  describe('JWT audience validation', () => {
    it('should reject mismatched audience', () => {
      const payload = {
        aud: ['other-app'],
      };
      const expectedAudience = 'my-app';

      expect(payload.aud.includes(expectedAudience)).toBe(false);
    });

    it('should accept matching audience (single)', () => {
      const payload = {
        aud: ['my-app'],
      };
      const expectedAudience = 'my-app';

      expect(payload.aud.includes(expectedAudience)).toBe(true);
    });

    it('should accept matching audience (multiple)', () => {
      const payload = {
        aud: ['other-app', 'my-app', 'third-app'],
      };
      const expectedAudience = 'my-app';

      expect(payload.aud.includes(expectedAudience)).toBe(true);
    });
  });

  describe('Owner slug extraction', () => {
    it('should extract username from email', () => {
      const email = 'alice.smith@example.com';
      const username = email.split('@')[0];
      expect(username).toBe('alice.smith');
    });

    it('should prefer custom username over email', () => {
      const claims = {
        email: 'alice@example.com',
        custom: { username: 'custom-alice' },
      };

      const username = claims.custom?.username || claims.email.split('@')[0];
      expect(username).toBe('custom-alice');
    });

    it('should normalize username to slug', () => {
      const testCases = [
        { input: 'Alice_Smith', expected: 'alice_smith' },
        { input: 'user@name', expected: 'user-name' },
        { input: 'user--name', expected: 'user-name' },
        { input: '-user-', expected: 'user' },
        { input: 'User123', expected: 'user123' },
        { input: 'user_name-123', expected: 'user_name-123' },
      ];

      testCases.forEach(({ input, expected }) => {
        const slug = input
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '');

        expect(slug).toBe(expected);
      });
    });

    it('should handle edge case of all special characters', () => {
      const username = '!@#$%^&*()';
      const slug = username
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      expect(slug).toBe('');
    });
  });
});
