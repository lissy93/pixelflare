/**
 * Extract user-friendly error message from upload errors
 */

interface ApiError {
  status?: number;
  statusText?: string;
  message?: string;
  error?: string;
}

const STATUS_CODE_MESSAGES: Record<number, string> = {
  400: 'Invalid request - please check your file and settings',
  401: 'Authentication required - please sign in again',
  403: 'Access denied - you do not have permission to upload to this album',
  404: 'Album not found - please select a valid album',
  413: 'File is too large - please choose a smaller image',
  415: 'Unsupported file type - please upload a valid image',
  422: 'Invalid image data - the file may be corrupted',
  429: 'Too many requests - please wait a moment and try again',
  500: 'Server error - please try again later',
  502: 'Service temporarily unavailable - please try again',
  503: 'Service temporarily unavailable - please try again',
  504: 'Request timeout - please try again',
};

export function extractUploadError(err: unknown): string {
  // Handle null/undefined
  if (!err) {
    return 'Upload failed';
  }

  // If it's an object with error details
  if (typeof err === 'object' && err !== null) {
    const error = err as ApiError;

    // Check for status code and use predefined message
    if (error.status && STATUS_CODE_MESSAGES[error.status]) {
      return STATUS_CODE_MESSAGES[error.status];
    }

    // Check for specific error message from API
    if (error.message) {
      return error.message;
    }

    if (error.error) {
      return error.error;
    }

    // Fallback to status text if available
    if (error.statusText) {
      return `${error.statusText}${error.status ? ` (${error.status})` : ''}`;
    }
  }

  // If it's a standard Error object
  if (err instanceof Error) {
    return err.message;
  }

  // If it's a string
  if (typeof err === 'string') {
    return err;
  }

  // Final fallback
  return 'Upload failed';
}
