/**
 * Tests for validation schemas
 */

import { describe, it, expect, vi } from 'vitest';
import { EXPIRATION_OPTIONS } from '@pixflare/config';
import { ValidationError } from '@/lib/errors';
import { schemas, validateBody } from '@/schemas/validation';

describe('schemas.createImage', () => {
  it('should validate valid image creation data', () => {
    const validData = {
      filename: 'test.jpg',
      content_type: 'image/jpeg',
      size_bytes: 1024,
      album: 'test-album',
      title: 'Test Image',
      description: 'A test image',
      tags: ['tag1', 'tag2'],
      license: 'cc-by',
      visibility: 'public',
    };

    const result = schemas.createImage.parse(validData);
    expect(result.filename).toBe('test.jpg');
    expect(result.license).toBe('cc-by');
  });

  it('should handle license="none" and convert to undefined', () => {
    const data = {
      filename: 'test.jpg',
      license: 'none',
    };

    const result = schemas.createImage.parse(data);
    expect(result.license).toBeUndefined();
  });

  it('should handle empty license and convert to undefined', () => {
    const data = {
      filename: 'test.jpg',
      license: '',
    };

    const result = schemas.createImage.parse(data);
    expect(result.license).toBeUndefined();
  });

  it('should handle null license and convert to undefined', () => {
    const data = {
      filename: 'test.jpg',
      license: null,
    };

    const result = schemas.createImage.parse(data);
    expect(result.license).toBeUndefined();
  });

  it('should accept valid license values', () => {
    const licenses = [
      'all-rights-reserved',
      'cc0',
      'pd',
      'cc-by',
      'cc-by-sa',
      'cc-by-nc',
      'cc-by-nc-sa',
      'cc-by-nd',
      'cc-by-nc-nd',
      'mit',
      'apache-2.0',
      'gpl-3.0',
    ];

    for (const license of licenses) {
      const result = schemas.createImage.parse({ filename: 'test.jpg', license });
      expect(result.license).toBe(license);
    }
  });

  it('should reject invalid license values', () => {
    const data = {
      filename: 'test.jpg',
      license: 'invalid-license',
    };

    expect(() => schemas.createImage.parse(data)).toThrow();
  });

  it('should reject invalid filename', () => {
    expect(() => schemas.createImage.parse({ filename: '' })).toThrow();
  });

  it('should reject filename that is too long', () => {
    const longFilename = 'a'.repeat(300) + '.jpg';
    expect(() => schemas.createImage.parse({ filename: longFilename })).toThrow();
  });
});

describe('schemas.updateImage', () => {
  it('should validate valid update data', () => {
    const validData = {
      alt: 'Updated alt text',
      tags: ['tag1'],
      license: 'cc-by-nc',
    };

    const result = schemas.updateImage.parse(validData);
    expect(result.alt).toBe('Updated alt text');
    expect(result.license).toBe('cc-by-nc');
  });

  it('should handle license="none" in updates', () => {
    const data = {
      license: 'none',
    };

    const result = schemas.updateImage.parse(data);
    expect(result.license).toBeUndefined();
  });
});

describe('schemas.createAlbum', () => {
  it('should validate valid album data', () => {
    const validData = {
      album: 'test-album',
      title: 'Test Album',
      description: 'A test album',
    };

    const result = schemas.createAlbum.parse(validData);
    expect(result.album).toBe('test-album');
    expect(result.title).toBe('Test Album');
  });

  it('should reject album slug with uppercase letters', () => {
    const data = {
      album: 'Test-Album',
      title: 'Test Album',
    };

    expect(() => schemas.createAlbum.parse(data)).toThrow();
  });

  it('should reject album slug with spaces', () => {
    const data = {
      album: 'test album',
      title: 'Test Album',
    };

    expect(() => schemas.createAlbum.parse(data)).toThrow();
  });

  it('should reject album slug that is too long', () => {
    const data = {
      album: 'a'.repeat(60),
      title: 'Test Album',
    };

    expect(() => schemas.createAlbum.parse(data)).toThrow();
  });

  it('should reject missing title', () => {
    const data = {
      album: 'test-album',
    };

    expect(() => schemas.createAlbum.parse(data)).toThrow();
  });
});

