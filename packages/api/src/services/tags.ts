/**
 * Pixelflare CDN - Tag Business Logic
 *
 * Functions for tag management.
 */

import { tags, imageTags, images, users } from '@database';
import { eq, and, sql } from 'drizzle-orm';
import type { TagResource, CreateTagRequest, UpdateTagRequest } from '@pixflare/shared/types';
import type { Database } from '@/lib/db';
import { ConflictError } from '@/lib/errors';
import { imageIsVisible } from '@/lib/query-conditions';

/**
 * List all tags for an owner with counts
 */
export async function listTags(db: Database, owner: string): Promise<TagResource[]> {
  // Get image counts per tag
  const counts = await db
    .select({
      tag_slug: imageTags.tag_slug,
      count: sql<number>`count(*)`,
    })
    .from(imageTags)
    .innerJoin(images, and(eq(imageTags.image_id, images.id), eq(imageTags.owner, images.owner)))
    .where(and(eq(imageTags.owner, owner), imageIsVisible))
    .groupBy(imageTags.tag_slug);

  const countMap = new Map(counts.map((c) => [c.tag_slug, c.count]));

  // Get all tags with metadata from tags table
  const allTags = await db.select().from(tags).where(eq(tags.owner, owner));

  // Combine metadata with counts
  return allTags
    .map((tag) => ({
      tag: tag.tag_slug,
      description: tag.description,
      color: tag.color,
      count: countMap.get(tag.tag_slug) || 0,
      created_at: tag.created_at,
      updated_at: tag.updated_at,
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Get a specific tag with count
 */
export async function getTag(
  db: Database,
  owner: string,
  tagSlug: string
): Promise<TagResource | null> {
  const [tag] = await db
    .select()
    .from(tags)
    .where(and(eq(tags.owner, owner), eq(tags.tag_slug, tagSlug)));

  if (!tag) return null;

  // Get count
  const [countResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(imageTags)
    .innerJoin(images, and(eq(imageTags.image_id, images.id), eq(imageTags.owner, images.owner)))
    .where(
      and(
        eq(imageTags.owner, owner),
        eq(imageTags.tag_slug, tagSlug),
        imageIsVisible
      )
    );

  return {
    tag: tag.tag_slug,
    description: tag.description,
    color: tag.color,
    count: countResult?.count || 0,
    created_at: tag.created_at,
    updated_at: tag.updated_at,
  };
}

/**
 * Create a new tag
 */
export async function createTag(
  db: Database,
  owner: string,
  data: CreateTagRequest
): Promise<TagResource> {
  const now = new Date().toISOString();

  // Ensure user exists in database (upsert logic)
  // This handles the case where a user authenticates but hasn't been added to the users table yet
  await db
    .insert(users)
    .values({
      owner,
      created_at: now,
      updated_at: now,
    })
    .onConflictDoNothing();

  // Check if tag already exists
  const existingTag = await getTag(db, owner, data.tag);
  if (existingTag) {
    throw new ConflictError(`Tag '${data.tag}' already exists`);
  }

  await db.insert(tags).values({
    owner,
    tag_slug: data.tag,
    description: data.description || null,
    color: data.color || null,
    created_at: now,
    updated_at: now,
  });

  return {
    tag: data.tag,
    description: data.description || null,
    color: data.color || null,
    count: 0,
    created_at: now,
    updated_at: now,
  };
}

/**
 * Update an existing tag
 */
export async function updateTag(
  db: Database,
  owner: string,
  tagSlug: string,
  data: UpdateTagRequest
): Promise<TagResource | null> {
  const now = new Date().toISOString();

  await db
    .update(tags)
    .set({
      description: data.description !== undefined ? data.description : undefined,
      color: data.color !== undefined ? data.color : undefined,
      updated_at: now,
    })
    .where(and(eq(tags.owner, owner), eq(tags.tag_slug, tagSlug)));

  return getTag(db, owner, tagSlug);
}

/**
 * Delete a tag (removes from tags table and all image associations)
 */
export async function deleteTag(db: Database, owner: string, tagSlug: string): Promise<void> {
  // Delete from tags table
  await db.delete(tags).where(and(eq(tags.owner, owner), eq(tags.tag_slug, tagSlug)));

  // Delete all image associations
  await db
    .delete(imageTags)
    .where(and(eq(imageTags.owner, owner), eq(imageTags.tag_slug, tagSlug)));
}

/**
 * Get images for a specific tag
 */
export async function getImagesByTag(
  db: Database,
  owner: string,
  tagSlug: string
): Promise<string[]> {
  const results = await db
    .select({ image_id: imageTags.image_id })
    .from(imageTags)
    .innerJoin(images, eq(imageTags.image_id, images.id))
    .where(
      and(eq(imageTags.owner, owner), eq(imageTags.tag_slug, tagSlug), imageIsVisible)
    );

  return results.map((r) => r.image_id);
}
