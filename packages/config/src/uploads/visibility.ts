/**
 * Image visibility configuration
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

/** Default visibility */
export const DEFAULT_VISIBILITY: VisibilityKey = 'public';

/** Currently disabled/locked visibility option */
export const LOCKED_VISIBILITY: VisibilityKey = 'public';

/** Message for locked visibility */
export const LOCKED_VISIBILITY_MESSAGE = 'Visibility is currently set to Public for all uploads on this instance.';
