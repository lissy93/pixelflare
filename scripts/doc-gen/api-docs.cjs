#!/usr/bin/env node
/**
 * API Docs Generator
 * > Generates the API endpoint docs from the OpenAPI spec.
 * Inputs: openapi.json
 * Outputs: packages/docs/usage/api.md
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    source: 'http://localhost:8787/v1/openapi.json', // Default to local dev server
    output: path.resolve(PROJECT_ROOT, 'packages/docs/usage/api.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log(`
API Documentation Generator

Usage: node api-docs.cjs [options]

Options:
  -s, --source <url>   URL to OpenAPI JSON spec (default: http://localhost:8787/v1/openapi.json)
  -o, --output <path>  Path to output markdown file (default: packages/docs/usage/api.md)
  -h, --help           Show this help message

Examples:
  node api-docs.cjs
  node api-docs.cjs --source https://pixelflare.cc/api/v1/openapi.json
  node api-docs.cjs -s http://localhost:8787/v1/openapi.json -o ./api-docs.md
`);
      process.exit(0);
    }
    if ((arg === '--source' || arg === '-s') && args[i + 1]) {
      config.source = args[++i];
    }
    if ((arg === '--output' || arg === '-o') && args[i + 1]) {
      config.output = path.resolve(process.cwd(), args[++i]);
    }
  }

  return config;
};

const fetchOpenAPISpec = (url) => {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;

    protocol
      .get(url, (res) => {
        let data = '';

        if (res.statusCode !== 200) {
          reject(new Error(`Failed to fetch OpenAPI spec: ${res.statusCode} ${res.statusMessage}`));
          return;
        }

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const spec = JSON.parse(data);
            resolve(spec);
          } catch (error) {
            reject(new Error(`Failed to parse OpenAPI spec: ${error.message}`));
          }
        });
      })
      .on('error', (error) => {
        reject(new Error(`Failed to fetch OpenAPI spec: ${error.message}`));
      });
  });
};

const STYLES = {
  'method-badge':
    'display: inline-block; padding: 3px 8px; margin-right: 8px; font-size: 0.85em; font-weight: 600; color: #fff; border-radius: 3px; text-transform: uppercase;',
  'required-badge':
    'display: inline-block; padding: 2px 6px; font-size: 0.75em; font-weight: 600; color: #fff; background: #dc2626; border-radius: 3px;',
  'optional-badge':
    'display: inline-block; padding: 2px 6px; font-size: 0.75em; font-weight: 600; color: #64748b; background: #e2e8f0; border-radius: 3px;',
  'method-get': 'background: #10b981;',
  'method-post': 'background: #3b82f6;',
  'method-put': 'background: #f59e0b;',
  'method-patch': 'background: #8b5cf6;',
  'method-delete': 'background: #ef4444;',
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);
const join = (...parts) => parts.filter(Boolean).join('\n') + '\n';

const badge = (className, text) => `<span class="${className}">${text}</span>`;
const alert = (type, title, msg) => `> [!${type}]${title ? ' ' + title : ''}\n> ${msg}\n`;

const formatMethod = (method) => {
  const upper = method.toUpperCase();
  return badge(`method-badge method-${method.toLowerCase()}`, upper);
};

const formatParameterType = (schema) => {
  if (!schema) return 'any';
  if (schema.type === 'array' && schema.items) {
    return `${formatParameterType(schema.items)}[]`;
  }
  if (schema.enum) {
    return schema.enum.map((v) => `"${v}"`).join(' | ');
  }
  return schema.type || 'any';
};

const formatSchema = (schema, name = 'Body', indent = 0) => {
  if (!schema) return '';

  const properties = schema.properties || {};
  const required = schema.required || [];

  if (Object.keys(properties).length === 0) {
    return '';
  }

  const props = Object.entries(properties)
    .map(([key, prop]) => {
      const isRequired = required.includes(key);
      const requiredBadge = isRequired
        ? badge('required-badge', 'required')
        : badge('optional-badge', 'optional');
      const type = formatParameterType(prop);
      const description = prop.description || '';
      const example = prop.example ? `\n  - **Example:** \`${JSON.stringify(prop.example)}\`` : '';
      const defaultValue =
        prop.default !== undefined ? `\n  - **Default:** \`${JSON.stringify(prop.default)}\`` : '';

      return `- **\`${key}\`** ${requiredBadge}\n  - **Type:** \`${type}\`\n  - **Description:** ${description}${example}${defaultValue}`;
    })
    .join('\n');

  return `**${name}:**\n\n${props}\n`;
};

const formatParameters = (parameters) => {
  if (!parameters || parameters.length === 0) return '';

  const formatted = parameters
    .map((param) => {
      const required = param.required
        ? badge('required-badge', 'required')
        : badge('optional-badge', 'optional');
      const type = formatParameterType(param.schema);
      const description = param.description || '';
      const example = param.schema?.example ? `\n  - **Example:** \`${param.schema.example}\`` : '';
      const defaultValue =
        param.schema?.default !== undefined ? `\n  - **Default:** \`${param.schema.default}\`` : '';

      return `- **\`${param.name}\`** (${param.in}) ${required}\n  - **Type:** \`${type}\`\n  - **Description:** ${description}${example}${defaultValue}`;
    })
    .join('\n');

  return `**Parameters:**\n\n${formatted}\n`;
};

const formatRequestBody = (requestBody, components) => {
  if (!requestBody) return '';

  const content = requestBody.content?.['application/json'];
  if (!content || !content.schema) return '';

  let schema = content.schema;

  // Resolve $ref if present
  if (schema.$ref) {
    const refPath = schema.$ref.replace('#/components/schemas/', '');
    schema = components?.schemas?.[refPath] || schema;
  }

  return formatSchema(schema, 'Request Body');
};

const formatResponses = (responses, components) => {
  if (!responses) return '';

  const formatted = Object.entries(responses)
    .map(([code, response]) => {
      const description = response.description || '';
      const content = response.content?.['application/json'];

      let schemaInfo = '';
      if (content && content.schema) {
        let schema = content.schema;

        // Resolve $ref if present
        if (schema.$ref) {
          const refPath = schema.$ref.replace('#/components/schemas/', '');
          schema = components?.schemas?.[refPath] || schema;
          schemaInfo = `\n\n${formatSchema(schema, `Response ${code}`)}`;
        }
      }

      return `**${code}:** ${description}${schemaInfo}`;
    })
    .join('\n\n');

  return `**Responses:**\n\n${formatted}\n`;
};

const formatSecurity = (security) => {
  if (!security || security.length === 0) return '';

  const schemes = security.map((s) => Object.keys(s).join(', ')).join(', ');
  return alert(
    'WARNING',
    'Authentication Required',
    `This endpoint requires authentication: ${schemes}`
  );
};

const generateEndpoint = (path, method, operation, components) => {
  const summary = operation.summary || '';
  const description = operation.description || '';
  const methodBadge = formatMethod(method);
  const deprecated = operation.deprecated
    ? alert(
        'CAUTION',
        'Deprecated',
        'This endpoint is deprecated and may be removed in future versions.'
      )
    : '';
  const security = formatSecurity(operation.security);
  const parameters = formatParameters(operation.parameters);
  const requestBody = formatRequestBody(operation.requestBody, components);
  const responses = formatResponses(operation.responses, components);

  // Create unique ID by combining method and path (sanitized for headings)
  // Remove leading/trailing dashes and collapse multiple dashes
  const headingId =
    `${method}-${path}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/-+/g, '-') || 'endpoint';

  return join(
    `#### ${methodBadge} ${path} {#${headingId}}\n`,
    deprecated,
    security,
    `${description}\n`,
    parameters,
    requestBody,
    responses,
    '---\n'
  );
};

const generateTagSection = (tag, paths, components) => {
  const endpoints = [];

  Object.entries(paths).forEach(([path, methods]) => {
    Object.entries(methods).forEach(([method, operation]) => {
      if (operation.tags && operation.tags.includes(tag.name)) {
        endpoints.push(generateEndpoint(path, method, operation, components));
      }
    });
  });

  if (endpoints.length === 0) return '';

  const description = tag.description || '';
  const externalDocs = tag.externalDocs
    ? `\n\n[📖 ${tag.externalDocs.description || 'Documentation'}](${tag.externalDocs.url})`
    : '';

  return join(`### ${tag.name}\n`, `${description}${externalDocs}\n`, endpoints.join('\n'));
};

const generateTOC = (spec) => {
  const tags = spec.tags || [];
  const tagGroups = spec['x-tagGroups'] || [];

  if (tagGroups.length > 0) {
    const sections = tagGroups
      .map((group) => {
        const groupTags = group.tags
          .map((tagName) => {
            const tag = tags.find((t) => t.name === tagName);
            if (!tag) return '';
            const anchor = tag.name.toLowerCase().replace(/\s+/g, '-');
            return `  - [${tag.name}](#${anchor})`;
          })
          .filter(Boolean)
          .join('\n');

        return `- **${group.name}**\n${groupTags}`;
      })
      .join('\n');

    return `**Contents**\n\n${sections}\n`;
  }

  // Fallback: simple list of tags
  const items = tags
    .map((tag) => {
      const anchor = tag.name.toLowerCase().replace(/\s+/g, '-');
      return `- [${tag.name}](#${anchor})`;
    })
    .join('\n');

  return `#### Table of Contents\n\n${items}\n`;
};

const generateStats = (spec, version) => {
  const paths = Object.keys(spec.paths || {}).length;
  const tags = (spec.tags || []).length;

  const methods = {};
  Object.values(spec.paths || {}).forEach((pathMethods) => {
    Object.keys(pathMethods).forEach((method) => {
      if (['get', 'post', 'put', 'patch', 'delete'].includes(method)) {
        methods[method] = (methods[method] || 0) + 1;
      }
    });
  });

  const methodStats = Object.entries(methods)
    .map(([method, count]) => `${count} ${method.toUpperCase()}`)
    .join(' · ');

  const totalMethods = Object.values(methods).reduce((sum, count) => sum + count, 0);

  const today = new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' });

  return (
    '' +
    ':::tip Tip\n We also have [Interactive API Documentation](https://pixelflare.cc/api/v1/docs) which is much easier to navigate.\n:::\n\n' +
    ':::info Note\n' +
    'The below content was auto-generated from our [\`openapi.json\`](https://pixelflare.cc/api/v1/openapi.json)' +
    `in ${today} from version ${version} of the spec. It contains all ${paths} endpoints,  ${tags} resource groups  and ${totalMethods} (${methodStats}).\n` +
    'It will re-generate on the next major update, unless triggered sooner with `make docs-gen`.\n' +
    ':::\n'
  );
};

const generateStyles = () => {
  const rules = Object.entries(STYLES)
    .map(([cls, style]) => {
      const props = style
        .split('; ')
        .map((p) => `  ${p};`)
        .join('\n');
      return `.${cls} {\n${props}\n}`;
    })
    .join('\n\n');

  const darkModes = [
    'html.dark .optional-badge {\n  color: #cbd5e1;\n  background: #334155;\n}',
    'html.dark .method-badge {\n  opacity: 0.9;\n}',
  ].join('\n\n');

  return `<style>\n${rules}\n\n${darkModes}\n</style>`;
};

const generateMarkdown = (spec) => {
  const info = spec.info || {};
  const version = info.version || '1.0.0';

  const stats = generateStats(spec, version);
  const toc = generateTOC(spec);

  const tagSections = (spec.tags || [])
    .map((tag) => generateTagSection(tag, spec.paths || {}, spec.components))
    .filter(Boolean)
    .join('\n');

  const notes = `---

### Additional Resources

- [Interactive API Docs](https://pixelflare.cc/api/v1/docs) - Test endpoints with Scalar UI
- [OpenAPI Spec](/api/v1/openapi.json) - Download the OpenAPI JSON specification
- [Authentication Guide](/deploy/config/authentication) - Learn about API authentication
- [Rate Limiting](/deploy/config/rate-limiting) - Understand rate limits

### Support

For issues or questions, visit:
- [GitHub Issues](https://github.com/lissy93/pixelflare/issues)
- [Documentation](https://pixelflare.cc/docs)
- [Community Forum](https://github.com/lissy93/pixelflare/discussions)
`;

  return join(
    // `:::info API Version ${version}\n${stats.replace(/^:::info.*\n/, '').replace(/\n:::$/, '')}\n:::\n`,
    stats,
    toc,
    '---\n',
    tagSections,
    notes,
    generateStyles()
  );
};

const injectIntoTemplate = (templatePath, generatedContent) => {
  const template = fs.readFileSync(templatePath, 'utf-8');
  const beginMarker = '<!-- START_API_DOCS -->';
  const endMarker = '<!-- END_API_DOCS -->';

  const beginIndex = template.indexOf(beginMarker);
  const endIndex = template.indexOf(endMarker);

  if (beginIndex === -1 || endIndex === -1) {
    throw new Error(
      'API docs markers not found in template file. Add <!-- START_API_DOCS --> and <!-- END_API_DOCS --> markers.'
    );
  }

  const before = template.substring(0, beginIndex + beginMarker.length);
  const after = template.substring(endIndex);

  return `${before}\n\n${generatedContent}\n${after}`;
};

// Main execution
const main = async () => {
  const config = parseArgs();
  const isDefaultLocal = config.source === 'http://localhost:8787/v1/openapi.json';
  const fallbackUrl = 'https://pixelflare.cc/api/v1/openapi.json';

  log('Generating API documentation...');
  log(`Source: ${config.source}`, 1);

  let spec;
  try {
    spec = await fetchOpenAPISpec(config.source);
  } catch (error) {
    // If local server fails and we're using the default local URL, try production fallback
    if (isDefaultLocal) {
      log('⚠ Local server not running, trying production fallback...', 1);
      log(`Source: ${fallbackUrl}`, 1);
      try {
        spec = await fetchOpenAPISpec(fallbackUrl);
      } catch (fallbackError) {
        log('✗ Error: Both local and production sources failed');
        log(`Local: ${error.message}`, 1);
        log(`Production: ${fallbackError.message}`, 1);
        process.exit(1);
      }
    } else {
      // User specified a custom URL that failed
      log('✗ Error: ' + error.message);
      process.exit(1);
    }
  }

  try {
    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const generatedContent = generateMarkdown(spec);
    const finalOutput = injectIntoTemplate(config.output, generatedContent);
    fs.writeFileSync(config.output, finalOutput, 'utf-8');

    const endpoints = Object.keys(spec.paths || {}).length;
    const tags = (spec.tags || []).length;

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Endpoints: ${endpoints}`, 1);
    log(`Resource Groups: ${tags}`, 1);
    log(`Lines: ${finalOutput.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error generating documentation: ' + error.message);
    process.exit(1);
  }
};

main();
