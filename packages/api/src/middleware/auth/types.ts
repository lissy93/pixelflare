export interface AuthContext {
  owner: string;
  email?: string;
  isApiKey: boolean;
  scopes?: string[];
}

export interface JwkWithKid extends JsonWebKey {
  kid: string;
}

export type { AccessJwtClaims } from '@pixflare/shared/types';
