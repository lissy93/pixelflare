/**
 * Tests for images service
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Image } from '@pixflare/shared/types';
import { createMockDb, createMockEnv } from '@/__tests__/utils/test-helpers';
import {
  imageToResource,
  createImage,
  getImage,
  updateImage,
  deleteImage,
  markImageAsUploaded,
} from '@/services/images';

describe('images service', () => {
  let mockDb: any;
  let mockEnv: any;

  beforeEach(() => {
    mockDb = createMockDb();
    mockEnv = createMockEnv();
  });

  describe('imageToResource', () => {
    it('should convert database image to API resource', () => {
      const image: Image = {
        id: 'img123',
        owner: 'user@example.com',
        album_slug: 'vacation',
        filename: 'photo.jpg',
        alt: 'A nice photo',
        size_bytes: 1024000,
        content_type: 'image/jpeg',
        width: 1920,
        height: 1080,
        uploaded: 1,
        deleted_at: null,
        variants_ready: '["w512","w1024"]',
        visibility: 'public',
        license: 'CC0-1.0',
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        backup_status: 'pending',
        backup_synced_at: null,
        backup_s3_key: null,
        backup_error: null,
        is_encrypted: 0,
        key_version: null,
        permission: 'inherit',
        embed_license: 0,
        upload_token_id: null,
      };

      const result = imageToResource(image, ['nature', 'travel'], 'cdn.example.com', false);

      expect(result.id).toBe('img123');
      expect(result.filename).toBe('photo.jpg');
      expect(result.tags).toEqual(['nature', 'travel']);
      expect(result.status.variants_ready).toEqual(['w512', 'w1024']);
      expect(result.is_favourited).toBe(false);
      expect(result.urls).toBeDefined();
      expect(result.urls.default).toContain('cdn.example.com');
    });

    it('should handle missing variants_ready', () => {
      const image = {
        id: 'img123',
        owner: 'user@example.com',
        album_slug: 'test',
        filename: 'photo.jpg',
        alt: null,
        size_bytes: 1024,
        content_type: 'image/jpeg',
        width: null,
        height: null,
        uploaded: 1,
        deleted_at: null,
        variants_ready: '[]',
        visibility: 'public',
        license: 'CC0-1.0',
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        is_encrypted: 0,
        key_version: null,
      } as Image;

      const result = imageToResource(image, [], 'cdn.example.com');

      expect(result.status.variants_ready).toEqual([]);
    });

    it('should mark image as favourited', () => {
      const image = {
        id: 'img123',
        owner: 'user@example.com',
        album_slug: 'test',
        filename: 'photo.jpg',
        alt: null,
        size_bytes: 1024,
        content_type: 'image/jpeg',
        width: null,
        height: null,
        uploaded: 1,
        deleted_at: null,
        variants_ready: '[]',
        visibility: 'public',
        license: 'CC0-1.0',
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        is_encrypted: 0,
        key_version: null,
      } as Image;

      const result = imageToResource(image, [], 'cdn.example.com', true);

      expect(result.is_favourited).toBe(true);
    });
  });

  describe('createImage', () => {
    it('should create a new image', async () => {
      const mockImage = {
        id: 'img123',
        owner: 'user@example.com',
        filename: 'photo.jpg',
        album_slug: 'test',
        size_bytes: 1024,
        content_type: 'image/jpeg',
        uploaded: 0,
        deleted_at: null,
        variants_ready: '[]',
        visibility: 'public',
        license: null,
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        alt: null,
        width: null,
        height: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        is_encrypted: 0,
        key_version: null,
      };

      // Mock select for existing images check
      const selectMock1 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]), // No existing images
      };

      // Mock select for favourite check
      const selectMock2 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };

      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        return selectCallCount === 1 ? selectMock1 : selectMock2;
      });

      // Mock insert chain
      const insertMock = {
        values: vi.fn().mockReturnThis(),
        onConflictDoNothing: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([mockImage]),
      };
      mockDb.insert.mockReturnValue(insertMock);

      const result = await createImage(
        mockDb,
        'user@example.com',
        {
          filename: 'photo.jpg',
          content_type: 'image/jpeg',
          size_bytes: 1024,
          album: 'test',
          tags: ['nature'],
        },
        'cdn.example.com',
        'api.example.com',
        'test-upload-secret',
        {} as any
      );

      expect(result).toBeDefined();
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should handle album creation when album does not exist', async () => {
      const mockImage = {
        id: 'img123',
        owner: 'user@example.com',
        filename: 'photo.jpg',
        album_slug: 'new-album',
        size_bytes: 1024,
        content_type: 'image/jpeg',
        uploaded: 0,
        deleted_at: null,
        variants_ready: '[]',
        visibility: 'public',
        license: null,
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        alt: null,
        width: null,
        height: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        is_encrypted: 0,
        key_version: null,
      };

      // Mock select for existing images
      const selectMock1 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]),
      };

      // Mock select for favourite check
      const selectMock2 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };

      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        return selectCallCount === 1 ? selectMock1 : selectMock2;
      });

      // Mock insert chain
      const insertMock = {
        values: vi.fn().mockReturnThis(),
        onConflictDoNothing: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([mockImage]),
      };
      mockDb.insert.mockReturnValue(insertMock);
      mockDb.onConflictDoNothing.mockReturnValue(mockDb);

      await createImage(
        mockDb,
        'user@example.com',
        {
          filename: 'photo.jpg',
          content_type: 'image/jpeg',
          size_bytes: 1024,
          album: 'new-album',
          tags: [],
        },
        'cdn.example.com',
        'api.example.com',
        'test-upload-secret',
        {} as any
      );

      expect(mockDb.insert).toHaveBeenCalled();
    });
  });

  describe('getImage', () => {
    it('should get image by ID', async () => {
      const mockImage = {
        id: 'img123',
        owner: 'user@example.com',
        filename: 'photo.jpg',
        album_slug: 'test',
        size_bytes: 1024,
        content_type: 'image/jpeg',
        uploaded: 1,
        deleted_at: null,
        variants_ready: '[]',
        visibility: 'public',
        license: null,
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        alt: null,
        width: null,
        height: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        is_encrypted: 0,
        key_version: null,
      };

      // Mock first select for image
      const selectMock1 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockImage]),
      };

      // Mock second select for tags
      const selectMock2 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ tag_slug: 'test' }]),
      };

      // Mock third select for favourite
      const selectMock3 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };

      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1) return selectMock1;
        if (selectCallCount === 2) return selectMock2;
        return selectMock3;
      });

      const result = await getImage(mockDb, 'user@example.com', 'img123', 'cdn.example.com');

      expect(result).toBeDefined();
      expect(result?.id).toBe('img123');
    });

    it('should return null when image not found', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await getImage(mockDb, 'user@example.com', 'nonexistent', 'cdn.example.com');

      expect(result).toBeNull();
    });
  });

  describe('updateImage', () => {
    it('should update image metadata', async () => {
      const mockImage = {
        id: 'img123',
        owner: 'user@example.com',
        filename: 'photo.jpg',
        album_slug: 'test',
        size_bytes: 1024,
        content_type: 'image/jpeg',
        uploaded: 1,
        deleted_at: null,
        variants_ready: '[]',
        visibility: 'public',
        license: null,
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        alt: 'Updated alt text',
        width: null,
        height: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        is_encrypted: 0,
        key_version: null,
      };

      // Mock getImage call (3 selects)
      const selectMock1 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockImage]),
      };
      const selectMock2 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ tag_slug: 'test' }]),
      };
      const selectMock3 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };

      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1 || selectCallCount === 4) return selectMock1;
        if (selectCallCount === 2 || selectCallCount === 5) return selectMock2;
        return selectMock3;
      });

      // Mock update chain
      const updateMock = {
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([mockImage]),
      };
      mockDb.update.mockReturnValue(updateMock);

      const result = await updateImage(
        mockDb,
        'user@example.com',
        'img123',
        { alt: 'Updated alt text' },
        'cdn.example.com',
        mockEnv
      );

      expect(result).toBeDefined();
      expect(mockDb.update).toHaveBeenCalled();
    });

    it('should return null when image not found', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await updateImage(
        mockDb,
        'user@example.com',
        'nonexistent',
        { alt: 'New alt' },
        'cdn.example.com',
        mockEnv
      );

      expect(result).toBeNull();
    });

    it('should copy R2 object and variants when renaming', async () => {
      const mockImage = {
        id: 'img123',
        owner: 'user@example.com',
        filename: 'photo.jpg',
        album_slug: 'test',
        uploaded: 1,
        deleted_at: null,
        variants_ready: '[]',
        visibility: 'public',
        is_private: 0,
        nsfw: 0,
        is_encrypted: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const imageSelect = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([mockImage]),
      };
      const tagsSelect = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]),
      };
      const emptySelect = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };
      const filenamesSelect = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ filename: 'photo.jpg' }]),
      };

      // getImage (1-3), filename uniqueness check (4), final getImage (5-7)
      let selectCallCount = 0;
      mockDb.select.mockImplementation(() => {
        selectCallCount++;
        if (selectCallCount === 1 || selectCallCount === 5) return imageSelect;
        if (selectCallCount === 2 || selectCallCount === 6) return tagsSelect;
        if (selectCallCount === 4) return filenamesSelect;
        return emptySelect;
      });

      const r2Object = { body: 'data', httpMetadata: {}, customMetadata: {} };
      mockEnv.R2_BUCKET = {
        get: vi.fn().mockResolvedValue(r2Object),
        put: vi.fn().mockResolvedValue(undefined),
        list: vi.fn().mockResolvedValue({
          objects: [{ key: 'user@example.com/test/photo.jpg/__variants/w512.webp' }],
        }),
      };

      await updateImage(
        mockDb,
        'user@example.com',
        'img123',
        { filename: 'renamed.jpg' },
        'cdn.example.com',
        mockEnv
      );

      expect(mockEnv.R2_BUCKET.get).toHaveBeenCalledWith('user@example.com/test/photo.jpg');
      expect(mockEnv.R2_BUCKET.put).toHaveBeenCalledWith(
        'user@example.com/test/renamed.jpg',
        'data',
        expect.any(Object)
      );
      expect(mockEnv.R2_BUCKET.list).toHaveBeenCalledWith({
        prefix: 'user@example.com/test/photo.jpg/__variants/',
      });
      expect(mockEnv.R2_BUCKET.put).toHaveBeenCalledWith(
        'user@example.com/test/renamed.jpg/__variants/w512.webp',
        'data',
        expect.any(Object)
      );
      expect(mockDb.insert).toHaveBeenCalled();
      expect(mockDb.update).toHaveBeenCalled();
    });
  });

  describe('deleteImage', () => {
    it('should soft delete an image', async () => {
      const mockImage = {
        id: 'img123',
        owner: 'user@example.com',
        filename: 'photo.jpg',
        album_slug: 'test',
        size_bytes: 1024,
        content_type: 'image/jpeg',
        uploaded: 1,
        deleted_at: new Date().toISOString(),
        variants_ready: '[]',
        visibility: 'public',
        license: null,
        expiration_date: null,
        is_private: 0,
        strip_metadata: 0,
        nsfw: 0,
        alt: null,
        width: null,
        height: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_accessed_at: null,
        is_encrypted: 0,
        key_version: null,
      };

      // Mock the update chain
      const updateMock = {
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([mockImage]),
      };
      mockDb.update.mockReturnValue(updateMock);

      // Mock the select chain for tags
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ tag_slug: 'test' }]),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await deleteImage(
        mockDb,
        'user@example.com',
        'img123',
        'cdn.example.com',
        mockEnv
      );

      expect(result).toBeDefined();
      expect(result?.id).toBe('img123');
      expect(mockDb.update).toHaveBeenCalled();
    });

    it('should return null when image not found', async () => {
      const updateMock = {
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([]),
      };
      mockDb.update.mockReturnValue(updateMock);

      const result = await deleteImage(
        mockDb,
        'user@example.com',
        'nonexistent',
        'cdn.example.com',
        mockEnv
      );

      expect(result).toBeNull();
    });
  });

  describe('markImageAsUploaded', () => {
    it('should mark image as uploaded', async () => {
      mockDb.update.mockReturnValue(mockDb);
      mockDb.set.mockReturnValue(mockDb);
      mockDb.where.mockReturnValue(mockDb);
      mockDb.run.mockResolvedValue(undefined);

      await markImageAsUploaded(mockDb, 'img123', mockEnv, 'user@example.com');

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.run).toHaveBeenCalled();
    });
  });
});
