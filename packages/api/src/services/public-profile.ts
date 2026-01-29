/**
 * Public Profile Service
 * Handles public (unauthenticated) profile viewing with permission filtering
 */

import type { D1Database } from '@cloudflare/workers-types';
import { PAGINATION } from '@pixflare/config';
import type {
  PublicProfileResource,
  AlbumResource,
  ImageResource,
  PaginatedResponse,
  Image as ImageDbType,
} from '@pixflare/shared/types';
import { NotFoundError } from '@/lib/errors';
import { imageToResource } from '@/services/images/utils';

/**
 * Get public profile with stats
 */
export async function getPublicProfile(
  db: D1Database,
  owner: string
): Promise<PublicProfileResource> {
  // Get user profile
  const userStmt = db.prepare(
    `SELECT owner, name, profile_picture, bio, website, github, profile_visibility
     FROM users
     WHERE owner = ?`
  );

  const user = await userStmt.bind(owner).first<{
    owner: string;
    name: string | null;
    profile_picture: string | null;
    bio: string | null;
    website: string | null;
    github: string | null;
    profile_visibility: 'public' | 'private';
  }>();

  if (!user) {
    throw new NotFoundError('User not found');
  }

  if (user.profile_visibility === 'private') {
    throw new NotFoundError('User not found');
  }

  // Count public albums
  const albumCountStmt = db.prepare(
    `SELECT COUNT(*) as count
     FROM albums
     WHERE owner = ? AND permission = 'public'`
  );
  const albumCount = await albumCountStmt.bind(owner).first<{ count: number }>();

  // Count public images
  // Only explicit public images (inherit images appear in album views only)
  const imageCountStmt = db.prepare(
    `SELECT COUNT(*) as count
     FROM images
     WHERE owner = ?
       AND deleted_at IS NULL
       AND visibility = 'public'`
  );
  const imageCount = await imageCountStmt.bind(owner).first<{ count: number }>();

  return {
    owner: user.owner,
    name: user.name,
    profile_picture: user.profile_picture,
    bio: user.bio,
    website: user.website,
    github: user.github,
    public_albums_count: albumCount?.count || 0,
    public_images_count: imageCount?.count || 0,
  };
}

/**
 * List public albums with pagination
 */
export async function listPublicAlbums(
  db: D1Database,
  owner: string,
  options: { limit?: number; cursor?: string }
): Promise<PaginatedResponse<AlbumResource>> {
  const limit = Math.min(options.limit || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);

  // Verify user exists and profile is public
  const userCheck = await db
    .prepare('SELECT profile_visibility FROM users WHERE owner = ?')
    .bind(owner)
    .first<{ profile_visibility: 'public' | 'private' }>();
  if (!userCheck) {
    throw new NotFoundError('User not found');
  }

  if (userCheck.profile_visibility === 'private') {
    throw new NotFoundError('User not found');
  }

  // Build query with cursor pagination
  let query = `
    SELECT a.album_slug, a.title, a.description, a.permission, a.created_at, a.updated_at,
           COUNT(i.id) as count
    FROM albums a
    LEFT JOIN images i ON a.owner = i.owner AND a.album_slug = i.album_slug
      AND i.deleted_at IS NULL
      AND i.visibility != 'private'
    WHERE a.owner = ? AND a.permission = 'public'
  `;

  const params: string[] = [owner];

  if (options.cursor) {
    query += ` AND a.album_slug > ?`;
    params.push(options.cursor);
  }

  query += `
    GROUP BY a.owner, a.album_slug
    ORDER BY a.album_slug ASC
    LIMIT ?
  `;
  params.push(String(limit + 1));

  const stmt = db.prepare(query);
  const results = await stmt.bind(...params).all<{
    album_slug: string;
    title: string;
    description: string | null;
    permission: string;
    count: number;
    created_at: string;
    updated_at: string;
  }>();

  const rows = results.results || [];
  const hasMore = rows.length > limit;
  const albums = rows.slice(0, limit);

  return {
    data: albums.map((album) => ({
      album: album.album_slug,
      title: album.title,
      description: album.description,
      permission: album.permission as 'public' | 'private',
      count: album.count,
      created_at: album.created_at,
      updated_at: album.updated_at,
    })),
    next_cursor: hasMore ? albums[albums.length - 1].album_slug : null,
  };
}

/**
 * Get public album with paginated images
 */
