/**
 * Authentication Middleware
 * Handles Cloudflare Access JWT, Auth.js, and API key authentication
 *
 * This file maintains backwards compatibility. The implementation has been
 * split into modular files in the auth/ directory.
 */

export type { AuthContext, AccessJwtClaims } from './auth/index';
export {
  authMiddleware,
  hasScopes,
  requireScopes,
  tryAuthenticate,
  verifyAccessJwt,
  verifyApiKey,
  extractOwnerFromClaims,
  generateOwnerIdForAuthJS,
} from './auth/index';
