export interface RGBColor {
  r: number;
  g: number;
  b: number;
  percentage: number;
}

export interface AIClassificationResult {
  labels: string[];
  labelScores: number[];
  caption: string | null;
  colors: RGBColor[];
  nsfwScore: number | null;
  nsfwFlagged: boolean;
  modelVersion: string;
  processingTimeMs: number;
}

export interface AIAnalysisResource {
  image_id: string;
  labels: string[];
  label_scores: number[];
  caption: string | null;
  colors: RGBColor[];
  nsfw_score: number | null;
  nsfw_flagged: boolean;
  model_version: string;
  processing_time_ms: number;
  created_at: string;
}

export interface HybridSearchResult {
  imageId: string;
  owner: string;
  score: number;
  vectorScore: number;
  ftsScore: number;
}
