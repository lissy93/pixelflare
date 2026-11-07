/**
 * Tests for signed uploads, where the URL's token is the only credential
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { createMockEnv, createMockImage, createMockLogger } from '@/__tests__/utils/test-helpers';
import { ValidationError } from '@/lib/errors';
import type { Logger } from '@/lib/logger';
import { generateSignedUploadUrl } from '@/lib/storage';
import { errorHandler } from '@/middleware/error-handler';
import { apiRouter } from '@/routes/api';

const mockDb = { delete: vi.fn() };
vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => mockDb),
}));

const mockGetImageById = vi.fn();
const mockClaim = vi.fn();
const mockRelease = vi.fn();
vi.mock('@/services/images', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/images')>()),
  getImageById: (...args: unknown[]) => mockGetImageById(...args),
  claimUploadToken: (...args: unknown[]) => mockClaim(...args),
  releaseUploadToken: (...args: unknown[]) => mockRelease(...args),
}));

const mockProcess = vi.fn();
const mockUploadToR2 = vi.fn();
const mockMarkUploaded = vi.fn();
vi.mock('@/services/upload', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/upload')>()),
  processImageData: (...args: unknown[]) => mockProcess(...args),
  uploadToR2: (...args: unknown[]) => mockUploadToR2(...args),
  markImageAsUploaded: (...args: unknown[]) => mockMarkUploaded(...args),
}));

vi.mock('@/lib/storage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/storage')>()),
  deleteAllVariants: () => Promise.resolve(0),
}));

const env = createMockEnv();
const ctx = { waitUntil: vi.fn(), passThroughOnException: vi.fn(), props: {} };

// the real api router, so these also prove the route runs before auth
const app = new OpenAPIHono<{ Bindings: Env; Variables: { logger: Logger } }>();
app.use('*', async (c, next) => {
  c.set('logger', createMockLogger() as any);
  await next();
});
app.route('/v1', apiRouter);
app.onError(errorHandler as any);

const signedUrl = async (imageId: string, expiresIn = 3600) => {
  const { url, tokenId } = await generateSignedUploadUrl(
    imageId,
    env.API_HOST,
    env.UPLOAD_TOKEN_SECRET,
    expiresIn
  );
  // kept encoded, as it would be in the URL
  return { query: new URL(url).search, tokenId };
};
const tokenFor = async (imageId: string, expiresIn?: number) =>
  (await signedUrl(imageId, expiresIn)).query;

// no Authorization header, just like curl -T with the signed URL
const put = (query: string, init?: RequestInit) =>
  app.request(
    `/v1/upload/img123${query}`,
    { method: 'PUT', body: 'image bytes', ...init },
    env,
    ctx
  );

const errorMessage = async (res: Response) =>
  (await res.json<{ error: { message: string } }>()).error.message;

describe('PUT /v1/upload/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetImageById.mockResolvedValue(createMockImage({ id: 'img123', uploaded: 0 }));
    mockClaim.mockResolvedValue('claimed');
    mockRelease.mockResolvedValue(undefined);
    mockProcess.mockImplementation((data: ArrayBuffer) => Promise.resolve({ data }));
  });

  it('uploads with a valid token and no API key', async () => {
    const { query, tokenId } = await signedUrl('img123');
    const res = await put(query);

    expect(res.status).toBe(200);
    expect(mockClaim).toHaveBeenCalledWith(
      mockDb,
      expect.objectContaining({ id: 'img123' }),
      tokenId
    );
    expect(await res.json()).toMatchObject({ success: true, imageId: 'img123' });
    expect(mockUploadToR2).toHaveBeenCalledWith(
      env.R2_BUCKET,
      'user@example.com/test-album/test.jpg',
      expect.anything(),
      expect.objectContaining({ owner: 'user@example.com' }),
      undefined
    );
    expect(mockMarkUploaded).toHaveBeenCalledWith(mockDb, 'img123', env, 'user@example.com');
  });

  it('rejects a request without a token', async () => {
    const res = await put('');

    expect(res.status).toBe(401);
    // the auth middleware would have said "Missing authentication"
    expect(await errorMessage(res)).toBe('Missing upload token');
  });

  it('treats a repeat of a finished upload as a success, without writing', async () => {
    mockClaim.mockResolvedValue('done');

    const res = await put(await tokenFor('img123'));

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, message: 'File already uploaded' });
    expect(mockUploadToR2).not.toHaveBeenCalled();
  });

  it('rejects a URL that was used, raced or replaced', async () => {
    mockClaim.mockResolvedValue('taken');

    const res = await put(await tokenFor('img123'));

    expect(res.status).toBe(409);
    expect(await errorMessage(res)).toBe('This upload URL has already been used or replaced');
    expect(mockUploadToR2).not.toHaveBeenCalled();
  });

  it('hands the URL back when the upload fails, so it can be retried', async () => {
    mockProcess.mockRejectedValue(new Error('bad image'));
    const { query, tokenId } = await signedUrl('img123');

    const res = await put(query);

    expect(res.status).toBe(400);
    expect(mockRelease).toHaveBeenCalledWith(mockDb, 'img123', tokenId);
    expect(mockMarkUploaded).not.toHaveBeenCalled();
  });

  it('keeps the image when the file fails to write', async () => {
    mockUploadToR2.mockRejectedValueOnce(
      new ValidationError('Failed to upload image to storage after multiple attempts')
    );
    const { query, tokenId } = await signedUrl('img123');

    const res = await put(query);

    expect(res.status).toBe(400);
    expect(mockDb.delete).not.toHaveBeenCalled();
    expect(mockRelease).toHaveBeenCalledWith(mockDb, 'img123', tokenId);
    expect(mockMarkUploaded).not.toHaveBeenCalled();
  });

  it('gives the URL back when the upload is cut off', async () => {
    const cutOff = new ReadableStream({
      pull: (controller) => controller.error(new Error('Network connection lost.')),
    });
    const { query, tokenId } = await signedUrl('img123');

    const res = await put(query, { body: cutOff, duplex: 'half' } as RequestInit);

    expect(res.status).toBe(400);
    expect(mockRelease).toHaveBeenCalledWith(mockDb, 'img123', tokenId);
    expect(mockUploadToR2).not.toHaveBeenCalled();
  });

  it('keeps the request alive until the upload finishes', async () => {
    let store!: () => void;
    mockUploadToR2.mockReturnValueOnce(new Promise<void>((resolve) => (store = resolve)));

    const res = put(await tokenFor('img123'));
    await vi.waitFor(() => expect(mockUploadToR2).toHaveBeenCalled());
    const [[handled]] = ctx.waitUntil.mock.calls;
    expect(await Promise.race([handled, Promise.resolve('pending')])).toBe('pending');
    store();
    await handled;

    expect(mockMarkUploaded).toHaveBeenCalled();
    expect((await res).status).toBe(200);
  });

  it('turns away an oversized upload before claiming the URL', async () => {
    const { query } = await signedUrl('img123');
    const res = await put(query, { headers: { 'content-length': '999999999' } });

    expect(res.status).toBe(400);
    expect(await errorMessage(res)).toBe('File too large');
    expect(mockClaim).not.toHaveBeenCalled();
  });

  it('rejects a forged token', async () => {
    const res = await put('?token=eyJpbWFnZUlkIjoiaW1nMTIzIn0=.abcd');

    expect(res.status).toBe(401);
    expect(mockGetImageById).not.toHaveBeenCalled();
  });

  it('rejects an expired token', async () => {
    const res = await put(await tokenFor('img123', -60));

    expect(res.status).toBe(401);
    expect(await errorMessage(res)).toBe('Invalid or expired upload token');
  });

  it('rejects a token for a different image', async () => {
    const res = await put(await tokenFor('img456'));

    expect(res.status).toBe(401);
    expect(mockGetImageById).not.toHaveBeenCalled();
  });
});
