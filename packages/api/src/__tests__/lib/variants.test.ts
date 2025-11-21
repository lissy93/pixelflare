/**
 * Tests for image variants
 */

import { describe, it, expect } from 'vitest';
import { buildCfImageOptions, shouldGenerateVariant } from '@/lib/variants';

describe('variants', () => {
  describe('buildCfImageOptions', () => {
    it('should return cf options for w128', () => {
      const options = buildCfImageOptions('w128');

      expect(options.image.width).toBe(128);
      expect(options.image.fit).toBe('scale-down');
    });

    it('should return cf options for w256', () => {
      const options = buildCfImageOptions('w256');

      expect(options.image.width).toBe(256);
      expect(options.image.fit).toBe('scale-down');
    });

    it('should return cf options for w512', () => {
      const options = buildCfImageOptions('w512');

      expect(options.image.width).toBe(512);
      expect(options.image.fit).toBe('scale-down');
    });

    it('should return cf options for w1024', () => {
      const options = buildCfImageOptions('w1024');

      expect(options.image.width).toBe(1024);
      expect(options.image.fit).toBe('scale-down');
    });

    it('should return cf options for thumb', () => {
      const options = buildCfImageOptions('thumb');

      expect(options.image.width).toBe(128);
      expect(options.image.height).toBe(128);
      expect(options.image.fit).toBe('cover');
      expect(options.image.gravity).toBe('auto');
    });

    it('should return cf options for og-image', () => {
      const options = buildCfImageOptions('og-image');

      expect(options.image.width).toBe(1200);
      expect(options.image.height).toBe(630);
      expect(options.image.fit).toBe('cover');
      expect(options.image.gravity).toBe('auto');
    });
  });

  describe('shouldGenerateVariant', () => {
    it('should not generate variants for SVG', () => {
      const result = shouldGenerateVariant('image/svg+xml', 'w512');

      expect(result).toBe(false);
    });

    it('should generate variants for JPEG', () => {
      const result = shouldGenerateVariant('image/jpeg', 'w512');

      expect(result).toBe(true);
    });

    it('should generate variants for PNG', () => {
      const result = shouldGenerateVariant('image/png', 'w1024');

      expect(result).toBe(true);
    });

    it('should generate variants for WebP', () => {
      const result = shouldGenerateVariant('image/webp', 'thumb');

      expect(result).toBe(true);
    });
  });
});
