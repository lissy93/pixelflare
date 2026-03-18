export interface EncryptionStatusResponse {
  enabled: boolean;
  tmk_version: number | null;
  encrypted_count: number;
}

export interface EnableEncryptionResponse {
  enabled: boolean;
  tmk_version: number;
}

export interface RotateKeyResponse {
  tmk_version: number;
  rotated_at: string;
}

export interface KeyBundle {
  v: number;
  owner: string;
  kver: number;
  kdf: {
    name: string;
    iterations: number;
    hash: string;
    salt: string;
  };
  alg: string;
  iv: string;
  wrapped_tmk: string;
}

export interface ExportKeyBundleRequest {
  kver?: number;
  passphrase: string;
}

export interface GenerateImageTokenRequest {
  variant?: string;
  expires_in?: number;
}

export interface ImageAccessTokenResponse {
  token: string;
  url: string;
  expires_at: string;
  variant: string;
}
