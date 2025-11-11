/**
 * Tests for favourites service
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { addFavourite, removeFavourite, isFavourited, listFavouritedImageIds } from '@/services/favourites';
import { createMockDb } from '../utils/test-helpers';

vi.mock('../../../database/schema', () => ({
  favourites: {},
}));

describe('favourites service', () => {
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    mockDb = createMockDb();
    vi.clearAllMocks();
  });

  describe('addFavourite', () => {
    it('should add an image to favourites', async () => {
      (mockDb as any).insert = vi.fn().mockReturnThis();
      (mockDb as any).values = vi.fn().mockReturnThis();
      (mockDb as any).onConflictDoNothing = vi.fn().mockResolvedValue(undefined);

      await addFavourite(mockDb, 'user@example.com', 'img123');

      expect((mockDb as any).insert).toHaveBeenCalled();
      expect((mockDb as any).values).toHaveBeenCalled();
    });
  });

  describe('removeFavourite', () => {
    it('should remove an image from favourites', async () => {
      (mockDb as any).delete = vi.fn().mockReturnThis();
      (mockDb as any).where = vi.fn().mockResolvedValue(undefined);

      await removeFavourite(mockDb, 'user@example.com', 'img123');

      expect(mockDb.delete).toHaveBeenCalled();
    });
  });

  describe('isFavourited', () => {
    it('should return true if image is favourited', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ image_id: 'img123' }]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const result = await isFavourited(mockDb, 'user@example.com', 'img123');

      expect(result).toBe(true);
    });

    it('should return false if image is not favourited', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const result = await isFavourited(mockDb, 'user@example.com', 'img123');

      expect(result).toBe(false);
    });
  });

  describe('listFavouritedImageIds', () => {
    it('should list all favourited image IDs', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockResolvedValue([
          { image_id: 'img1' },
          { image_id: 'img2' },
          { image_id: 'img3' },
        ]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const ids = await listFavouritedImageIds(mockDb, 'user@example.com');

      expect(ids).toEqual(['img1', 'img2', 'img3']);
    });

    it('should return empty array if no favourites', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockResolvedValue([]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const ids = await listFavouritedImageIds(mockDb, 'user@example.com');

      expect(ids).toEqual([]);
    });
  });
});
