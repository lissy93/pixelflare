/**
 * Environment variable utilities
 */

import type { DeploymentInfo, Env } from '@pixflare/shared/types';

const UNKNOWN = 'unknown';

export function getVersion(env: Env): string {
  return env.VERSION ?? UNKNOWN;
}

export function getEnvironment(env: Env): string {
  return env.ENVIRONMENT ?? 'development';
}

export function isProduction(env: Env): boolean {
  return getEnvironment(env) === 'production';
}

/** Git SHA the running bundle was built from, suffixed `-dirty` if the tree was unclean */
export function getCommit(env: Env): string {
  return env.GIT_COMMIT ?? UNKNOWN;
}

/** SHA-256 of the running bundle, matches checksums.txt on the matching GitHub release */
export function getBundleSha(env: Env): string {
  return env.BUNDLE_SHA256 ?? UNKNOWN;
}

/** Worker version details, filled in by Cloudflare via the version_metadata binding */
export function getDeploymentInfo(env: Env): DeploymentInfo {
  const metadata = env.CF_VERSION_METADATA;
  return {
    id: metadata?.id ?? UNKNOWN,
    tag: metadata?.tag ?? UNKNOWN,
    timestamp: metadata?.timestamp ?? UNKNOWN,
  };
}
