/**
 * Test utilities and helpers
 */

import { vi, type Mock } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import type { Database } from '@/lib/db';

/**
 * Create a mock database with common methods
 * All methods return `this` to support chaining, except terminal operations
 */
export function createMockDb() {
  const mockDb: any = {
    select: vi.fn(),
    from: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
    orderBy: vi.fn(),
    groupBy: vi.fn(),
    innerJoin: vi.fn(),
    leftJoin: vi.fn(),
    insert: vi.fn(),
    values: vi.fn(),
    onConflictDoNothing: vi.fn(),
    onConflictDoUpdate: vi.fn(),
    update: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
    returning: vi.fn(),
    run: vi.fn(),
  };

  // Make all methods chainable by default
  Object.keys(mockDb).forEach((key) => {
    if (key !== 'returning' && key !== 'run') {
      // eslint-disable-next-line security/detect-object-injection -- Iterating over mock object keys
      mockDb[key].mockReturnValue(mockDb);
    }
  });

  // Terminal operations return promises
  mockDb.returning.mockResolvedValue([]);
  mockDb.run.mockResolvedValue(undefined);

  return mockDb as Database;
}

/**
 * Create a mock environment
 */
export function createMockEnv(): Env {
  return {
    DB: {} as any,
    R2_BUCKET: {} as any,
    KV_CACHE: {} as any,
    VARIANT_QUEUE: {} as any,
    CDN_PUBLIC_HOST: 'https://cdn.example.com',
    API_HOST: 'https://api.example.com',
    APP_HOST: 'https://app.example.com',
    FRONTEND_HOST: 'frontend.pages.dev',
    CF_ACCESS_AUD: 'test-aud',
    CF_ACCESS_CERTS_URL: 'https://test.cloudflareaccess.com/cdn-cgi/access/certs',
    TURNSTILE_SITE_KEY: 'test-site-key',
    TURNSTILE_SECRET_KEY: 'test-turnstile-key',
    API_HASH_SECRET: 'test-hash-secret',
    UPLOAD_TOKEN_SECRET: 'test-upload-secret',
  };
}

/**
 * Create mock image data
 */
export function createMockImage(overrides: Partial<any> = {}) {
  return {
    id: 'img_test123',
    owner: 'user@example.com',
    album_slug: 'test-album',
    filename: 'test.jpg',
    short_id: 'abc123',
    title: 'Test Image',
    description: 'Test description',
    content_type: 'image/jpeg',
    size_bytes: 1024,
    width: 800,
    height: 600,
    uploaded: 1,
    variants_generated: '[]',
    tags: '[]',
    nsfw: 0,
    visibility: 'public',
    license: null,
    deleted_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Create mock album data
 */
export function createMockAlbum(overrides: Partial<any> = {}) {
  return {
    owner: 'user@example.com',
    album_slug: 'test-album',
    title: 'Test Album',
    description: 'Test description',
    image_count: 5,
    total_bytes: 5120,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Create mock tag data
 */
export function createMockTag(overrides: Partial<any> = {}) {
  return {
    owner: 'user@example.com',
    tag_slug: 'test-tag',
    description: 'Test tag',
    color: '#FF0000',
    count: 3,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Create mock API key data
 */
export function createMockApiKey(overrides: Partial<any> = {}) {
  return {
    key_id: 'key_test123',
    owner: 'user@example.com',
    key_hash: 'hash123',
    scopes: '["read","write"]',
    created_at: new Date().toISOString(),
    last_used_at: null,
    revoked_at: null,
    ...overrides,
  };
}

/**
 * Create mock auth context
 */
export function createMockAuth(overrides: Partial<any> = {}) {
  return {
    owner: 'user@example.com',
    email: 'user@example.com',
    isApiKey: false,
    scopes: ['read', 'write', 'delete'],
    ...overrides,
  };
}

/**
 * Create mock logger
 */
type MockLogger = Record<
  'debug' | 'info' | 'warn' | 'error' | 'child' | 'log' | 'formatDevLog',
  Mock
> & {
  context: object;
};

export function createMockLogger(): MockLogger {
  const logger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
    context: {},
    log: vi.fn(),
    formatDevLog: vi.fn(),
  };
  return logger;
}

/**
 * Create mock subscription data
 */
export function createMockSubscription(overrides: Partial<any> = {}) {
  return {
    id: 'sub_test123',
    status: 'active',
    customer: 'cus_test123',
    cancel_at_period_end: false,
    canceled_at: null,
    items: {
      data: [
        {
          current_period_start: 1700000000,
          current_period_end: 1702592000,
          price: {
            id: 'price_starter_monthly',
          },
          plan: {
            interval: 'month',
          },
        },
      ],
    },
    metadata: {},
    ...overrides,
  };
}

/**
 * Create mock invoice data
 */
export function createMockInvoice(overrides: Partial<any> = {}) {
  return {
    id: 'in_test123',
    amount_paid: 500,
    amount_due: 500,
    status: 'paid',
    created: 1700000000,
    invoice_pdf: 'https://pdf.url',
    hosted_invoice_url: 'https://invoice.url',
    ...overrides,
  };
}

/**
 * Create mock payment method data
 */
export function createMockPaymentMethod(overrides: Partial<any> = {}) {
  return {
    type: 'card',
    card: {
      last4: '4242',
      brand: 'visa',
      exp_month: 12,
      exp_year: 2025,
    },
    ...overrides,
  };
}
