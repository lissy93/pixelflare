/**
 * API Documentation Configuration
 *
 * OpenAPI metadata and Scalar configuration for API documentation
 */

import type { OpenAPIHono } from '@hono/zod-openapi';

const isDev = process.env.NODE_ENV === 'development';

/**
 * Security scheme configuration for Bearer authentication
 */
export const securityScheme = {
  type: 'http' as const,
  scheme: 'bearer' as const,
  bearerFormat: 'API Key',
  description: `API key authentication for all endpoints. Required when API key access is enabled.

**How to authenticate:**<br>
Generate your API key with appropriate scopes and expiry, in the Pixelflare app, under [Settings → API Keys](https://pixelflare.cc/app/settings/api-keys).
Then, add that token below.
Or, if using an API client, add a header: \`Authorization: Bearer YOUR_API_KEY\`

**Security:**
- Keep your API keys secure. They grant access to your account.
- Never share them publicly or commit them to version control.
- Set them with the minimum required scopes for your use case.
- Avoid never-expiring keys where possible, and rotate them regularly.

`,
};

/**
 * Register security scheme with the OpenAPI registry
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerSecurityScheme(router: OpenAPIHono<any>) {
  router.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', securityScheme);
}

/**
 * Register webhook definitions with the OpenAPI registry
 *
 * This adds webhook documentation to the OpenAPI spec, which Scalar will display
 * in the "Webhooks" section of the API documentation.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function registerWebhooks(router: OpenAPIHono<any>) {
  const {
    ImageUploadedPayloadSchema,
    ImageUpdatedPayloadSchema,
    ImageDeletedPayloadSchema,
    ImageRestoredPayloadSchema,
    ImagePermanentlyDeletedPayloadSchema,
    AlbumCreatedPayloadSchema,
    AlbumUpdatedPayloadSchema,
    AlbumDeletedPayloadSchema,
    WebhookHeadersSchema,
  } = await import('@/lib/webhook-schemas');

  // Register webhook: image.uploaded
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'image.uploaded',
    description:
      'Triggered when an image is successfully uploaded and ready for processing. Sent after the upload completes but before variant generation.',
    request: {
      body: {
        content: {
          'application/json': {
            schema: ImageUploadedPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });

  // Register webhook: image.updated
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'image.updated',
    description:
      'Triggered when image metadata is updated (title, description, tags, album, visibility, license, or expiration).',
    request: {
      body: {
        content: {
          'application/json': {
            schema: ImageUpdatedPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });

  // Register webhook: image.deleted
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'image.deleted',
    description:
      'Triggered when an image is soft-deleted. The image can still be restored during the retention period (default 30 days).',
    request: {
      body: {
        content: {
          'application/json': {
            schema: ImageDeletedPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });

  // Register webhook: image.restored
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'image.restored',
    description: 'Triggered when a soft-deleted image is restored from the trash.',
    request: {
      body: {
        content: {
          'application/json': {
            schema: ImageRestoredPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });

  // Register webhook: image.permanently_deleted
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'image.permanently_deleted',
    description:
      'Triggered when an image is permanently deleted after the retention period expires. This action is irreversible.',
    request: {
      body: {
        content: {
          'application/json': {
            schema: ImagePermanentlyDeletedPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });

  // Register webhook: album.created
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'album.created',
    description: 'Triggered when a new album (folder) is created.',
    request: {
      body: {
        content: {
          'application/json': {
            schema: AlbumCreatedPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });

  // Register webhook: album.updated
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'album.updated',
    description: 'Triggered when album metadata is updated (title, description, or permissions).',
    request: {
      body: {
        content: {
          'application/json': {
            schema: AlbumUpdatedPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });

  // Register webhook: album.deleted
  router.openAPIRegistry.registerWebhook({
    method: 'post',
    path: 'album.deleted',
    description:
      'Triggered when an album is deleted. Images in the album are moved to the default album.',
    request: {
      body: {
        content: {
          'application/json': {
            schema: AlbumDeletedPayloadSchema,
          },
        },
      },
      headers: WebhookHeadersSchema,
    },
    responses: {
      200: {
        description: 'Webhook received successfully',
      },
    },
    tags: ['Webhooks'],
  });
}

const readme = `
The Pixelflare API provides full programmatic access to all features,
so you can integrate image hosting, CDN delivery, and management into your own applications and workflows.


<details><summary>Quick Start</summary>

To upload an image via the API:
1. **Authenticate**: All API endpoints require authentication (see below)
2. **Create an Image**: POST to \`/images\` to get a signed upload URL
3. **Upload File**: PUT your image to the signed URL

Then, you'll be able to access your image via the CDN, with either:
- \`/{owner}/{album}/{filename}\`
- \`/{owner}/{album}/{filename}/{variant}\`
- \`/i/{image-id}\`

Try a test request, by running:

\`\`\`bash
curl 'https://pixelflare.cc/api/v1/images?limit=1' --header 'Authorization: Bearer YOUR_SECRET_TOKEN'
\`\`\`

</details>

<details><summary>Authentication</summary>

> [!NOTE]
> Note that authentication options depend on your deployment configuration.

This API uses:
- **Cloudflare Access**: JWT-based authentication (if enabled)
- **API Keys**: Bearer token authentication for programmatic access (if enabled)

You can generate a key in the Pixelflare app at [Settings > API Keys](https://pixelflare.cc/app/settings/api-keys), or use the \`POST /keys\` endpoint.

> [!CAUTION]
> Keep your API keys secure. They grant access to your account

</details>


<details>
<summary>Rate Limiting</summary>

Unless otherwise specified, the following rate limits apply:
- API endpoints: 100 requests/minute per user
- CDN endpoints: 1000 requests/minute per IP (does not apply to cached content)

You will receive HTTP 429 responses, along with a message when exceeding these limits.

> [!NOTE]
> Rate limits are configurable by the server administrator, and may differ from the defaults listed here.

> [!WARNING]
> Repeatedly exceeding rate limits by a significant margin may result in temporary or permanent bans.

</details>

<details><summary>Using the API docs</summary>

1. In the web app, [create an API token](https://pixelflare.cc/app/settings/api-keys) with your desired scopes and expiry.
2. Then, under the "Authentication" section to the right, paste your token into the "Bearer" field
3. Choose your desired programming language, in the Client Library section (this will give you code snippets for making requests)
4. You will then be able to send test requests directly from the documentation interface, or copy the code snippets

Alternatively, you can download the [OpenAPI Schema](https://pixelflare.cc/api/v1/openapi.json)
and import it into an Swagger-compatible API client of your choice (such as Postman, Insomnia, or Hoppscotch).

> [!TIP]
> If you use Scalar, 
> [click here](https://client.scalar.com/?url=https%3A%2F%2Fpixelflare.cc%2Fapi%2Fv1%2Fopenapi.json)
> for a pre-configured instance!

</details>

<details><summary>Links</summary>

- [App](https://pixelflare.cc/app)
- [Documentation](https://pixelflare.cc/docs)
- [Source](https://github.com/lissy93/pixelflare)
- [Bugs](https://github.com/lissy93/pixelflare/issues/new/choose)
</details>

<details><summary>Getting help</summary>

Support is offered to paying customers and GitHub Sponsors, who reach our via [support@as93.net](mailto:support@as93.net).

For all other users, please reference the [docs](https://pixelflare.cc/docs),
[github repo](https://github.com/lissy93/pixelflare) and [community forum](https://github.com/lissy93/pixelflare/discussions).
</details>

<details><summary>Legal</summary>

[Pixelflare](https://pixelflare.cc/) is licensed under [MIT](https://github.com/lissy93/pixelflare/blob/main/LICENSE) © [Alicia Sykes](https://aliciasykes.com/) 2025

For terms, privacy policy, and security information, please see [Legal Documents](https://pixelflare.cc/docs/legal)

> [!IMPORTANT]
> The public instance does not allow for NSFW or adult content

</details>
`;

/**
 * OpenAPI metadata configuration
 */
