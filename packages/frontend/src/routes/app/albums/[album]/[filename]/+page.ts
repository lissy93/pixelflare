import { SSR_ENABLED } from '$lib/config/ssr';

// SSR configuration based on auth mode (auto-detects or uses VITE_DISABLE_SSR override)
export const ssr = SSR_ENABLED;