describe('schemas.createTag', () => {
  it('should validate valid tag data', () => {
    const validData = {
      tag: 'test-tag',
      description: 'A test tag',
      color: '#FF0000',
    };

    const result = schemas.createTag.parse(validData);
    expect(result.tag).toBe('test-tag');
  });

  it('should accept tag without description and color', () => {
    const data = {
      tag: 'test-tag',
    };

    const result = schemas.createTag.parse(data);
    expect(result.tag).toBe('test-tag');
  });
});

describe('schemas.createApiKey', () => {
  it('should validate valid API key data', () => {
    const validData = {
      scopes: ['read', 'write'],
    };

    const result = schemas.createApiKey.parse(validData);
    expect(result.scopes).toEqual(['read', 'write']);
  });

  it('should reject empty scopes array', () => {
    const data = {
      scopes: [],
    };

    expect(() => schemas.createApiKey.parse(data)).toThrow();
  });

  it('should reject invalid scope values', () => {
    const data = {
      scopes: ['invalid'],
    };

    expect(() => schemas.createApiKey.parse(data)).toThrow();
  });
});

describe('schemas.generateVariants', () => {
  it('should validate valid variant data', () => {
    const validData = {
      variants: ['w128', 'w256', 'thumb'],
    };

    const result = schemas.generateVariants.parse(validData);
    expect(result.variants).toEqual(['w128', 'w256', 'thumb']);
  });

  it('should reject empty variants array', () => {
    const data = {
      variants: [],
    };

    expect(() => schemas.generateVariants.parse(data)).toThrow();
  });
});

describe('validateBody', () => {
  it('should validate and return parsed body', async () => {
    const mockContext = {
      req: {
        json: vi.fn().mockResolvedValue({ filename: 'test.jpg' }),
      },
    };

    const result = await validateBody(mockContext as any, schemas.createImage);
    expect(result.filename).toBe('test.jpg');
  });

  it('should throw ValidationError for invalid data', async () => {
    const mockContext = {
      req: {
        json: vi.fn().mockResolvedValue({ filename: '' }), // Empty filename is invalid
      },
    };

    await expect(validateBody(mockContext as any, schemas.createImage)).rejects.toThrow(
      ValidationError
    );
  });

  it('should throw ValidationError for invalid JSON', async () => {
    const mockContext = {
      req: {
        json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
      },
    };

    await expect(validateBody(mockContext as any, schemas.createImage)).rejects.toThrow(
      ValidationError
    );
    await expect(validateBody(mockContext as any, schemas.createImage)).rejects.toThrow(
      'Invalid JSON body'
    );
  });
});

describe('expiration', () => {
  const keys = EXPIRATION_OPTIONS.map((opt) => opt.key);
  const cases = [
    ['createImage', schemas.createImage, { filename: 'test.jpg' }],
    ['updateImage', schemas.updateImage, {}],
    ['replaceImage', schemas.replaceImage, {}],
  ] as const;

  describe.each(cases)('schemas.%s', (_name, schema, base) => {
    const parse = (expiration?: unknown) => schema.safeParse({ ...base, expiration });

    it.each(keys)('accepts %s', (key) => {
      expect(parse(key).data?.expiration).toBe(key);
    });

    it('treats never as forever, as older docs used it', () => {
      expect(parse('never').data?.expiration).toBe('forever');
    });

    it('leaves it unset when omitted', () => {
      const result = parse();
      expect(result.success).toBe(true);
      expect(result.data?.expiration).toBeUndefined();
    });

    // these all used to be saved as never expiring
    it.each(['30d', '7d', '1d', '', 'FOREVER', 3600, null])('rejects %j', (value) => {
      expect(parse(value).success).toBe(false);
    });
  });
});
