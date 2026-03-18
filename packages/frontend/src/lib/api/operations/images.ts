/**
 * Images API
 *
 * CRUD operations and management for images
 */

import type {
  ImageResource,
  PaginatedResponse,
  CreateImageRequest,
  UpdateImageRequest,
  ReplaceImageRequest,
  GenerateVariantsRequest,
  AIAnalysisResource,
} from '$shared/types';
import { apiRequest } from '../request';

export async function listImages(
  params?: {
    limit?: number;
    cursor?: string;
    offset?: number;
    album?: string;
    tag?: string | string[];
    include_deleted?: boolean;
    is_favourited?: boolean;
    search?: string;
    sort?: 'relevance' | 'recent' | 'bytes' | 'requests';
    dateFrom?: string;
    dateTo?: string;
    include_metadata?: boolean;
  },
  fetch?: typeof globalThis.fetch,
  sessionCookie?: string
): Promise<PaginatedResponse<ImageResource>> {
  const queryParams = new URLSearchParams();
  if (params?.limit) queryParams.set('limit', params.limit.toString());
  if (params?.cursor) queryParams.set('cursor', params.cursor);
  if (params?.album) queryParams.set('album', params.album);

  // Handle multiple tags
  if (params?.tag) {
    if (Array.isArray(params.tag)) {
      params.tag.forEach((t) => queryParams.append('tag', t));
    } else {
      queryParams.set('tag', params.tag);
    }
  }

  if (params?.offset !== undefined) queryParams.set('offset', params.offset.toString());
  if (params?.include_deleted) queryParams.set('include_deleted', 'true');
  if (params?.is_favourited) queryParams.set('is_favourited', 'true');
  if (params?.search) queryParams.set('search', params.search);
  if (params?.sort) queryParams.set('sort', params.sort);
  if (params?.dateFrom) queryParams.set('from', params.dateFrom);
  if (params?.dateTo) queryParams.set('to', params.dateTo);
  if (params?.include_metadata === false) queryParams.set('include_metadata', 'false');

  const query = queryParams.toString();
  return apiRequest(`/v1/images${query ? `?${query}` : ''}`, {
    errorContext: 'List images',
    fetch,
    sessionCookie,
  });
}

export async function createImage(
  data: CreateImageRequest,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest('/v1/images', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create image',
    fetch,
  });
}

export async function getImage(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}`, {
    errorContext: 'Get image',
    fetch,
  });
}

export async function getImagesBatch(
  imageIds: string[],
  fetch?: typeof globalThis.fetch
): Promise<ImageResource[]> {
  // Use comma-separated IDs in URL path
  const ids = imageIds.join(',');
  return apiRequest(`/v1/images/${ids}`, {
    method: 'GET',
    errorContext: 'Get images batch',
    fetch,
  });
}

export async function updateImage(
  id: string,
  data: UpdateImageRequest,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update image',
    fetch,
  });
}

export async function replaceImage(
  id: string,
  data: ReplaceImageRequest,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}/replace`, {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Replace image',
    fetch,
  });
}

export async function deleteImage(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}`, {
    method: 'DELETE',
    errorContext: 'Delete image',
    fetch,
  });
}

export async function restoreImage(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}/restore`, {
    method: 'POST',
    errorContext: 'Restore image',
    fetch,
  });
}

export async function permanentlyDeleteImage(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<{ success: boolean; message: string }> {
  return apiRequest(`/v1/images/${id}/permanent`, {
    method: 'DELETE',
    errorContext: 'Permanently delete image',
    fetch,
  });
}

export async function generateVariants(
  id: string,
  data: GenerateVariantsRequest,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}/variants`, {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Generate variants',
    fetch,
  });
}

/**
 * Upload image file to signed URL
 */
export async function uploadImageFile(
  uploadUrl: string,
  file: File,
  onProgress?: (progress: number) => void,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    // Wire abort signal to XHR
    if (signal) {
      if (signal.aborted) {
        reject(new Error('Upload was aborted'));
        return;
      }

      const abortHandler = () => {
        xhr.abort();
      };
      signal.addEventListener('abort', abortHandler);

      // Cleanup listener when request completes
      xhr.addEventListener('loadend', () => {
        signal.removeEventListener('abort', abortHandler);
      });
    }

    // Track upload progress
    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = e.loaded / e.total;
          onProgress(progress);
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Upload failed due to network error'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload was aborted'));
    });

    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.send(file);
  });
}

/**
 * Mark image upload as complete (optional - for verification)
 */
export async function completeImageUpload(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}/complete`, {
    method: 'POST',
    errorContext: 'Complete image upload',
    fetch,
  });
}

/**
 * Get existing variants for an image
 */
export async function getImageVariants(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<{
  preset: string[];
  custom: Array<{
    key: string;
    params: Record<string, string | number>;
    size: number;
    uploaded: string;
  }>;
}> {
  return apiRequest(`/v1/images/${id}/variants`, {
    method: 'GET',
    errorContext: 'Get image variants',
    fetch,
  });
}

/**
 * Delete a specific variant
 */
export async function deleteVariant(
  imageId: string,
  variantKey: string,
  fetch?: typeof globalThis.fetch
): Promise<{ success: boolean; customVariantCount?: number }> {
  return apiRequest(`/v1/images/${imageId}/variants/${variantKey}`, {
    method: 'DELETE',
    errorContext: 'Delete variant',
    fetch,
  });
}

/**
 * Invalidate cache for a specific variant
 */
export async function invalidateVariantCache(
  imageId: string,
  variantKey: string,
  fetch?: typeof globalThis.fetch
): Promise<{ success: boolean }> {
  return apiRequest(`/v1/images/${imageId}/variants/${variantKey}/invalidate-cache`, {
    method: 'POST',
    errorContext: 'Invalidate variant cache',
    fetch,
  });
}

/**
 * Regenerate a specific variant
 */
export async function regenerateVariant(
  imageId: string,
  variantKey: string,
  fetch?: typeof globalThis.fetch
): Promise<{ success: boolean; status: 'queued' | 'manual' }> {
  return apiRequest(`/v1/images/${imageId}/variants/${variantKey}/regenerate`, {
    method: 'POST',
    errorContext: 'Regenerate variant',
    fetch,
  });
}

/**
 * Get AI analysis for an image
 */
export async function getImageAI(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<AIAnalysisResource> {
  return apiRequest(`/v1/images/${id}/ai`, {
    method: 'GET',
    errorContext: 'Get image AI analysis',
    fetch,
  });
}

/**
 * Manually trigger AI analysis for an image
 */
export async function analyzeImageAI(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<AIAnalysisResource> {
  return apiRequest(`/v1/images/${id}/ai/analyze`, {
    method: 'POST',
    errorContext: 'Analyze image with AI',
    fetch,
  });
}
