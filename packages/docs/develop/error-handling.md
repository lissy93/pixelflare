---
title: Error Handling
description: Error handling patterns and utilities in Pixelflare
---

# Error Handling

Pixelflare uses a centralised error handling system with type-safe error classes and consistent error responses across both the API and frontend.

## API Error Handling

### Error Classes

All API errors extend from the base [`ApiError`](https://github.com/Lissy93/pixelflare/blob/main/packages/api/src/lib/errors.ts) class, which provides:

- **Type safety** - Each error class has a specific HTTP status code and error code
- **Structured logging** - Errors include message, code, status, and optional details
- **Operational flag** - Distinguishes expected errors from unexpected crashes

**Available error classes:**

| Class | Status | Code | Use Case |
|-------|--------|------|----------|
| `ValidationError` | 400 | `VALIDATION_ERROR` | Invalid request data |
| `UnauthorizedError` | 401 | `UNAUTHORIZED` | Missing/invalid authentication |
| `ForbiddenError` | 403 | `FORBIDDEN` | Insufficient permissions |
| `NotFoundError` | 404 | `NOT_FOUND` | Resource doesn't exist |
| `ConflictError` | 409 | `CONFLICT` | Duplicate resource |
| `RateLimitError` | 429 | `RATE_LIMIT_EXCEEDED` | Too many requests |
| `QuotaExceededError` | 402 | `QUOTA_EXCEEDED` | Usage limit reached |
| `ServiceUnavailableError` | 503 | `SERVICE_UNAVAILABLE` | Service temporarily down |
| `InternalError` | 500 | `INTERNAL_ERROR` | Unexpected server error |

### Usage in Routes

```typescript
import { NotFoundError, ValidationError } from '@/lib/errors';

// Throw specific errors
if (!image) {
  throw new NotFoundError('Image not found');
}

// Add context with details
throw new ValidationError('Invalid dimensions', {
  width: requestedWidth,
  maxWidth: MAX_WIDTH,
});
```

### Error Handler Middleware

The [`error-handler.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/api/src/middleware/error-handler.ts) middleware automatically catches all errors and formats responses consistently:

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Image not found",
    "details": { ... }
  }
}
```

**Features:**
- Catches all thrown errors including Zod validation errors
- Logs errors appropriately (warnings for 4xx, errors for 5xx)
- Prevents stack traces leaking to clients
- Consistent JSON response format

### Best Practices

**Do:**
- Throw specific error classes for known failure cases
- Include relevant context in `details` for debugging
- Use `ValidationError` for input validation failures
- Let the error handler format responses

**Don't:**
- Return raw `c.json({ error: ... })` responses
- Expose internal details (database errors, file paths) to clients
- Use generic `Error` for expected failures
- Log sensitive data in error details

---

## Frontend Error Handling

### Error Utilities

The [`errors.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/lib/utils/errors.ts) utility provides type-safe error handling:

```typescript
import { handleError, getUserMessage, toAppError } from '$lib/utils/errors';

// Convert any error to AppError
const appError = toAppError(error);

// Log and handle errors
const appError = handleError(error, {
  operation: 'uploadImage',
  component: 'ImageUploader',
});

// Get user-friendly message (sanitised for production)
const message = getUserMessage(error);
```

### Error Pages

SvelteKit's [`+error.svelte`](https://github.com/Lissy93/pixelflare/blob/main/packages/frontend/src/routes/+error.svelte) pages handle routing errors:

- **404 errors** - Show helpful suggestions and navigation
- **500+ errors** - Display generic message, hide technical details
- **Custom layouts** - Route-specific error pages in nested routes

### Usage in Components

```typescript
import { handleError, getUserMessage } from '$lib/utils/errors';

async function uploadImage() {
  try {
    await api.post('/images', formData);
  } catch (error) {
    // Log error and get sanitised message
    const appError = handleError(error, {
      operation: 'uploadImage',
    });
    errorMessage = getUserMessage(appError);
  }
}
```

### Best Practices

**Do:**
- Always use `handleError()` for logging and context
- Display user-friendly messages via `getUserMessage()`
- Catch errors at component boundaries
- Provide actionable error messages ("Image too large" not "Validation failed")

**Don't:**
- Show raw error messages to users (stack traces, internal errors)
- Ignore errors silently
- Use `console.error` directly (use logger utilities)
- Display sensitive information in production

---

## Error Response Format

All API errors follow this structure:

```typescript
{
  success: false,
  error: {
    code: string,        // Machine-readable error code
    message: string,     // Human-readable description
    details?: object     // Optional context (validation errors, etc.)
  }
}
```
