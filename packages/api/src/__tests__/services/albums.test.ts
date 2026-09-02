/**
 * Tests for albums service
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockDb, createMockEnv } from '@/__tests__/utils/test-helpers';
import { ConflictError, ValidationError } from '@/lib/errors';
import { createAlbum, deleteAlbum, updateAlbum } from '@/services/albums';

// Mock the database module
vi.mock('../../../database/schema', () => ({
  albums: {
    owner: 'owner',
    album_slug: 'album_slug',
    title: 'title',
    description: 'description',
    color: 'color',
    is_favourited: 'is_favourited',
    created_at: 'created_at',
    updated_at: 'updated_at',
  },
  images: {},
}));

describe('createAlbum', () => {
  let mockDb: ReturnType<typeof createMockDb>;
  let mockEnv: ReturnType<typeof createMockEnv>;

  beforeEach(() => {
    mockDb = createMockDb();
    mockEnv = createMockEnv();
    vi.clearAllMocks();
  });

  it('should create an album successfully', async () => {
    // Mock the select chain to return no existing album (empty array)
    // The getAlbum function is called first to check if album exists
    const selectChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]), // No existing album
    };
    mockDb.select = vi.fn().mockReturnValue(selectChain);

    const albumData = {
      album: 'test-album',
      title: 'Test Album',
      description: 'A test album',
    };

    const result = await createAlbum(mockDb, 'user@example.com', albumData, mockEnv);

    expect(result.album).toBe('test-album');
    expect(result.title).toBe('Test Album');
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it('should throw ConflictError if album already exists', async () => {
    // Mock the select chain to return an existing album
    const selectChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([{ album_slug: 'test-album' }]), // Existing album
    };
    mockDb.select = vi.fn().mockReturnValue(selectChain);

    const albumData = {
      album: 'test-album',
      title: 'Test Album',
    };

    await expect(createAlbum(mockDb, 'user@example.com', albumData, mockEnv)).rejects.toThrow(
      ConflictError
    );
  });
});

describe('updateAlbum', () => {
  let mockDb: ReturnType<typeof createMockDb>;
  let mockEnv: ReturnType<typeof createMockEnv>;

  beforeEach(() => {
    mockDb = createMockDb();
    mockEnv = createMockEnv();
    vi.clearAllMocks();
  });

  /** Wire up update().set().where().returning() and capture what was set */
  function mockUpdate() {
    const setSpy = vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ album_slug: 'test-album' }]),
      }),
    });
    mockDb.update = vi.fn().mockReturnValue({ set: setSpy });

    // getAlbum builds the return value: first selects the row, then counts images
    const albumChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([
          {
            album_slug: 'test-album',
            title: 'Test Album',
            description: null,
            permission: 'private',
            color: 'blue',
            is_favourited: true,
            created_at: '2025-01-01T00:00:00.000Z',
            updated_at: '2025-01-01T00:00:00.000Z',
          },
        ]),
      }),
    };
    const countChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue([{ count: 0 }]),
    };
    mockDb.select = vi.fn().mockReturnValueOnce(albumChain).mockReturnValueOnce(countChain);

    return setSpy;
  }

  it('should persist colour and favourite changes', async () => {
    const setSpy = mockUpdate();

    const result = await updateAlbum(
      mockDb,
      'user@example.com',
      'test-album',
      { color: 'blue', is_favourited: true },
      mockEnv
    );

    expect(setSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: 'blue', is_favourited: true })
    );
    expect(result?.color).toBe('blue');
    expect(result?.is_favourited).toBe(true);
  });

  it('should clear the colour when passed null', async () => {
    const setSpy = mockUpdate();

    await updateAlbum(mockDb, 'user@example.com', 'test-album', { color: null }, mockEnv);

    expect(setSpy).toHaveBeenCalledWith(expect.objectContaining({ color: null }));
  });

  it('should leave colour and favourite untouched when not supplied', async () => {
    const setSpy = mockUpdate();

    await updateAlbum(mockDb, 'user@example.com', 'test-album', { title: 'Renamed' }, mockEnv);

    const updates = setSpy.mock.calls[0][0];
    expect(updates).not.toHaveProperty('color');
    expect(updates).not.toHaveProperty('is_favourited');
  });
});

describe('deleteAlbum', () => {
  let mockDb: ReturnType<typeof createMockDb>;
  let mockEnv: ReturnType<typeof createMockEnv>;

  beforeEach(() => {
    mockDb = createMockDb();
    mockEnv = createMockEnv();
    vi.clearAllMocks();
  });

  it('should throw ValidationError when trying to delete default album', async () => {
    // DEFAULT_ALBUM is 'images' not 'default'
    await expect(deleteAlbum(mockDb, 'user@example.com', 'images', mockEnv)).rejects.toThrow(
      ValidationError
    );
    await expect(deleteAlbum(mockDb, 'user@example.com', 'images', mockEnv)).rejects.toThrow(
      'Cannot delete default album'
    );
  });

  it('should allow deleting non-default albums', async () => {
    // Mock the image count check to return 0 images
    const selectChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue([{ count: 0 }]),
    };
    mockDb.select = vi.fn().mockReturnValue(selectChain);

    // Mock the delete chain
    const deleteChain = {
      where: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([{ album_slug: 'test-album' }]),
    };
    mockDb.delete = vi.fn().mockReturnValue(deleteChain);

    await expect(deleteAlbum(mockDb, 'user@example.com', 'test-album', mockEnv)).resolves.toBe(
      true
    );
    expect(mockDb.delete).toHaveBeenCalled();
  });
});
