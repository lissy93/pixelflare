/**
 * Environment variable utilities
 */

import type { Env } from '@pixflare/shared/types';

export function getVersion(env: Env): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- VERSION is optional env var
  return (env as any).VERSION ?? '0.1.0';
}

export function getEnvironment(env: Env): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- ENVIRONMENT is optional env var
  return (env as any).ENVIRONMENT ?? 'development';
}

export function isProduction(env: Env): boolean {
  return getEnvironment(env) === 'production';
}
