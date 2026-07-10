/**
 * Tests for security headers middleware
 */

import { Hono } from 'hono';
import { describe, it, expect, beforeEach } from 'vitest';
import { CSP_API, CSP_CDN, HSTS_HEADER, SECURITY_HEADERS_API } from '@pixflare/config';
import { securityHeadersAPI, securityHeadersCDN } from '@/middleware/security';

describe('security middleware', () => {
  let app: Hono;

  beforeEach(() => {
    app = new Hono();
  });

  describe('securityHeadersAPI', () => {
    it('should add all security headers', async () => {
      app.use('*', securityHeadersAPI);
      app.get('/test', (c) => c.json({ test: 'data' }));

      const res = await app.request('http://localhost/test');

      expect(res.status).toBe(200);
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('X-Frame-Options')).toBe('DENY');
      expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      expect(res.headers.get('Permissions-Policy')).toBeDefined();
      expect(res.headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
    });

    it('should add CSP header for API', async () => {
      app.use('*', securityHeadersAPI);
      app.get('/test', (c) => c.json({ test: 'data' }));

      const res = await app.request('http://localhost/test');

      expect(res.headers.get('Content-Security-Policy')).toBe(CSP_API);
    });

    it('should add HSTS header for HTTPS requests', async () => {
      app.use('*', securityHeadersAPI);
      app.get('/test', (c) => c.json({ test: 'data' }));

      const res = await app.request('https://example.com/test');

      expect(res.headers.get('Strict-Transport-Security')).toBe(HSTS_HEADER);
    });

    it('should not add HSTS header for HTTP requests', async () => {
      app.use('*', securityHeadersAPI);
      app.get('/test', (c) => c.json({ test: 'data' }));

      const res = await app.request('http://localhost/test');

      expect(res.headers.get('Strict-Transport-Security')).toBeNull();
    });
  });

  describe('securityHeadersCDN', () => {
    it('should add all security headers', async () => {
      app.use('*', securityHeadersCDN);
      app.get('/test', (c) => c.text('image data'));

      const res = await app.request('http://localhost/test');

      expect(res.status).toBe(200);
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      expect(res.headers.get('Cross-Origin-Resource-Policy')).toBe('cross-origin');
    });

    it('should add CSP header for CDN', async () => {
      app.use('*', securityHeadersCDN);
      app.get('/test', (c) => c.text('image data'));

      const res = await app.request('http://localhost/test');

      expect(res.headers.get('Content-Security-Policy')).toBe(CSP_CDN);
    });

    it('should add cache headers for 200 responses', async () => {
      app.use('*', securityHeadersCDN);
      app.get('/test', (c) => c.text('image data', 200));

      const res = await app.request('http://localhost/test');

      expect(res.headers.get('Cache-Control')).toContain('public');
      expect(res.headers.get('Cache-Control')).toContain('max-age=31536000');
      expect(res.headers.get('Cache-Control')).toContain('immutable');
    });

    it('should add cache headers for 404 responses', async () => {
      app.use('*', securityHeadersCDN);
      app.get('/test', (c) => c.text('Not found', 404));

      const res = await app.request('http://localhost/test');

      expect(res.headers.get('Cache-Control')).toBe('public, max-age=300');
    });

    it('should not override cache headers set by the handler', async () => {
      app.use('*', securityHeadersCDN);
      app.get('/test', (c) => {
        c.header('Cache-Control', 'private, max-age=300');
        return c.text('decrypted image data', 200);
      });

      const res = await app.request('http://localhost/test');

      expect(res.headers.get('Cache-Control')).toBe('private, max-age=300');
    });

    it('should not add cache headers for other status codes', async () => {
      app.use('*', securityHeadersCDN);
      app.get('/test', (c) => c.text('Server error', 500));

      const res = await app.request('http://localhost/test');

      expect(res.headers.get('Cache-Control')).toBeNull();
    });
  });

  describe('security headers values', () => {
    it('should have proper SECURITY_HEADERS configuration', () => {
      expect(SECURITY_HEADERS_API['X-Content-Type-Options']).toBe('nosniff');
      expect(SECURITY_HEADERS_API['X-Frame-Options']).toBe('DENY');
    });

    it('should have restrictive CSP for API', () => {
      expect(CSP_API).toContain("default-src 'none'");
      expect(CSP_API).toContain("frame-ancestors 'none'");
    });

    it('should have less restrictive CSP for CDN', () => {
      expect(CSP_CDN).toContain("default-src 'none'");
      expect(CSP_CDN).toContain("img-src 'self'");
    });

    it('should have proper HSTS configuration', () => {
      expect(HSTS_HEADER).toContain('max-age=31536000');
      expect(HSTS_HEADER).toContain('includeSubDomains');
      expect(HSTS_HEADER).toContain('preload');
    });
  });
});
