/**
 * API Client - Centralized HTTP client for backend communication
 *
 * Uses robust error handling and fetch utilities for all API requests.
 */

import type {
  ImageResource,
  AlbumResource,
  TagResource,
  ApiKeyResource,
  PaginatedResponse,
  CreateImageRequest,
  UpdateImageRequest,
  CreateAlbumRequest,
  UpdateAlbumRequest,
  CreateTagRequest,
  UpdateTagRequest,
  CreateApiKeyRequest,
  GenerateVariantsRequest,
  HealthResponse
} from '$shared/types';
import { safeFetch } from '$lib/utils/fetch';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

/**
 * Internal helper for API requests
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & { errorContext?: string; timeout?: number } = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const { errorContext, timeout = 12000, ...fetchOptions } = options;

  const headers = new Headers(fetchOptions.headers);
  headers.set('Accept', 'application/json');
  if (fetchOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await safeFetch<T>(url, {
    ...fetchOptions,
    headers,
    credentials: 'include', // Include cookies for auth
    timeout, // 8 second timeout by default
    errorContext: errorContext || `${fetchOptions.method || 'GET'} ${endpoint}`
  });

  return response.data;
}

// ============================================================================
// Health
// ============================================================================

export async function checkHealth(): Promise<HealthResponse> {
  return apiRequest('/v1/health', { errorContext: 'Health check' });
}

// ============================================================================
// Images
// ============================================================================

export async function listImages(params?: {
  limit?: number;
  cursor?: string;
  album?: string;
  tag?: string;
  include_deleted?: boolean;
}): Promise<PaginatedResponse<ImageResource>> {
  const queryParams = new URLSearchParams();
  if (params?.limit) queryParams.set('limit', params.limit.toString());
  if (params?.cursor) queryParams.set('cursor', params.cursor);
  if (params?.album) queryParams.set('album', params.album);
  if (params?.tag) queryParams.set('tag', params.tag);
  if (params?.include_deleted) queryParams.set('include_deleted', 'true');

  const query = queryParams.toString();
  return apiRequest(`/v1/images${query ? `?${query}` : ''}`, {
    errorContext: 'List images'
  });
}

export async function createImage(data: CreateImageRequest): Promise<ImageResource> {
  return apiRequest('/v1/images', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create image'
  });
}

export async function getImage(id: string): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}`, {
    errorContext: 'Get image'
  });
}

export async function updateImage(
  id: string,
  data: UpdateImageRequest
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update image'
  });
}

export async function deleteImage(id: string): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}`, {
    method: 'DELETE',
    errorContext: 'Delete image'
  });
}

export async function restoreImage(id: string): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}/restore`, {
    method: 'POST',
    errorContext: 'Restore image'
  });
}

export async function generateVariants(
  id: string,
  data: GenerateVariantsRequest
): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}/variants`, {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Generate variants'
  });
}

export async function uploadImageFile(
  uploadUrl: string,
  file: File,
  onProgress?: (progress: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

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
export async function completeImageUpload(id: string): Promise<ImageResource> {
  return apiRequest(`/v1/images/${id}/complete`, {
    method: 'POST',
    errorContext: 'Complete image upload'
  });
}

// ============================================================================
// Favourites
// ============================================================================

export async function addFavourite(imageId: string): Promise<void> {
  return apiRequest(`/v1/images/${imageId}/favourite`, {
    method: 'POST',
    errorContext: 'Add to favourites'
  });
}

export async function removeFavourite(imageId: string): Promise<void> {
  return apiRequest(`/v1/images/${imageId}/favourite`, {
    method: 'DELETE',
    errorContext: 'Remove from favourites'
  });
}

export async function listFavourites(): Promise<{ data: ImageResource[] }> {
  return apiRequest('/v1/favourites', {
    errorContext: 'List favourites'
  });
}

// ============================================================================
// Albums
// ============================================================================

export async function listAlbums(): Promise<{ data: AlbumResource[] }> {
  return apiRequest('/v1/albums', { errorContext: 'List albums' });
}

export async function createAlbum(data: CreateAlbumRequest): Promise<AlbumResource> {
  return apiRequest('/v1/albums', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create album'
  });
}

export async function getAlbum(slug: string): Promise<AlbumResource> {
  return apiRequest(`/v1/albums/${slug}`, {
    errorContext: 'Get album'
  });
}

export async function updateAlbum(
  slug: string,
  data: UpdateAlbumRequest
): Promise<AlbumResource> {
  return apiRequest(`/v1/albums/${slug}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update album'
  });
}

export async function deleteAlbum(slug: string): Promise<void> {
  return apiRequest(`/v1/albums/${slug}`, {
    method: 'DELETE',
    errorContext: 'Delete album'
  });
}

// ============================================================================
// Tags
// ============================================================================

export async function listTags(): Promise<{ data: TagResource[] }> {
  return apiRequest('/v1/tags', { errorContext: 'List tags' });
}

export async function createTag(data: CreateTagRequest): Promise<TagResource> {
  return apiRequest('/v1/tags', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create tag'
  });
}

export async function getTag(tagSlug: string): Promise<TagResource> {
  return apiRequest(`/v1/tags/${tagSlug}`, {
    errorContext: 'Get tag'
  });
}

export async function updateTag(
  tagSlug: string,
  data: UpdateTagRequest
): Promise<TagResource> {
  return apiRequest(`/v1/tags/${tagSlug}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update tag'
  });
}

export async function deleteTag(tagSlug: string): Promise<void> {
  return apiRequest(`/v1/tags/${tagSlug}`, {
    method: 'DELETE',
    errorContext: 'Delete tag'
  });
}

// ============================================================================
// API Keys
// ============================================================================

export async function listApiKeys(): Promise<{ data: ApiKeyResource[] }> {
  return apiRequest('/v1/keys', { errorContext: 'List API keys' });
}

export async function createApiKey(data: CreateApiKeyRequest): Promise<ApiKeyResource> {
  return apiRequest('/v1/keys', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create API key'
  });
}

export async function revokeApiKey(keyId: string): Promise<void> {
  return apiRequest(`/v1/keys/${keyId}`, {
    method: 'DELETE',
    errorContext: 'Revoke API key'
  });
}

// ============================================================================
// Auth
// ============================================================================

export async function checkAuth(): Promise<boolean> {
  try {
    await safeFetch('/app/_auth-check', {
      credentials: 'include',
      errorContext: 'Auth check'
    });
    return true;
  } catch {
    return false;
  }
}
