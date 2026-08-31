/**
 * AI Image Classification Configuration
 *
 * This file centralizes all AI-related configuration for image analysis.
 * All AI models, processing settings, and feature flags are defined here
 * to make the system easily configurable and extensible.
 *
 * ## Supported Features
 * - Object/scene classification (ResNet-50)
 * - Auto-generated captions (LLaVA 1.5)
 * - Semantic search via embeddings (BGE Base)
 * - Dominant color extraction
 * - NSFW detection (not implemented - see guide below)
 *
 * ## How to Configure
 *
 * ### Changing AI Models
 * To switch to a different model, update the model ID in `AI_MODELS`:
 *
 * ```typescript
 * export const AI_MODELS = {
 *   CLASSIFIER: '@cf/microsoft/resnet-50',  // Change this
 *   CAPTIONER: '@cf/llava-hf/llava-1.5-7b-hf',  // Or this
 *   EMBEDDER: '@cf/baai/bge-base-en-v1.5',
 * }
 * ```
 *
 * Available Cloudflare Workers AI models:
 * - Classification: @cf/microsoft/resnet-50
 * - Captioning: @cf/llava-hf/llava-1.5-7b-hf, @cf/moondream/moondream3.1-9B-A2B
 * - Embeddings: @cf/baai/bge-base-en-v1.5, @cf/baai/bge-small-en-v1.5
 *
 * ### Adding External NSFW Detection (e.g., Sightengine)
 *
 * 1. Add API key to environment:
 *    ```toml
 *    # wrangler.toml
 *    [vars]
 *    SIGHTENGINE_API_USER = "your-user"
 *    SIGHTENGINE_API_SECRET = "your-secret"
 *    ```
 *
 * 2. Update `analyzeImage()` in `packages/api/src/services/ai-classification.ts`:
 *    ```typescript
 *    // Add after caption generation
 *    const nsfwResult = env.SIGHTENGINE_API_SECRET
 *      ? await runSightengineNSFW(imageData, env)
 *      : { score: null, flagged: false };
 *    ```
 *
 * 3. Add the integration function:
 *    ```typescript
 *    async function runSightengineNSFW(imageData: ArrayBuffer, env: Env) {
 *      const formData = new FormData();
 *      formData.append('media', new Blob([imageData]));
 *      formData.append('models', 'nudity-2.1');
 *      formData.append('api_user', env.SIGHTENGINE_API_USER);
 *      formData.append('api_secret', env.SIGHTENGINE_API_SECRET);
 *
 *      const response = await fetch('https://api.sightengine.com/1.0/check.json', {
 *        method: 'POST',
 *        body: formData,
 *      });
 *
 *      const result = await response.json();
 *      return {
 *        score: result.nudity.raw,
 *        flagged: result.nudity.raw > 0.5,
 *      };
 *    }
 *    ```
 *
 * ### Tuning Classification
 * - `MIN_SCORE`: Lower = more labels (but less accurate)
 * - `MAX_LABELS`: Maximum labels to store per image
 * - `REANALYSIS_COOLDOWN_DAYS`: Prevent expensive re-analysis
 *
 * ### Data Structure
 * All AI results are stored in the `image_ai` table:
 * - labels_json, label_scores_json (classification)
 * - caption (text description)
 * - colors_json (dominant colors)
 * - nsfw_score, nsfw_flagged (if implemented)
 * - model_version (for tracking which models were used)
 * - analyzed_at (for cooldown checks)
 *
 * The schema is designed to be extensible - add new fields as needed.
 */

// ============================================================================
// AI Models
// ============================================================================

export const AI_MODELS = {
  /** Image classification model - ResNet-50 */
  // Other options: @cf/facebook/detr-resnet-50, @cf/microsoft/resnet-50,  @cf/meta/llama-3.2-11b-vision-instruct
  CLASSIFIER: '@cf/facebook/detr-resnet-50' as const,
  /** Image captioning model - LLaVA 1.5 */
  CAPTIONER: '@cf/llava-hf/llava-1.5-7b-hf' as const,
  /** Text embedding model - BGE Base (768 dimensions) */
  EMBEDDER: '@cf/baai/bge-base-en-v1.5' as const,
} as const;

// ============================================================================
// Supported Image Formats for AI Analysis
// ============================================================================

/**
 * Image formats supported by AI models (DETR ResNet-50, LLaVA 1.5)
 *
 * Neural networks require raster image data. The following formats are NOT supported:
 * - GIF: Animated/multi-frame images cannot be properly analyzed
 * - SVG: Vector graphics (XML) are not raster images
 * - WebP: Not reliably supported by Cloudflare Workers AI models
 * - HEIC/HEIF: Not supported by Cloudflare Workers AI models
 */
export const AI_SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/avif'] as const;

export type AISupportedFormat = (typeof AI_SUPPORTED_FORMATS)[number];

/**
 * Check if an image format is supported for AI analysis
 * @param contentType - MIME type of the image (e.g., 'image/jpeg', 'image/gif')
 * @returns true if format is supported, false otherwise
 */
