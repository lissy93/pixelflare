/**
 * Tests for API keys service
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockDb } from '@/__tests__/utils/test-helpers';
import { listApiKeys, createApiKey, revokeApiKey } from '@/services/keys';

vi.mock('../../../database/schema', () => ({
  apiKeys: {},
}));

vi.mock('@/lib/crypto', () => ({
  generateApiKey: vi.fn(() => 'test_key_1234567890'),
  hashApiKey: vi.fn(() => Promise.resolve('hashed_key')),
  generateRandomId: vi.fn(() => 'key_test123'),
}));

describe('keys service', () => {
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    mockDb = createMockDb();
    vi.clearAllMocks();
  });

  describe('listApiKeys', () => {
    it('should list API keys without plaintext keys', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([
          {
            key_id: 'key1',
            scopes: '["read","write"]',
            created_at: '2024-01-01',
            last_used_at: null,
            revoked_at: null,
          },
          {
            key_id: 'key2',
            scopes: '["read"]',
            created_at: '2024-01-02',
            last_used_at: null,
            revoked_at: null,
          },
        ]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const keys = await listApiKeys(mockDb, 'user@example.com');

      expect(keys).toHaveLength(2);
      expect(keys[0].key_id).toBe('key1');
      expect(keys[0].scopes).toEqual(['read', 'write']);
      expect(keys[0]).not.toHaveProperty('key');
    });
  });

  describe('createApiKey', () => {
    it('should create a new API key', async () => {
      mockDb.insert = vi.fn().mockReturnThis();
      mockDb.values = vi.fn().mockResolvedValue(undefined);

      const result = await createApiKey(
        mockDb,
        'user@example.com',
        { scopes: ['read', 'write'] },
        'secret'
      );

      expect(result.key_id).toBe('key_test123');
      expect(result.key).toBe('test_key_1234567890'); // Plaintext key only returned once
      expect(result.scopes).toEqual(['read', 'write']);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should filter invalid scopes', async () => {
      mockDb.insert = vi.fn().mockReturnThis();
      mockDb.values = vi.fn().mockResolvedValue(undefined);

      const result = await createApiKey(
        mockDb,
        'user@example.com',
        { scopes: ['read', 'invalid' as any, 'write'] },
        'secret'
      );

      expect(result.scopes).toEqual(['read', 'write']);
    });
  });

  describe('revokeApiKey', () => {
    it('should revoke an existing API key', async () => {
      const updateChain = {
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([{ key_id: 'key1' }]),
      };
      mockDb.update = vi.fn().mockReturnValue(updateChain);

      const result = await revokeApiKey(mockDb, 'user@example.com', 'key1');

      expect(result).toBe(true);
      expect(mockDb.update).toHaveBeenCalled();
    });

    it('should return false if key not found', async () => {
      const updateChain = {
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([]),
      };
      mockDb.update = vi.fn().mockReturnValue(updateChain);

      const result = await revokeApiKey(mockDb, 'user@example.com', 'non-existent');

      expect(result).toBe(false);
    });
  });
});