export async function getPublicAlbum(
  db: D1Database,
  owner: string,
  albumSlug: string,
  options: { limit?: number; cursor?: string },
  cdnHost: string
): Promise<{ album: AlbumResource; images: PaginatedResponse<ImageResource> }> {
  const limit = Math.min(options.limit || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);

  // Verify user profile is public
  const userCheck = await db
    .prepare('SELECT profile_visibility FROM users WHERE owner = ?')
    .bind(owner)
    .first<{ profile_visibility: 'public' | 'private' }>();
  if (!userCheck) {
    throw new NotFoundError('User not found');
  }

  if (userCheck.profile_visibility === 'private') {
    throw new NotFoundError('User not found');
  }

  // Get album and verify it's public
  const albumStmt = db.prepare(
    `SELECT a.album_slug, a.title, a.description, a.permission, a.created_at, a.updated_at,
            COUNT(i.id) as count
     FROM albums a
     LEFT JOIN images i ON a.owner = i.owner AND a.album_slug = i.album_slug
       AND i.deleted_at IS NULL
       AND i.visibility != 'private'
     WHERE a.owner = ? AND a.album_slug = ?
     GROUP BY a.owner, a.album_slug`
  );

  const albumData = await albumStmt.bind(owner, albumSlug).first<{
    album_slug: string;
    title: string;
    description: string | null;
    permission: string;
    count: number;
    created_at: string;
    updated_at: string;
  }>();

  if (!albumData) {
    throw new NotFoundError('Album not found');
  }

  if (albumData.permission !== 'public') {
    throw new NotFoundError('Album not found');
  }

  const album: AlbumResource = {
    album: albumData.album_slug,
    title: albumData.title,
    description: albumData.description,
    permission: albumData.permission as 'public' | 'private',
    count: albumData.count,
    created_at: albumData.created_at,
    updated_at: albumData.updated_at,
  };

  // Get paginated images (public or inherit, but NEVER private)
  // Security: Even if album is public, explicitly private images must be excluded
  let imageQuery = `
    SELECT * FROM images
    WHERE owner = ? AND album_slug = ?
      AND deleted_at IS NULL
      AND visibility != 'private'
  `;

  const imageParams: string[] = [owner, albumSlug];

  if (options.cursor) {
    imageQuery += ` AND id > ?`;
    imageParams.push(options.cursor);
  }

  imageQuery += ` ORDER BY id ASC LIMIT ?`;
  imageParams.push(String(limit + 1));

  const imageStmt = db.prepare(imageQuery);
  const imageResults = await imageStmt.bind(...imageParams).all<{
    id: string;
    owner: string;
    filename: string;
    album_slug: string;
    content_type: string | null;
    size_bytes: number | null;
    width: number | null;
    height: number | null;
    alt: string | null;
    is_private: number;
    nsfw: number;
    license: string;
    visibility: string;
    permission: string;
    expiration_date: string | null;
    uploaded: number;
    variants_ready: string;
    is_encrypted: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    strip_metadata: number;
  }>();

  const imageRows = imageResults.results || [];
  const hasMore = imageRows.length > limit;
  const images = imageRows.slice(0, limit);

  return {
    album,
    images: {
      data: images.map((img) => imageToResource(img as ImageDbType, [], cdnHost, false)),
      next_cursor: hasMore ? images[images.length - 1].id : null,
    },
  };
}

/**
 * List public images (orphans and images in private albums marked as public)
 */
export async function listPublicImages(
  db: D1Database,
  owner: string,
  options: { limit?: number; cursor?: string },
  cdnHost: string
): Promise<PaginatedResponse<ImageResource>> {
  const limit = Math.min(options.limit || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);

  // Verify user exists and profile is public
  const userCheck = await db
    .prepare('SELECT profile_visibility FROM users WHERE owner = ?')
    .bind(owner)
    .first<{ profile_visibility: 'public' | 'private' }>();
  if (!userCheck) {
    throw new NotFoundError('User not found');
  }

  if (userCheck.profile_visibility === 'private') {
    throw new NotFoundError('User not found');
  }

  // Get images: only public visibility (unlisted images don't show in all images view)
  let query = `
    SELECT * FROM images
    WHERE owner = ?
      AND deleted_at IS NULL
      AND visibility = 'public'
  `;

  const params: string[] = [owner];

  if (options.cursor) {
    query += ` AND id > ?`;
    params.push(options.cursor);
  }

  query += ` ORDER BY id ASC LIMIT ?`;
  params.push(String(limit + 1));

  const stmt = db.prepare(query);
  const results = await stmt.bind(...params).all<{
    id: string;
    owner: string;
    filename: string;
    album_slug: string;
    content_type: string | null;
    size_bytes: number | null;
    width: number | null;
    height: number | null;
    alt: string | null;
    is_private: number;
    nsfw: number;
    license: string;
    visibility: string;
    permission: string;
    expiration_date: string | null;
    uploaded: number;
    variants_ready: string;
    is_encrypted: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    strip_metadata: number;
  }>();

  const rows = results.results || [];
  const hasMore = rows.length > limit;
  const images = rows.slice(0, limit);

  return {
    data: images.map((img) => imageToResource(img as ImageDbType, [], cdnHost, false)),
    next_cursor: hasMore ? images[images.length - 1].id : null,
  };
}

