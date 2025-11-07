/**
 * Image license configuration and options
 */

export type LicenseKey =
  | 'none'
  | 'all-rights-reserved'
  | 'cc0'
  | 'pd'
  | 'cc-by'
  | 'cc-by-sa'
  | 'cc-by-nc'
  | 'cc-by-nc-sa'
  | 'cc-by-nd'
  | 'cc-by-nc-nd'
  | 'mit'
  | 'apache-2.0'
  | 'gpl-3.0';

export interface License {
  key: LicenseKey;
  name: string;
  description: string;
}

/** Available image licenses */
export const LICENSES: readonly License[] = [
  {
    key: 'none',
    name: 'None',
    description: 'No license specified; defaults to full copyright protection.',
  },
  {
    key: 'all-rights-reserved',
    name: 'All Rights Reserved',
    description: 'Creator retains all rights; no reuse without explicit permission.',
  },
  {
    key: 'cc0',
    name: 'CC0 (Public Domain)',
    description: 'Waives all rights; free use, modification, distribution, no attribution required.',
  },
  {
    key: 'pd',
    name: 'Public Domain',
    description: 'No copyright; unrestricted use by anyone.',
  },
  {
    key: 'cc-by',
    name: 'CC BY',
    description: 'Reuse, remix, commercial OK; requires attribution.',
  },
  {
    key: 'cc-by-sa',
    name: 'CC BY-SA',
    description: 'Like CC BY; derivatives must use same license.',
  },
  {
    key: 'cc-by-nc',
    name: 'CC BY-NC',
    description: 'Like CC BY; non-commercial use only.',
  },
  {
    key: 'cc-by-nc-sa',
    name: 'CC BY-NC-SA',
    description: 'Like CC BY-NC; derivatives must use same license.',
  },
  {
    key: 'cc-by-nd',
    name: 'CC BY-ND',
    description: 'Like CC BY; no derivatives allowed.',
  },
  {
    key: 'cc-by-nc-nd',
    name: 'CC BY-NC-ND',
    description: 'Like CC BY-ND; non-commercial use only.',
  },
  {
    key: 'mit',
    name: 'MIT',
    description: 'Permissive; reuse with copyright notice (applicable for developer assets).',
  },
  {
    key: 'apache-2.0',
    name: 'Apache 2.0',
    description: 'Permissive; reuse with notice and patent grant (for code-related images).',
  },
  {
    key: 'gpl-3.0',
    name: 'GPL 3.0',
    description: 'Copyleft; derivatives must be GPL (for open-source contexts).',
  },
] as const;

/** Default license key */
export const DEFAULT_LICENSE: LicenseKey = 'none';
