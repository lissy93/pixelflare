/**
 * Tests for AI classification service
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AI_MODELS } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { createMockEnv, createMockDb } from '@/__tests__/utils/test-helpers';
import { analyzeImage, analyzeAndStoreImage } from '@/services/ai-classification';

vi.mock('@database', () => ({ imageAi: {} }));

vi.mock('@/lib/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const imageData = new ArrayBuffer(8);
const metadata = { imageId: 'img_test123', owner: 'user@example.com' };

/* Routes the AI mock by model id, so each test only states the part it cares about */
function createEnvWithAi(overrides: { classify?: unknown; caption?: unknown } = {}): Env {
  const run = vi.fn((model: string) => {
    const stub = model === AI_MODELS.CLASSIFIER ? overrides.classify : overrides.caption;
    if (stub instanceof Error) {
      throw stub;
    }
    if (stub !== undefined) {
      return stub;
    }
    return model === AI_MODELS.CLASSIFIER
      ? [{ label: 'cat', score: 0.9 }]
      : { description: 'A cat on a windowsill' };
  });

  return { ...createMockEnv(), AI: { run } } as unknown as Env;
}

describe('ai-classification service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('analyzeImage', () => {
    it('maps labels and the caption through from both models', async () => {
      const result = await analyzeImage(createEnvWithAi(), imageData, metadata);

      expect(result.labels).toEqual(['cat']);
      expect(result.caption).toBe('A cat on a windowsill');
      expect(result.modelVersion).toBe(`${AI_MODELS.CLASSIFIER}/${AI_MODELS.CAPTIONER}`);
    });

    it('trims the caption and treats a blank one as null', async () => {
      const padded = await analyzeImage(
        createEnvWithAi({ caption: { description: '  A dog in a field  ' } }),
        imageData,
        metadata
      );
      const blank = await analyzeImage(
        createEnvWithAi({ caption: { description: '   ' } }),
        imageData,
        metadata
      );

      expect(padded.caption).toBe('A dog in a field');
      expect(blank.caption).toBeNull();
    });

    it('treats an empty classification as success rather than failure', async () => {
      const env = createEnvWithAi({ classify: [] });

      const result = await analyzeImage(env, imageData, metadata);

      expect(result.labels).toEqual([]);
      expect(result.caption).toBe('A cat on a windowsill');
    });

    it('throws 503 when the captioning model fails', async () => {
      const env = createEnvWithAi({ caption: new Error('5028: model was deprecated') });

      await expect(analyzeImage(env, imageData, metadata)).rejects.toMatchObject({
        statusCode: 503,
      });
    });

    it('throws 503 when the classification model fails', async () => {
      const env = createEnvWithAi({ classify: new Error('model unavailable') });

      await expect(analyzeImage(env, imageData, metadata)).rejects.toMatchObject({
        statusCode: 503,
      });
    });
  });

  describe('analyzeAndStoreImage', () => {
    it('persists a successful analysis', async () => {
      const db = createMockDb();

      await analyzeAndStoreImage(
        createEnvWithAi(),
        db,
        metadata.imageId,
        metadata.owner,
        imageData,
        {}
      );

      expect(db.insert).toHaveBeenCalled();
    });

    // Storing a partial result would stamp analyzed_at and lock the image behind the cooldown
    it('persists nothing when a model fails, so the analysis stays retryable', async () => {
      const db = createMockDb();
      const env = createEnvWithAi({ caption: new Error('model unavailable') });

      await expect(
        analyzeAndStoreImage(env, db, metadata.imageId, metadata.owner, imageData, {})
      ).rejects.toMatchObject({ statusCode: 503 });

      expect(db.insert).not.toHaveBeenCalled();
    });
  });
});
