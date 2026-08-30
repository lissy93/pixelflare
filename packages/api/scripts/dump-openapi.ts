/**
 * Prints the OpenAPI spec as JSON, built from route definitions
 */

import { openApiConfig } from '@/lib/api-docs-config';
import { apiRouter } from '@/routes/api';

process.stdout.write(JSON.stringify(apiRouter.getOpenAPIDocument(openApiConfig), null, 2));