export const openApiConfig = {
  openapi: '3.1.0' as const,
  info: {
    title: 'Pixelflare API',
    version: '1.0.0',
    summary:
      "Free and open source high performance image CDN and management suite served from Cloudflare's edge network",
    'x-logo': {
      url: 'https://pixelflare.cc/logo.png',
      altText: 'Pixelflare Logo',
      href: 'https://pixelflare.cc',
    },
    'x-repo': 'https://github.com/lissy93/pixelflare',
    'x-summary':
      "Free and open source high performance image CDN and management suite served from Cloudflare's edge network",
    description: readme,
    termsOfService: 'https://pixelflare.cc/terms',
    contact: {
      name: 'Support',
      url: 'https://pixelflare.cc/docs/support',
    },
    license: {
      name: 'MIT',
      url: 'https://github.com/lissy93/pixelflare/blob/main/LICENSE',
    },
  },
  servers: [
    {
      url: 'https://pixelflare.cc/api/v1',
      description: 'Production API',
    },
    {
      url: 'https://api.pixelflare.cc/v1',
      description: 'Production API (alternate)',
    },
    {
      url: 'http://localhost:8787/v1',
      description: 'Local Development',
    },
  ],
  externalDocs: {
    url: 'https://pixelflare.cc/docs',
    description: 'Full Documentation',
  },
  tags: [
    {
      name: 'Images',
      description:
        'The `/images` endpoint covers everything from uploading, retrieving, updating, deleting, and managing image variants.',
    },
    {
      name: 'Albums',
      description:
        'Albums let you organise your images into folders. They relate to physical directories on-disk in the bucket, but can also have custom metadata and settings.',
    },
    {
      name: 'Tags',
      description:
        "Images can have zero or more tags, to make searching and organisation easier. The tags endpoint let you fetch, create, edit and delete tags, but won't affect the images themselves.",
    },
    {
      name: 'Favourites',
      description:
        'Mark and retrieve your favorite images for quick access and (where supported) offline viewing.',
    },
    {
      name: 'Analytics',
      description:
        'Track CDN usage, bandwidth consumption, and image performance metrics with detailed breakdowns.',
    },
    {
      name: 'Audit Logs',
      description:
        'View audit logs of all API actions and mutations. Track who did what, when, and from where.',
    },
    {
      name: 'API Keys',
      description:
        'Manage API keys for programmatic access. Supports scoped permissions and expiration.',
      externalDocs: {
        url: 'https://pixelflare.cc/docs/api/authentication',
        description: 'Authentication Guide',
      },
    },
    {
      name: 'Backup',
      description: 'Configure S3 backup for redundancy. Supports automatic sync and encryption.',
    },
    {
      name: 'Settings',
      description:
        'Manage user preferences including theme, language, accessibility options, and default upload settings.',
    },
    {
      name: 'Custom Domains',
      description:
        'Configure custom subdomains for serving images from your own domain (e.g., cdn.yourdomain.com).',
    },
    {
      name: 'Webhooks',
      description:
        'Configure webhooks to receive real-time HTTP notifications when events occur (e.g., image uploaded, album created). Includes HMAC-SHA256 signatures for security.',
      externalDocs: {
        url: 'https://pixelflare.cc/docs/webhooks',
        description: 'Webhook Guide',
      },
    },
    {
      name: 'Status',
      description: 'Check API health, service status, and system information.',
    },
    {
      name: 'Public Profiles',
      description:
        'Public (unauthenticated) endpoints for viewing user profiles, albums, and images. No authentication required.',
    },
    {
      name: 'Image Serving',
      description:
        "Public CDN routes for accessing and serving images. These endpoints deliver your images globally via Cloudflare's edge network with automatic caching and image transformations.",
      externalDocs: {
        url: 'https://pixelflare.cc/docs/cdn',
        description: 'CDN Usage Guide',
      },
    },
  ],
  'x-tagGroups': [
    {
      name: 'Media Management',
      tags: ['Images', 'Albums', 'Tags', 'Favourites'],
    },
    {
      name: 'Configuration',
      tags: ['Settings', 'API Keys', 'Backup', 'Custom Domains', 'Webhooks'],
    },
    {
      name: 'Stats & Logs',
      tags: ['Analytics', 'Audit Logs'],
    },
    {
      name: 'Public',
      tags: ['Public Profiles'],
    },
    {
      name: 'CDN',
      tags: ['Image Serving'],
    },
    {
      name: 'Misc',
      tags: ['Status'],
    },
  ],
  // security: [{ Bearer: [] }], // If set, then auth explicitly required for all endpoints.
};