export function isFormatSupportedForAI(contentType: string | null | undefined): boolean {
  if (!contentType) return false;
  // Strip charset and other parameters (e.g., 'image/jpeg; charset=utf-8' -> 'image/jpeg')
  const baseType = contentType.split(';')[0].trim().toLowerCase();
  return (AI_SUPPORTED_FORMATS as readonly string[]).includes(baseType);
}

/**
 * Get human-readable list of AI-supported formats for error messages
 * @returns Comma-separated list of supported format names (e.g., "JPEG, PNG, WebP, AVIF")
 */
export function getAISupportedFormatsString(): string {
  return AI_SUPPORTED_FORMATS.map((mime) => mime.split('/')[1].toUpperCase()).join(', ');
}

// ============================================================================
// Processing Configuration
// ============================================================================

export const AI_PROCESSING = {
  /** Downscale images to this width before AI processing (cost optimization) */
  DOWNSCALE_WIDTH: 384,
  /** Maximum number of labels to store per image */
  MAX_LABELS: 10,
  /** Minimum confidence score to include a label (0.0-1.0) */
  MIN_SCORE: 0.1,
  /** Maximum tokens for caption generation */
  CAPTION_MAX_TOKENS: 48,
  /** Prompt for caption generation - instructs the AI on how to describe images */
  CAPTION_PROMPT:
    'Describe what you see in this image. Focus only on visible elements. Be concise. Ignore any text unless it is the primary subject.',
  /** Timeout for AI processing in milliseconds */
  TIMEOUT_MS: 30000,
  /** Batch size for queue processing */
  BATCH_SIZE: 5,
  /** Cooldown period before allowing re-analysis (in days) */
  REANALYSIS_COOLDOWN_DAYS: 28,
} as const;

// ============================================================================
// Search Configuration
// ============================================================================

export const AI_SEARCH = {
  /** Weight for vector similarity in hybrid search (0.0-1.0) */
  VECTOR_WEIGHT: 0.6,
  /** Weight for full-text search in hybrid search (0.0-1.0) */
  FTS_WEIGHT: 0.4,
  /** Number of top results to retrieve from each search method */
  TOP_K: 50,
  /** Embedding dimensions (must match EMBEDDER model) */
  EMBEDDING_DIMENSIONS: 768,
} as const;

// ============================================================================
// Color Extraction Configuration
// ============================================================================

export const AI_COLORS = {
  /** Maximum number of dominant colors to extract */
  MAX_COLORS: 5,
  /** Minimum percentage of pixels required for a color to be included (0.0-1.0) */
  COLOR_THRESHOLD: 0.05,
  /** Downscale to this size for color extraction (NxN pixels) */
  SAMPLE_SIZE: 50,
  /** K-means clustering iterations */
  KMEANS_ITERATIONS: 10,
} as const;

// ============================================================================
// Error Messages
// ============================================================================

export const AI_ERROR_MESSAGES = {
  VECTORIZE_LOCAL_DEV: 'run remotely',
  AI_BINDING_MISSING: 'AI binding not available',
  WORKERS_AI_MISSING: 'Workers AI binding not available',
  CLASSIFICATION_FAILED: 'AI classification failed',
  CAPTIONING_FAILED: 'AI caption generation failed',
  ANALYSIS_INCOMPLETE: 'AI analysis is temporarily unavailable, please try again later',
  EMBEDDING_FAILED: 'AI embedding generation failed',
  COLOR_EXTRACTION_FAILED: 'Color extraction failed',
} as const;

// ============================================================================
// Feature Flags
// ============================================================================

export const AI_FEATURES = {
  /** Enable AI classification (labels + captions) */
  CLASSIFICATION: true,
  /** Enable NSFW detection (optional, requires additional model) */
  NSFW_DETECTION: false,
  /** Enable semantic search via embeddings */
  SEMANTIC_SEARCH: true,
  /** Enable dominant color extraction (requires image decoder - currently disabled) */
  COLOR_EXTRACTION: false,
} as const;

// ============================================================================
// Helper Functions
// ============================================================================

// Note: AIClassificationResult, RGBColor, and HybridSearchResult types
// are defined in @pixflare/shared/types to avoid circular dependencies

/**
 * Combine vector and FTS scores into a single hybrid score
 */
export function calculateHybridScore(vectorScore: number, ftsScore: number): number {
  return vectorScore * AI_SEARCH.VECTOR_WEIGHT + ftsScore * AI_SEARCH.FTS_WEIGHT;
}

/**
 * Filter labels by minimum confidence score
 */
export function filterLabelsByScore(
  labels: string[],
  scores: number[]
): { labels: string[]; scores: number[] } {
  const filtered = labels
    .map((label, i) => {
      // eslint-disable-next-line security/detect-object-injection -- Array index access is safe
      const score = scores[i];
      return { label, score };
    })
    .filter((item) => item.score >= AI_PROCESSING.MIN_SCORE)
    .slice(0, AI_PROCESSING.MAX_LABELS);

  return {
    labels: filtered.map((item) => item.label),
    scores: filtered.map((item) => item.score),
  };
}

/**
 * Convert RGB color to hex string
 */
export function rgbToHex(color: { r: number; g: number; b: number }): string {
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}
