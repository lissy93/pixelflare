/**
 * Key Bundle Export
 * Allow users to export TMK for offline decryption of backups
 */

import type { Env } from '@pixflare/shared/types';
import { createKeyBundle, type KeyBundle } from '../../lib/encryption.js';
import { logCryptoEvent } from './audit.js';
import { getTMKForVersion } from './tmk.js';

/**
 * Export a key bundle for offline decryption
 * The passphrase should be provided by the user and never stored
 */
export async function exportKeyBundle(
  owner: string,
  kver: number,
  passphrase: string,
  env: Env
): Promise<KeyBundle> {
  if (!passphrase || passphrase.length < 8) {
    throw new Error('Passphrase must be at least 8 characters');
  }

  const tmk = await getTMKForVersion(owner, kver, env);

  const bundle = await createKeyBundle(owner, kver, tmk, passphrase);

  await logCryptoEvent(owner, 'bundle_export', null, { kver }, env);

  return bundle;
}
