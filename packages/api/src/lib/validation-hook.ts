/**
 * Shared validation hook for OpenAPIHono routers
 * Use this as the defaultHook for all OpenAPIHono instances
 */

import type { Hook } from '@hono/zod-openapi';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Hook type requires any for generic router compatibility
export const validationHook: Hook<any, any, any, any> = (result, c) => {
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      path: issue.path,
      message: issue.message,
      code: issue.code,
    }));

    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details,
        },
      },
      400
    );
  }
  // Return undefined for successful validation (let request proceed)
  return undefined;
};
