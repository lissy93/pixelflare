/**
 * Tests for crypto utilities
 */

import { describe, it, expect } from 'vitest';
import { generateRandomId, generateApiKey } from '@/lib/crypto';

describe('crypto utilities', () => {
  describe('generateRandomId', () => {
    it('should generate a random ID of specified length', () => {
      const id = generateRandomId(16);
      expect(id).toHaveLength(16);
      expect(id).toMatch(/^[a-z0-9]+$/);
    });

    it('should generate different IDs on multiple calls', () => {
      const id1 = generateRandomId(16);
      const id2 = generateRandomId(16);
      expect(id1).not.toBe(id2);
    });

    it('should generate IDs of different lengths', () => {
      expect(generateRandomId(8)).toHaveLength(8);
      expect(generateRandomId(32)).toHaveLength(32);
    });
  });

  describe('generateApiKey', () => {
    it('should generate a valid API key', () => {
      const key = generateApiKey();
      expect(key).toMatch(/^pxf_[a-zA-Z0-9]{32}$/);
    });

    it('should generate different keys on multiple calls', () => {
      const key1 = generateApiKey();
      const key2 = generateApiKey();
      expect(key1).not.toBe(key2);
    });

    it('should always start with pxf_ prefix', () => {
      for (let i = 0; i < 5; i++) {
        const key = generateApiKey();
        expect(key.startsWith('pxf_')).toBe(true);
      }
    });
  });
});
