/**
 * Tests for tags service
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockDb } from '@/__tests__/utils/test-helpers';
import { listTags, getTag, createTag, updateTag, deleteTag } from '@/services/tags';

vi.mock('../../../database/schema', () => ({
  tags: {},
  imageTags: {},
  images: {},
  users: {},
}));

describe('tags service', () => {
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    mockDb = createMockDb();
    vi.clearAllMocks();
  });

  describe('listTags', () => {
    it('should list tags with counts', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        groupBy: vi.fn().mockResolvedValue([
          { tag_slug: 'tag1', count: 5 },
          { tag_slug: 'tag2', count: 3 },
        ]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const selectChain2 = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([
          {
            tag_slug: 'tag1',
            description: 'Tag 1',
            color: '#FF0000',
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
          },
          {
            tag_slug: 'tag2',
            description: 'Tag 2',
            color: '#00FF00',
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
          },
        ]),
      };

      (mockDb.select as any).mockReturnValueOnce(selectChain).mockReturnValueOnce(selectChain2);

      const tags = await listTags(mockDb, 'user@example.com');

      expect(tags).toHaveLength(2);
      expect(tags[0].count).toBe(5);
    });
  });

  describe('getTag', () => {
    it('should get a specific tag with count', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([
          {
            tag_slug: 'test-tag',
            description: 'Test',
            color: '#FF0000',
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
          },
        ]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const countChain = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ count: 5 }]),
      };

      (mockDb.select as any).mockReturnValueOnce(selectChain).mockReturnValueOnce(countChain);

      const tag = await getTag(mockDb, 'user@example.com', 'test-tag');

      expect(tag).toBeDefined();
      expect(tag?.tag).toBe('test-tag');
      expect(tag?.count).toBe(5);
    });

    it('should return null for non-existent tag', async () => {
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const tag = await getTag(mockDb, 'user@example.com', 'non-existent');

      expect(tag).toBeNull();
    });
  });

  describe('createTag', () => {
    it('should create a tag successfully', async () => {
      // Mock getTag to return null (tag doesn't exist)
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      (mockDb as any).insert = vi.fn().mockReturnThis();
      (mockDb as any).values = vi.fn().mockReturnThis();
      (mockDb as any).onConflictDoNothing = vi.fn().mockResolvedValue(undefined);

      const tagData = {
        tag: 'new-tag',
        description: 'New Tag',
        color: '#FF0000',
      };

      const result = await createTag(mockDb, 'user@example.com', tagData);

      expect(result.tag).toBe('new-tag');
      expect(result.description).toBe('New Tag');
      expect(result.count).toBe(0);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should throw ConflictError when tag already exists', async () => {
      // Mock user insert for onConflictDoNothing
      (mockDb as any).insert = vi.fn().mockReturnThis();
      (mockDb as any).values = vi.fn().mockReturnThis();
      (mockDb as any).onConflictDoNothing = vi.fn().mockResolvedValue(undefined);

      // Mock getTag to return an existing tag - first select for the tag
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([
          {
            tag_slug: 'existing-tag',
            description: 'Existing',
            color: '#FF0000',
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
          },
        ]),
      };

      // Second select for the count
      const countChain = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ count: 5 }]),
      };

      mockDb.select = vi.fn().mockReturnValueOnce(selectChain).mockReturnValueOnce(countChain);

      const tagData = {
        tag: 'existing-tag',
        description: 'Trying to recreate',
        color: '#00FF00',
      };

      await expect(createTag(mockDb, 'user@example.com', tagData)).rejects.toThrow(
        "Tag 'existing-tag' already exists"
      );
    });
  });

  describe('updateTag', () => {
    it('should update a tag', async () => {
      (mockDb as any).update = vi.fn().mockReturnThis();
      (mockDb as any).set = vi.fn().mockReturnThis();
      (mockDb as any).where = vi.fn().mockResolvedValue(undefined);

      // Mock getTag to return updated tag
      const selectChain = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([
          {
            tag_slug: 'test-tag',
            description: 'Updated',
            color: '#00FF00',
            created_at: '2024-01-01',
            updated_at: '2024-01-02',
          },
        ]),
      };
      mockDb.select = vi.fn().mockReturnValue(selectChain);

      const countChain = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ count: 3 }]),
      };

      (mockDb.select as any).mockReturnValueOnce(selectChain).mockReturnValueOnce(countChain);

      const result = await updateTag(mockDb, 'user@example.com', 'test-tag', {
        description: 'Updated',
      });

      expect(result?.description).toBe('Updated');
      expect(mockDb.update).toHaveBeenCalled();
    });
  });

  describe('deleteTag', () => {
    it('should delete a tag and its associations', async () => {
      (mockDb as any).delete = vi.fn().mockReturnThis();
      (mockDb as any).where = vi.fn().mockResolvedValue(undefined);

      await deleteTag(mockDb, 'user@example.com', 'test-tag');

      expect(mockDb.delete).toHaveBeenCalledTimes(2); // Once for tags, once for imageTags
    });
  });
});
