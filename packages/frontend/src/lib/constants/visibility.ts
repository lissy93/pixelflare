/**
 * Image visibility options for UI
 */

export type VisibilityKey = 'public' | 'private' | 'unlisted';

export interface Visibility {
  key: VisibilityKey;
  name: string;
  description: string;
}

/** Available visibility options */
export const VISIBILITY_OPTIONS: readonly Visibility[] = [
  {
    key: 'public',
    name: 'Public',
    description: 'Visible to everyone and listed in galleries.',
  },
  {
    key: 'unlisted',
    name: 'Unlisted',
    description: 'Accessible via link but not listed publicly.',
  },
  {
    key: 'private',
    name: 'Private',
    description: 'Only visible to you.',
  },
] as const;

/** Tooltip for visibility field */
export const LOCKED_VISIBILITY_MESSAGE =
  'Control who can access this image: Public (listed), Unlisted (link-only), or Private (owner only)';
