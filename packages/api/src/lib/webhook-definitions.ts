/**
 * Webhook Event Definitions for OpenAPI
 *
 * These webhook events are included in the OpenAPI spec and displayed in the API documentation.
 * Each webhook describes a real-time HTTP notification sent when specific events occur.
 */

/**
 * All webhook events follow this structure:
 * - Event type (e.g., "image.uploaded")
 * - ISO 8601 timestamp
 * - Event-specific data payload
 * - HMAC-SHA256 signature for verification
 */
export const webhooks = {
  'image.uploaded': {
    post: {
      description: 'Sent when an image upload completes and processing begins.',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['image.uploaded'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    image_id: { type: 'string', description: 'Image identifier' },
                  },
                  required: ['image_id'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
  'image.updated': {
    post: {
      description: 'Sent when image metadata changes (tags, album, visibility, etc).',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['image.updated'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    image_id: { type: 'string', description: 'Image identifier' },
                  },
                  required: ['image_id'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
  'image.deleted': {
    post: {
      description: 'Sent when an image is soft-deleted (can be restored within retention period).',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['image.deleted'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    image_id: { type: 'string', description: 'Image identifier' },
                  },
                  required: ['image_id'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
  'image.restored': {
    post: {
      description: 'Sent when a soft-deleted image is restored from trash.',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['image.restored'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    image_id: { type: 'string', description: 'Image identifier' },
                  },
                  required: ['image_id'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
  'image.permanently_deleted': {
    post: {
      description:
        'Sent when an image is permanently deleted after retention period (irreversible).',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['image.permanently_deleted'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    image_id: {
                      type: 'string',
                      description: 'Image identifier',
                    },
                  },
                  required: ['image_id'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
  'album.created': {
    post: {
      description: 'Sent when a new album is created.',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['album.created'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    album: { type: 'string', description: 'Album slug' },
                  },
                  required: ['album'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
  'album.updated': {
    post: {
      description: 'Sent when album metadata changes (title, description, permissions).',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['album.updated'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    album: { type: 'string', description: 'Album slug' },
                  },
                  required: ['album'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
  'album.deleted': {
    post: {
      description: 'Sent when an album is deleted (images move to default album).',
      tags: ['Events'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                event: { type: 'string', enum: ['album.deleted'] },
                timestamp: { type: 'string', format: 'date-time' },
                data: {
                  type: 'object',
                  properties: {
                    album: { type: 'string', description: 'Album slug' },
                  },
                  required: ['album'],
                },
              },
              required: ['event', 'timestamp', 'data'],
            },
          },
        },
      },
      responses: {
        '200': { description: 'Webhook received' },
      },
    },
  },
};
