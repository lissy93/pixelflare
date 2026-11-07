/**
 * MCP (Model Context Protocol) configuration
 * For the endpoint that lets AI assistants manage a user's library with an API key
 */

import { LINKS, SITE } from './about.js';

/** Endpoint path, relative to the /v1 API base */
export const MCP_PATH = '/mcp';

/** Server name reported to MCP clients */
export const MCP_SERVER_NAME = 'pixelflare';

/** How MCP clients show the server, using the logo hosted on pixelflare.cc */
export const MCP_SERVER_INFO = {
  title: SITE.title,
  description: 'Upload, organise and embed your Pixelflare images',
  websiteUrl: LINKS.homepage,
  icons: [
    {
      src: `${LINKS.homepage}/logo.png`,
      mimeType: 'image/png',
      sizes: ['152x152'],
    },
  ],
};

/** Largest JSON-RPC request body we'll read, tool calls are tiny */
export const MCP_MAX_BODY_BYTES = 64 * 1024;

/** Usage hints sent to the client when it connects */
export const MCP_INSTRUCTIONS = [
  "Manage the user's Pixelflare image library: images, albums and tags.",
  'To upload, call create_image with a filename and content_type, then run the returned curl command to send the file.',
  'delete_image is a soft delete that restore_image can undo.',
].join(' ');
