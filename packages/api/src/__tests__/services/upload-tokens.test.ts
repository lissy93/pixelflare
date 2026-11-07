/**
 * Tests for claiming signed upload URLs, which makes each one single-use
 */

import { describe, it, expect, vi } from 'vitest';
import type { Database } from '@/lib/db';
import { claimUploadToken, releaseUploadToken } from '@/services/images';

// a fake database that says how many rows each update changed
const dbChanging = (changes: number) => {
  const run = vi.fn().mockResolvedValue({ meta: { changes } });
  const set = vi.fn(() => ({ where: () => ({ run }) }));
  return { db: { update: () => ({ set }) } as unknown as Database, set, run };
};

describe('claimUploadToken', () => {
  it('claims a fresh URL', async () => {
    const { db, set } = dbChanging(1);
    const image = { id: 'img123', uploaded: 0, upload_token_id: 'tok1' };

    expect(await claimUploadToken(db, image, 'tok1')).toBe('claimed');
    expect(set).toHaveBeenCalledWith({ upload_token_id: 'claimed:tok1' });
  });

  it('loses the race when another request claimed it first', async () => {
    const { db } = dbChanging(0);
    const image = { id: 'img123', uploaded: 0, upload_token_id: 'tok1' };

    expect(await claimUploadToken(db, image, 'tok1')).toBe('taken');
  });

  it('rejects a URL that a replace has superseded', async () => {
    const { db } = dbChanging(0);
    const image = { id: 'img123', uploaded: 0, upload_token_id: 'tok2' };

    expect(await claimUploadToken(db, image, 'tok1')).toBe('taken');
  });

  it('treats a repeat of a finished upload as done, without writing', async () => {
    const { db, run } = dbChanging(1);
    const image = { id: 'img123', uploaded: 1, upload_token_id: 'claimed:tok1' };

    expect(await claimUploadToken(db, image, 'tok1')).toBe('done');
    expect(run).not.toHaveBeenCalled();
  });

  it('rejects a URL that is mid-upload', async () => {
    const { db, run } = dbChanging(1);
    const image = { id: 'img123', uploaded: 0, upload_token_id: 'claimed:tok1' };

    expect(await claimUploadToken(db, image, 'tok1')).toBe('taken');
    expect(run).not.toHaveBeenCalled();
  });

  it("claims a replace's URL even after an auto-heal marks it uploaded", async () => {
    const { db } = dbChanging(1);
    const image = { id: 'img123', uploaded: 1, upload_token_id: 'tok2' };

    expect(await claimUploadToken(db, image, 'tok2')).toBe('claimed');
  });
});

describe('releaseUploadToken', () => {
  it('puts the unclaimed id back so the URL can be retried', async () => {
    const { db, set, run } = dbChanging(1);

    await releaseUploadToken(db, 'img123', 'tok1');

    expect(set).toHaveBeenCalledWith({ upload_token_id: 'tok1' });
    expect(run).toHaveBeenCalled();
  });
});
