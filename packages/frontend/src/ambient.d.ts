/// <reference types="vite-plugin-pwa/client" />
/// <reference types="vite-plugin-pwa/info" />

declare module '$env/dynamic/public' {
  export const PUBLIC_LOG_LEVEL: string;
}
declare module '$env/dynamic/private' {
  export const LOG_LEVEL: string;
}

// Vite environment variables
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_DOMAIN?: string;
  readonly VITE_MOCK_AUTH?: string; // Format: "owner" or "owner:email"
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