/**
 * Get a single public image by owner, album, and filename
 * Returns publicly visible images (explicit public OR inherit from public album)
 */
export async function getPublicImage(
  db: D1Database,
  owner: string,
  albumSlug: string,
  filename: string,
  cdnHost: string
): Promise<{
  image: ImageResource & {
    prev_image: { id: string; filename: string } | null;
    next_image: { id: string; filename: string } | null;
  };
  album: AlbumResource;
}> {
  // Verify user profile is public
  const userCheck = await db
    .prepare('SELECT profile_visibility FROM users WHERE owner = ?')
    .bind(owner)
    .first<{ profile_visibility: 'public' | 'private' }>();
  if (!userCheck) {
    throw new NotFoundError('User not found');
  }

  if (userCheck.profile_visibility === 'private') {
    throw new NotFoundError('User not found');
  }

  const albumQuery = `
    SELECT
      owner,
      album_slug,
      title,
      description,
      permission,
      created_at,
      updated_at
    FROM albums
    WHERE owner = ?
      AND album_slug = ?
  `;

  const albumData = await db.prepare(albumQuery).bind(owner, albumSlug).first<{
    owner: string;
    album_slug: string;
    title: string;
    description: string | null;
    permission: string;
    created_at: string;
    updated_at: string;
  }>();

  if (!albumData) {
    throw new NotFoundError('Album not found');
  }

  const imageQuery = `
    SELECT * FROM images
    WHERE owner = ?
      AND album_slug = ?
      AND filename = ?
      AND deleted_at IS NULL
      AND (
        visibility = 'public'
        OR (visibility = 'unlisted' AND ? = 'public')
      )
  `;

  const imageData = await db
    .prepare(imageQuery)
    .bind(owner, albumSlug, filename, albumData.permission)
    .first<{
      id: string;
      owner: string;
      filename: string;
      album_slug: string;
      content_type: string | null;
      size_bytes: number | null;
      width: number | null;
      height: number | null;
      alt: string | null;
      is_private: number;
      nsfw: number;
      license: string;
      visibility: string;
      permission: string;
      expiration_date: string | null;
      uploaded: number;
      variants_ready: string;
      is_encrypted: number;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
      strip_metadata: number;
    }>();

  if (!imageData) {
    throw new NotFoundError('Image not found');
  }

  const allImagesQuery = `
    SELECT * FROM images
    WHERE owner = ?
      AND album_slug = ?
      AND deleted_at IS NULL
      AND (
        visibility = 'public'
        OR (visibility = 'unlisted' AND ? = 'public')
      )
    ORDER BY id ASC
  `;

  const allImagesResults = await db
    .prepare(allImagesQuery)
    .bind(owner, albumSlug, albumData.permission)
    .all<{
      id: string;
      owner: string;
      filename: string;
      album_slug: string;
      content_type: string | null;
      size_bytes: number | null;
      width: number | null;
      height: number | null;
      alt: string | null;
      is_private: number;
      nsfw: number;
      license: string;
      visibility: string;
      permission: string;
      expiration_date: string | null;
      uploaded: number;
      variants_ready: string;
      is_encrypted: number;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
      strip_metadata: number;
    }>();

  const allImages = allImagesResults.results || [];
  const currentIndex = allImages.findIndex((img) => img.filename === filename);

  const prevImage = currentIndex > 0 ? allImages[currentIndex - 1] : null;
  const nextImage = currentIndex < allImages.length - 1 ? allImages[currentIndex + 1] : null;

  const image = imageToResource(imageData as ImageDbType, [], cdnHost, false);

  const album: AlbumResource = {
    album: albumData.album_slug,
    title: albumData.title,
    description: albumData.description,
    permission: albumData.permission as 'public' | 'private',
    count: allImages.length,
    created_at: albumData.created_at,
    updated_at: albumData.updated_at,
  };

  return {
    image: {
      ...image,
      prev_image: prevImage ? { id: prevImage.id, filename: prevImage.filename } : null,
      next_image: nextImage ? { id: nextImage.id, filename: nextImage.filename } : null,
    },
    album,
  };
}