/**
 * Scalar API documentation configuration
 */
export const scalarConfig = {
  // Theme and layout
  theme: isDev ? 'elysiajs' : 'kepler',
  layout: 'modern',
  darkMode: true,
  defaultOpenAllTags: false,
  showSidebar: true,
  telemetry: false,
  baseServerURL: 'https://api.pixelflare.cc',
  metaData: {
    title: 'Pixelflare API Documentation',
    description: 'Self-hosted image CDN API with AI-powered organization',
    ogDescription: "Powerful image hosting and CDN API built on Cloudflare's edge network",
    ogTitle: 'Pixelflare CDN API',
    ogImage: 'https://pixelflare.cc/og-image.png',
    twitterCard: 'summary_large_image',
  },
  favicon: 'https://pixelflare.cc/favicon.ico',
  searchHotKey: 'k',
  defaultHttpClient: {
    targetKey: 'shell',
    clientKey: 'curl',
  },
  documentDownloadType: 'both',
  showOperationId: true,
  authentication: {
    preferredSecurityScheme: 'Bearer',
  },
  persistAuth: isDev ? true : false,
  orderRequiredPropertiesFirst: true,
  expandAllResponses: false,
  customCss: '',
  spec: {
    url: isDev ? '/v1/openapi.json' : '/api/v1/openapi.json',
  },
};
