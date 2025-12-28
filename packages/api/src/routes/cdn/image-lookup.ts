/**
 * CDN Image Lookup
 * Database queries and validation for CDN image serving
 */

import { images } from '@database';
import { eq, and } from 'drizzle-orm';
import type { Database } from '@/lib/db';

export interface ImageRecord {
  id: string;
  owner: string;
  album_slug: string;
  filename: string;
  is_private: number;
  is_encrypted: number;
  key_version: number | null;
  deleted_at: string | null;
  uploaded: number;
  content_type: string | null;
}

export interface ImageLookupResult {
  found: boolean;
  deleted?: boolean;
  image?: ImageRecord;
}

export async function lookupImageByPath(
  db: Database,
  owner: string,
  album: string,
  filename: string
): Promise<ImageLookupResult> {
  const result = await db
    .select()
    .from(images)
    .where(
      and(eq(images.owner, owner), eq(images.album_slug, album), eq(images.filename, filename))
    )
    .limit(1);

  if (result.length === 0) {
    return { found: false };
  }

  if (result[0].deleted_at) {
    return { found: true, deleted: true };
  }

  return { found: true, deleted: false, image: result[0] };
}

export async function lookupImageById(db: Database, id: string): Promise<ImageLookupResult> {
  const result = await db.select().from(images).where(eq(images.id, id)).limit(1);

  if (result.length === 0) {
    return { found: false };
  }

  if (result[0].deleted_at) {
    return { found: true, deleted: true };
  }

  return { found: true, deleted: false, image: result[0] };
}

export function checkImagePrivacy(image: ImageRecord, authenticatedOwner: string | null): boolean {
  if (!image.is_private) {
    return true;
  }
  return authenticatedOwner === image.owner;
}

export function checkImageUploaded(image: ImageRecord): boolean {
  return image.uploaded === 1;
}
