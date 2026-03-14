/**
 * Image license configuration
 */

import type { LicenseKey } from './upload-constraints';

export interface LicenseMetadata {
  /** SPDX license identifier (e.g. CC-BY-4.0, MIT) */
  spdxIdentifier?: string;
  /** Full legal name of the license */
  fullName?: string;
  /** Usage terms summary for metadata embedding */
  usageTerms?: string;
  /** URL to the license deed or text */
  webStatementUrl?: string;
  /** Whether attribution is required */
  attributionRequired: boolean;
  /** Whether commercial use is permitted */
  commercialUse: boolean;
  /** Whether derivative works are permitted */
  derivativesAllowed: boolean;
  /** Whether derivatives must use the same license */
  shareAlike: boolean;
}

export interface License {
  key: LicenseKey;
  name: string;
  description: string;
  metadata?: LicenseMetadata;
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
    metadata: {
      usageTerms: 'All rights reserved. No reuse without explicit permission.',
      attributionRequired: false,
      commercialUse: false,
      derivativesAllowed: false,
      shareAlike: false,
    },
  },
  {
    key: 'cc0',
    name: 'CC0 (Public Domain)',
    description:
      'Waives all rights; free use, modification, distribution, no attribution required.',
    metadata: {
      fullName: 'CC0 1.0 Universal (Public Domain Dedication)',
      usageTerms: 'This work is dedicated to the public domain under CC0 1.0.',
      spdxIdentifier: 'CC0-1.0',
      webStatementUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      attributionRequired: false,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'pd',
    name: 'Public Domain',
    description: 'No copyright; unrestricted use by anyone.',
    metadata: {
      usageTerms: 'This work is in the public domain. No restrictions on use.',
      attributionRequired: false,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by',
    name: 'CC BY',
    description: 'Reuse, remix, commercial OK; requires attribution.',
    metadata: {
      fullName: 'Creative Commons Attribution 4.0 International',
      usageTerms: 'Licensed under CC BY 4.0. Attribution required.',
      spdxIdentifier: 'CC-BY-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by/4.0/',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by-sa',
    name: 'CC BY-SA',
    description: 'Like CC BY; derivatives must use same license.',
    metadata: {
      fullName: 'Creative Commons Attribution-ShareAlike 4.0 International',
      usageTerms: 'Licensed under CC BY-SA 4.0. Attribution and share-alike required.',
      spdxIdentifier: 'CC-BY-SA-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: true,
    },
  },
  {
    key: 'cc-by-nc',
    name: 'CC BY-NC',
    description: 'Like CC BY; non-commercial use only.',
    metadata: {
      fullName: 'Creative Commons Attribution-NonCommercial 4.0 International',
      usageTerms: 'Licensed under CC BY-NC 4.0. Non-commercial use only, attribution required.',
      spdxIdentifier: 'CC-BY-NC-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
      attributionRequired: true,
      commercialUse: false,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by-nc-sa',
    name: 'CC BY-NC-SA',
    description: 'Like CC BY-NC; derivatives must use same license.',
    metadata: {
      fullName: 'Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International',
      usageTerms:
        'Licensed under CC BY-NC-SA 4.0. Non-commercial, attribution and share-alike required.',
      spdxIdentifier: 'CC-BY-NC-SA-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
      attributionRequired: true,
      commercialUse: false,
      derivativesAllowed: true,
      shareAlike: true,
    },
  },
  {
    key: 'cc-by-nd',
    name: 'CC BY-ND',
    description: 'Like CC BY; no derivatives allowed.',
    metadata: {
      fullName: 'Creative Commons Attribution-NoDerivatives 4.0 International',
      usageTerms: 'Licensed under CC BY-ND 4.0. No derivatives, attribution required.',
      spdxIdentifier: 'CC-BY-ND-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nd/4.0/',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: false,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by-nc-nd',
    name: 'CC BY-NC-ND',
    description: 'Like CC BY-ND; non-commercial use only.',
    metadata: {
      fullName: 'Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International',
      usageTerms:
        'Licensed under CC BY-NC-ND 4.0. Non-commercial, no derivatives, attribution required.',
      spdxIdentifier: 'CC-BY-NC-ND-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
      attributionRequired: true,
      commercialUse: false,
      derivativesAllowed: false,
      shareAlike: false,
    },
  },
  {
    key: 'mit',
    name: 'MIT',
    description: 'Permissive; reuse with copyright notice (applicable for developer assets).',
    metadata: {
      fullName: 'MIT License',
      usageTerms: 'Licensed under the MIT License. Reuse permitted with copyright notice.',
      spdxIdentifier: 'MIT',
      webStatementUrl: 'https://opensource.org/licenses/MIT',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'apache-2.0',
    name: 'Apache 2.0',
    description: 'Permissive; reuse with notice and patent grant (for code-related images).',
    metadata: {
      fullName: 'Apache License 2.0',
      usageTerms: 'Licensed under Apache 2.0. Reuse permitted with notice and patent grant.',
      spdxIdentifier: 'Apache-2.0',
      webStatementUrl: 'https://www.apache.org/licenses/LICENSE-2.0',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'gpl-3.0',
    name: 'GPL 3.0',
    description: 'Copyleft; derivatives must be GPL (for open-source contexts).',
    metadata: {
      fullName: 'GNU General Public License v3.0',
      usageTerms: 'Licensed under GPL 3.0. Copyleft — derivatives must also be GPL.',
      spdxIdentifier: 'GPL-3.0-only',
      webStatementUrl: 'https://www.gnu.org/licenses/gpl-3.0.html',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: true,
    },
  },
] as const;

/** All valid license keys (for validation) */
export const LICENSE_KEYS = LICENSES.map((l) => l.key);

/** Look up a preset license's metadata by key */
export function getPresetLicenseMetadata(key: string): LicenseMetadata | undefined {
  return LICENSES.find((l) => l.key === key)?.metadata;
}

/** Data structure for custom license metadata */
export interface CustomLicenseData {
  name: string;
  spdx_identifier: string | null;
  copyright_notice: string | null;
  author: string | null;
  attribution_required: boolean;
  commercial_use: boolean;
  derivatives_allowed: boolean;
  share_alike: boolean;
}

/** Check if a license key references a custom license */
export function isCustomLicenseKey(key: string): boolean {
  return key.startsWith('custom:');
}

/** Extract the custom license ID from a custom license key */
export function parseCustomLicenseId(key: string): string {
  return key.slice(7); // Remove 'custom:' prefix
}
