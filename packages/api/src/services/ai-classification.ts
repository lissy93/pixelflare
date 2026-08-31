/**
 * Pixelflare CDN - AI Image Classification Service
 *
 * Functions for AI-powered image analysis:
 * - Image classification (labels)
 * - Caption generation
 * - Dominant color extraction
 * - NSFW detection (optional)
 * - Semantic search via embeddings
 */

import { imageAi } from '@database';
import { eq, and } from 'drizzle-orm';
import {
  AI_MODELS,
  AI_PROCESSING,
  AI_FEATURES,
  AI_ERROR_MESSAGES,
  MS_PER_DAY,
  filterLabelsByScore,
} from '@pixflare/config';
import type { Env, AIClassificationResult, RGBColor } from '@pixflare/shared/types';
import { parseJsonSafe, toBoolean } from '@pixflare/shared/utils';
import { extractDominantColors } from '@/lib/ai-image-processing';
import type { Database } from '@/lib/db';
import { ServiceUnavailableError } from '@/lib/errors';
import { logger } from '@/lib/logger';

/**
 * Check if AI classification is enabled in the environment
 */
export function isAIEnabled(env: Env): boolean {
  return toBoolean(env.ENABLE_AI_CLASSIFICATION);
}

/**
 * Run complete AI analysis on an image
 */
export async function analyzeImage(
  env: Env,
  imageData: ArrayBuffer,
  imageMetadata: {
    imageId: string;
    owner: string;
    width?: number;
    height?: number;
  }
): Promise<AIClassificationResult> {
  if (!env.AI) {
    throw new Error('Workers AI binding not available');
  }

  const startTime = Date.now();

  const [classification, captioning] = await Promise.all([
    runClassification(env.AI, imageData),
    runCaptioning(env.AI, imageData),
  ]);

  // Don't store a partial result, it would stamp analyzed_at and lock the image behind the cooldown
  if (classification.failed || captioning.failed) {
    throw new ServiceUnavailableError(AI_ERROR_MESSAGES.ANALYSIS_INCOMPLETE);
  }

  const labels = classification.labels;
  const labelScores = classification.scores;
  const caption = captioning.caption;
  const colors = AI_FEATURES.COLOR_EXTRACTION
    ? runColorExtraction(imageData, imageMetadata.width, imageMetadata.height)
    : [];

  const processingTimeMs = Date.now() - startTime;

  const result: AIClassificationResult = {
    labels,
    labelScores,
    caption,
    colors,
    nsfwScore: null,
    nsfwFlagged: false,
    modelVersion: `${AI_MODELS.CLASSIFIER}/${AI_MODELS.CAPTIONER}`,
    processingTimeMs,
  };

  return result;
}

/**
 * Run image classification using ResNet-50
 */
async function runClassification(
  ai: Env['AI'],
  imageData: ArrayBuffer
): Promise<{ labels: string[]; scores: number[]; failed: boolean }> {
  if (!ai) {
    throw new Error(AI_ERROR_MESSAGES.AI_BINDING_MISSING);
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- DETR model not in Cloudflare AI type definitions yet
    const result = (await ai.run(AI_MODELS.CLASSIFIER as any, {
      image: Array.from(new Uint8Array(imageData)),
    })) as unknown as Array<{ label: string; score: number }>;

    if (!result || result.length === 0) {
      return { labels: [], scores: [], failed: false };
    }

    // Remove duplicates by keeping highest score for each label
    const labelMap = new Map<string, number>();
    for (const item of result) {
      const existing = labelMap.get(item.label);
      if (!existing || item.score > existing) {
        labelMap.set(item.label, item.score);
      }
    }

    const labels = Array.from(labelMap.keys());
    const scores = Array.from(labelMap.values());

    const filtered = filterLabelsByScore(labels, scores);
    return { labels: filtered.labels, scores: filtered.scores, failed: false };
  } catch (error) {
    logger.warn(AI_ERROR_MESSAGES.CLASSIFICATION_FAILED, {
      model: AI_MODELS.CLASSIFIER,
      error: error instanceof Error ? error.message : String(error),
    });
    return { labels: [], scores: [], failed: true };
  }
}

/**
 * Generate image caption using a vision model
 */
async function runCaptioning(
  ai: Env['AI'],
  imageData: ArrayBuffer
): Promise<{ caption: string | null; failed: boolean }> {
  if (!ai) {
    throw new Error(AI_ERROR_MESSAGES.AI_BINDING_MISSING);
  }

  try {
    const result = await ai.run(AI_MODELS.CAPTIONER, {
      image: Array.from(new Uint8Array(imageData)),
      prompt: AI_PROCESSING.CAPTION_PROMPT,
      max_tokens: AI_PROCESSING.CAPTION_MAX_TOKENS,
    });

    return { caption: result.description?.trim() || null, failed: false };
  } catch (error) {
    logger.warn(AI_ERROR_MESSAGES.CAPTIONING_FAILED, {
      model: AI_MODELS.CAPTIONER,
      error: error instanceof Error ? error.message : String(error),
    });
    return { caption: null, failed: true };
  }
}

/**
 * Extract dominant colors from image data
 */
function runColorExtraction(imageData: ArrayBuffer, width?: number, height?: number): RGBColor[] {
  try {
    if (!width || !height) {
      logger.warn('Image dimensions not provided, skipping color extraction');
      return [];
    }

    const uint8Data = new Uint8Array(imageData);
    return extractDominantColors(uint8Data, width, height);
  } catch (error) {
    logger.error(AI_ERROR_MESSAGES.COLOR_EXTRACTION_FAILED, error);
    return [];
  }
}

/**
 * Generate text embedding for semantic search
 */
