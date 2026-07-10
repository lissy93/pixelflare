/**
 * Tests for CDN image lookup helpers
 */

import { describe, it, expect } from 'vitest';
import type { ImageRecord } from '@/routes/cdn/image-lookup';
import { isPrivateImage, checkImagePrivacy } from '@/routes/cdn/image-lookup';

function makeImage(overrides: Partial<ImageRecord> = {}): ImageRecord {
  return {
    id: 'img123',
    owner: 'user@example.com',
    album_slug: 'test',
    filename: 'photo.jpg',
    is_private: 0,
    visibility: 'public',
    is_encrypted: 0,
    key_version: null,
    deleted_at: null,
    uploaded: 1,
    content_type: 'image/jpeg',
    width: null,
    height: null,
    ...overrides,
  };
}

describe('isPrivateImage', () => {
  it('should treat visibility private as private', () => {
    expect(isPrivateImage(makeImage({ visibility: 'private' }))).toBe(true);
  });

  it('should treat legacy is_private flag as private', () => {
    expect(isPrivateImage(makeImage({ is_private: 1 }))).toBe(true);
  });

  it('should treat public and unlisted as not private', () => {
    expect(isPrivateImage(makeImage())).toBe(false);
    expect(isPrivateImage(makeImage({ visibility: 'unlisted' }))).toBe(false);
  });
});

describe('checkImagePrivacy', () => {
  it('should allow anyone to access public images', () => {
    expect(checkImagePrivacy(makeImage(), null)).toBe(true);
  });

  it('should only allow the owner to access private images', () => {
    const image = makeImage({ visibility: 'private' });
    expect(checkImagePrivacy(image, 'user@example.com')).toBe(true);
    expect(checkImagePrivacy(image, 'other@example.com')).toBe(false);
    expect(checkImagePrivacy(image, null)).toBe(false);
  });
});
