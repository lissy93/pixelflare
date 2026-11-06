/**
 * Tests for storage utilities
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  verifyUploadToken,
  getVariantKey,
  getOriginalKey,
  objectExists,
  generateSignedUploadUrl,
  deleteAllVariants,
} from '@/lib/storage';

describe('storage utilities', () => {
  describe('generateSignedUploadUrl', () => {
    it('should generate a signed upload URL', async () => {
      const result = await generateSignedUploadUrl(
        'img123',
        'api.example.com',
        'test-secret',
        3600
      );

      expect(result.url).toBeDefined();
      expect(result.url).toContain('img123');
      expect(result.url).toContain('token=');
      expect(result.expiresAt).toBeDefined();
    });

    it('should add protocol to host if missing', async () => {
      const result = await generateSignedUploadUrl('img123', 'api.example.com', 'test-secret');

      expect(result.url).toMatch(/^https:\/\//);
    });

    it('should preserve protocol if provided', async () => {
      const result = await generateSignedUploadUrl(
        'img123',
        'https://api.example.com',
        'test-secret'
      );

      expect(result.url).toMatch(/^https:\/\//);
    });
  });

  describe('verifyUploadToken', () => {
    it("should verify valid upload token, returning the token's id", async () => {
      const imageId = 'img123';
      const { url, tokenId } = await generateSignedUploadUrl(
        imageId,
        'api.example.com',
        'test-secret'
      );
      const token = new URL(url).searchParams.get('token')!;

      expect(await verifyUploadToken(token, imageId, 'test-secret')).toBe(tokenId);
    });

    it('should give each URL its own token id', async () => {
      const first = await generateSignedUploadUrl('img123', 'api.example.com', 'test-secret');
      const second = await generateSignedUploadUrl('img123', 'api.example.com', 'test-secret');

      expect(first.tokenId).not.toBe(second.tokenId);
    });

    it('should reject invalid upload token', async () => {
      expect(await verifyUploadToken('invalid-token', 'img123', 'test-secret')).toBeNull();
    });

    it('should reject token for wrong image ID', async () => {
      const { url } = await generateSignedUploadUrl('img123', 'api.example.com', 'test-secret');
      const token = new URL(url).searchParams.get('token')!;

      expect(await verifyUploadToken(token, 'img456', 'test-secret')).toBeNull();
    });

    it('should reject token signed with another secret', async () => {
      const { url } = await generateSignedUploadUrl('img123', 'api.example.com', 'other-secret');
      const token = new URL(url).searchParams.get('token')!;

      expect(await verifyUploadToken(token, 'img123', 'test-secret')).toBeNull();
    });

    it('should reject expired token', async () => {
      // Create a token with past expiration
      const payload = JSON.stringify({
        imageId: 'img123',
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      });
      const token = btoa(payload);

      expect(await verifyUploadToken(token, 'img123', 'test-secret')).toBeNull();
    });

    it('should reject an expired token with a valid signature', async () => {
      const { url } = await generateSignedUploadUrl(
        'img123',
        'api.example.com',
        'test-secret',
        -60
      );
      const token = new URL(url).searchParams.get('token')!;

      expect(await verifyUploadToken(token, 'img123', 'test-secret')).toBeNull();
    });
  });

  describe('getVariantKey', () => {
    it('should generate correct variant key', () => {
      const key = getVariantKey('user', 'album', 'test.jpg', 'w512');

      expect(key).toBe('user/album/test.jpg/__variants/w512.jpg');
      expect(key).toContain('user');
      expect(key).toContain('album');
      expect(key).toContain('__variants');
      expect(key).toContain('w512');
    });

    it('should handle different variant sizes', () => {
      const variants = ['w128', 'w256', 'w512', 'w1024', 'thumb'];

      for (const variant of variants) {
        const key = getVariantKey('user', 'album', 'test.jpg', variant as any);
        expect(key).toContain(variant);
      }
    });
  });

  describe('getOriginalKey', () => {
    it('should generate correct original key', () => {
      const key = getOriginalKey('user', 'album', 'test.jpg');

      expect(key).toContain('user');
      expect(key).toContain('album');
      expect(key).toContain('test.jpg');
    });

    it('should not include variant in original key', () => {
      const key = getOriginalKey('user', 'album', 'test.jpg');

      expect(key).not.toContain('w512');
      expect(key).not.toContain('thumb');
    });
  });

  describe('objectExists', () => {
    let mockR2: any;

    beforeEach(() => {
      mockR2 = {
        head: vi.fn(),
      };
    });

    it('should return true when object exists', async () => {
      mockR2.head.mockResolvedValue({ key: 'test-key' });

      const exists = await objectExists(mockR2, 'test-key');

      expect(exists).toBe(true);
      expect(mockR2.head).toHaveBeenCalledWith('test-key');
    });

    it('should return false when object does not exist', async () => {
      mockR2.head.mockResolvedValue(null);

      const exists = await objectExists(mockR2, 'test-key');

      expect(exists).toBe(false);
    });

    it('should handle R2 errors gracefully', async () => {
      mockR2.head.mockRejectedValue(new Error('R2 error'));

      await expect(objectExists(mockR2, 'test-key')).rejects.toThrow('R2 error');
    });
  });

  describe('deleteAllVariants', () => {
    let mockR2: any;

    beforeEach(() => {
      mockR2 = {
        list: vi.fn().mockResolvedValue({ objects: [] }),
        delete: vi.fn(),
      };
    });

    it('should delete preset and custom variants using correct prefixes', async () => {
      mockR2.list
        .mockResolvedValueOnce({
          objects: [
            { key: 'user/album/test.jpg/__variants/w512.jpg' },
            { key: 'user/album/test.jpg/__variants/thumb.webp' },
          ],
        })
        .mockResolvedValueOnce({
          objects: [{ key: 'user/album/test.jpg-custom-abc123' }],
        });

      const count = await deleteAllVariants(mockR2, 'user', 'album', 'test.jpg');

      expect(count).toBe(3);
      expect(mockR2.list).toHaveBeenCalledWith({
        prefix: 'user/album/test.jpg/__variants/',
        cursor: undefined,
      });
      expect(mockR2.list).toHaveBeenCalledWith({
        prefix: 'user/album/test.jpg-custom-',
        cursor: undefined,
      });
      expect(mockR2.delete).toHaveBeenCalledWith([
        'user/album/test.jpg/__variants/w512.jpg',
        'user/album/test.jpg/__variants/thumb.webp',
      ]);
      expect(mockR2.delete).toHaveBeenCalledWith(['user/album/test.jpg-custom-abc123']);
    });

    it('should delete nothing when no variants exist', async () => {
      const count = await deleteAllVariants(mockR2, 'user', 'album', 'test.jpg');

      expect(count).toBe(0);
      expect(mockR2.delete).not.toHaveBeenCalled();
    });
  });
});