export async function generateEmbedding(env: Env, text: string): Promise<number[] | null> {
  if (!env.AI) {
    throw new Error(AI_ERROR_MESSAGES.WORKERS_AI_MISSING);
  }

  try {
    const result = (await env.AI.run(AI_MODELS.EMBEDDER, {
      text: [text],
    })) as { data: number[][] };

    if (!result.data || result.data.length === 0) {
      return null;
    }

    return result.data[0];
  } catch (error) {
    logger.error(AI_ERROR_MESSAGES.EMBEDDING_FAILED, error);
    return null;
  }
}

/**
 * Store AI analysis results in D1 and Vectorize
 */
export async function storeAnalysisResults(
  db: Database,
  env: Env,
  imageId: string,
  owner: string,
  result: AIClassificationResult
): Promise<void> {
  const now = new Date().toISOString();
  const serializedData = {
    labels_json: JSON.stringify(result.labels),
    label_scores_json: JSON.stringify(result.labelScores),
    caption: result.caption,
    colors_json: JSON.stringify(result.colors),
    nsfw_score: result.nsfwScore,
    nsfw_flagged: result.nsfwFlagged ? 1 : 0,
    model_version: result.modelVersion,
    processing_time_ms: result.processingTimeMs,
  };

  await db
    .insert(imageAi)
    .values({
      owner,
      image_id: imageId,
      analyzed_at: now,
      ...serializedData,
    })
    .onConflictDoUpdate({
      target: [imageAi.owner, imageAi.image_id],
      set: {
        analyzed_at: now,
        ...serializedData,
      },
    });

  // Store embeddings in Vectorize (only works in remote/production)
  // Skip in local dev since Vectorize requires remote connection
  if (env.VECTORIZE && result.caption) {
    try {
      const embedding = await generateEmbedding(env, result.caption);
      if (embedding) {
        await env.VECTORIZE.insert([
          {
            id: `${owner}:${imageId}`,
            values: embedding,
            metadata: {
              owner,
              imageId,
              caption: result.caption,
            },
          },
        ]);
      }
    } catch (error) {
      // Vectorize not available in local dev - this is expected
      // In production, this would be a real error
      if (
        error instanceof Error &&
        !error.message.includes(AI_ERROR_MESSAGES.VECTORIZE_LOCAL_DEV)
      ) {
        throw error;
      }
    }
  }
}

/**
 * Get AI analysis results for an image
 */
export async function getImageAnalysis(
  db: Database,
  owner: string,
  imageId: string
): Promise<AIClassificationResult | null> {
  const [result] = await db
    .select()
    .from(imageAi)
    .where(and(eq(imageAi.owner, owner), eq(imageAi.image_id, imageId)))
    .limit(1);

  if (!result) {
    return null;
  }

  return {
    labels: parseJsonSafe(result.labels_json, []),
    labelScores: parseJsonSafe(result.label_scores_json, []),
    caption: result.caption,
    colors: parseJsonSafe(result.colors_json, []),
    nsfwScore: result.nsfw_score,
    nsfwFlagged: result.nsfw_flagged === 1,
    modelVersion: result.model_version || '',
    processingTimeMs: result.processing_time_ms || 0,
  };
}

/**
 * Check if an image has been analyzed
 */
export async function isImageAnalyzed(
  db: Database,
  owner: string,
  imageId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: imageAi.image_id })
    .from(imageAi)
    .where(and(eq(imageAi.owner, owner), eq(imageAi.image_id, imageId)))
    .limit(1);

  return !!result;
}

/**
 * Check if re-analysis is allowed based on cooldown period
 * Returns null if allowed, or the date when re-analysis will be allowed if not
 */
export async function checkReanalysisAllowed(
  db: Database,
  owner: string,
  imageId: string
): Promise<{ allowed: true } | { allowed: false; nextAllowedAt: string; analyzedAt: string }> {
  const [result] = await db
    .select({ analyzed_at: imageAi.analyzed_at })
    .from(imageAi)
    .where(and(eq(imageAi.owner, owner), eq(imageAi.image_id, imageId)))
    .limit(1);

  if (!result) {
    // Never analyzed, so allowed
    return { allowed: true };
  }

  const analyzedDate = new Date(result.analyzed_at);
  const cooldownMs = AI_PROCESSING.REANALYSIS_COOLDOWN_DAYS * MS_PER_DAY;
  const nextAllowedDate = new Date(analyzedDate.getTime() + cooldownMs);
  const now = new Date();

  if (now >= nextAllowedDate) {
    return { allowed: true };
  }

  return {
    allowed: false,
    nextAllowedAt: nextAllowedDate.toISOString(),
    analyzedAt: result.analyzed_at,
  };
}

/**
 * Analyze an image and store results - orchestrates full workflow
 */
export async function analyzeAndStoreImage(
  env: Env,
  db: Database,
  imageId: string,
  owner: string,
  imageData: ArrayBuffer,
  metadata: { width?: number; height?: number }
): Promise<AIClassificationResult> {
  const analysisResult = await analyzeImage(env, imageData, {
    imageId,
    owner,
    ...metadata,
  });

  await storeAnalysisResults(db, env, imageId, owner, analysisResult);

  return analysisResult;
}

/**
 * Format AI classification result as API response
 */
export function formatAIAnalysisResponse(
  imageId: string,
  result: AIClassificationResult,
  createdAt?: string
) {
  return {
    image_id: imageId,
    labels: result.labels,
    label_scores: result.labelScores,
    caption: result.caption,
    colors: result.colors,
    nsfw_score: result.nsfwScore,
    nsfw_flagged: result.nsfwFlagged,
    model_version: result.modelVersion,
    processing_time_ms: result.processingTimeMs,
    created_at: createdAt || new Date().toISOString(),
  };
}
