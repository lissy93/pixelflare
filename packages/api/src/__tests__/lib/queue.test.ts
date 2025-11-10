/**
 * Tests for queue helpers
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  enqueueVariantGeneration,
  enqueueVariantGenerationBatch,
} from '@/lib/queue';

describe('queue', () => {
  let mockQueue: any;

  beforeEach(() => {
    mockQueue = {
      send: vi.fn().mockResolvedValue(undefined),
      sendBatch: vi.fn().mockResolvedValue(undefined),
    };
  });

  describe('enqueueVariantGeneration', () => {
    it('should enqueue a single variant generation job', async () => {
      await enqueueVariantGeneration(
        mockQueue,
        'img123',
        'user@example.com',
        'vacation',
        'photo.jpg',
        'w512'
      );

      expect(mockQueue.send).toHaveBeenCalledWith({
        image_id: 'img123',
        owner: 'user@example.com',
        album_slug: 'vacation',
        filename: 'photo.jpg',
        variant: 'w512',
      });
    });

    it('should handle different variants', async () => {
      await enqueueVariantGeneration(
        mockQueue,
        'img456',
        'user@example.com',
        'test',
        'image.png',
        'thumb'
      );

      expect(mockQueue.send).toHaveBeenCalledWith(
        expect.objectContaining({
          variant: 'thumb',
        })
      );
    });
  });

  describe('enqueueVariantGenerationBatch', () => {
    it('should enqueue multiple variant generation jobs', async () => {
      await enqueueVariantGenerationBatch(
        mockQueue,
        'img123',
        'user@example.com',
        'vacation',
        'photo.jpg',
        ['w128', 'w256', 'w512']
      );

      expect(mockQueue.sendBatch).toHaveBeenCalledWith([
        {
          body: {
            image_id: 'img123',
            owner: 'user@example.com',
            album_slug: 'vacation',
            filename: 'photo.jpg',
            variant: 'w128',
          },
        },
        {
          body: {
            image_id: 'img123',
            owner: 'user@example.com',
            album_slug: 'vacation',
            filename: 'photo.jpg',
            variant: 'w256',
          },
        },
        {
          body: {
            image_id: 'img123',
            owner: 'user@example.com',
            album_slug: 'vacation',
            filename: 'photo.jpg',
            variant: 'w512',
          },
        },
      ]);
    });

    it('should handle empty variant array', async () => {
      await enqueueVariantGenerationBatch(
        mockQueue,
        'img123',
        'user@example.com',
        'test',
        'photo.jpg',
        []
      );

      expect(mockQueue.sendBatch).toHaveBeenCalledWith([]);
    });

    it('should handle single variant in batch', async () => {
      await enqueueVariantGenerationBatch(
        mockQueue,
        'img123',
        'user@example.com',
        'test',
        'photo.jpg',
        ['thumb']
      );

      expect(mockQueue.sendBatch).toHaveBeenCalledWith([
        {
          body: expect.objectContaining({
            variant: 'thumb',
          }),
        },
      ]);
    });
  });
});
