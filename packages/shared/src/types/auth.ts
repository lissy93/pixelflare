export interface AccessJwtClaims {
  aud: string[];
  email: string;
  sub: string;
  iss: string;
  iat: number;
  exp: number;
  nbf?: number;
  custom?: {
    username?: string;
    name?: string;
  };
  idp?: string;
  identity_nonce?: string;
  type?: string;
}

export interface MeResponse {
  authenticated: boolean;
  owner: string;
  email?: string;
  name?: string;
  provider?: string;
  geo?: string;
  authMode: 'cloudflare-access' | 'authjs' | 'no-auth' | 'mock';
}

export type ApiKeyScope = 'read' | 'write' | 'delete';
