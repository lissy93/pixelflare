# Pixelflare Documentation Structure

This document describes the structure and organization of the Pixelflare documentation.

## Navigation Fixed

The navbar links now work correctly in both development and production:

- **Development**: Uses base path `/`
- **Production**: Uses base path `/docs/`

## Dynamic Page Tree

A dynamic page tree component has been added that automatically generates an interactive, hierarchical tree view of all documentation pages. This appears:

1. At the bottom of the homepage (`index.md`)
2. On the dedicated sitemap page (`/sitemap`)

### How it Works

- **Data Loader** (`.vitepress/data/pages.data.ts`): Uses Vitepress's `createContentLoader` to scan all markdown files and extract metadata
- **PageList Component** (`.vitepress/components/PageList.vue`): Renders the pages in an expandable/collapsible tree structure
- **Interactive**: Click section headers to expand/collapse folders
- **Hierarchical**: Shows the actual folder structure (Overview, Deploy, Deploy/Config, etc.)
- **Page counts**: Displays number of pages in each section
- **Descriptions**: Shows page descriptions on hover
- **Auto-updates**: Automatically includes new pages as they're added

## Documentation Sections

### Overview (`/overview/`)

- What is Pixelflare?
- Features
- Comparison
- Motivation
- FAQ

### Deploy (`/deploy/`)

- Overview
- Quick Start
- Terraform Setup
- Manual Setup
- GitHub Actions
- Troubleshooting
- **Configuration** (`/deploy/config/`)
  - Turnstile
  - GitHub Auth
  - Image Transformations
  - Queues
  - Rate Limiting
  - Usage Limits
  - AI Classification
  - API Access
  - Logging
  - Analytics
  - Audit Log
  - Custom Domains

### Develop (`/develop/`)

- Overview
- Local Setup
- Architecture
- Testing
- Contributing
- Error Handling
- Logging
- Validation
- Security
- GitHub Actions
- Deployment Workflow

### Usage (`/usage/`)

- CDN Embedding
- API Reference
- Data Management
- **UI Guides** (`/usage/ui/`)
  - Images
  - Uploads
  - Image Options
  - Search
  - Organization
  - Analytics
  - Settings

### Legal (`/legal/`)

- License
- Privacy
- Security
- Terms

## Navigation Menu

The navigation bar includes:

- Overview
- Deploy
- Develop
- Usage
- **More** (dropdown)
  - Legal
  - Site Map
  - GitHub

## Reusable Components

All located in `.vitepress/components/`:

1. **UnderDevelopment** - Placeholder for incomplete pages
2. **ConfigOption** - Document configuration options
3. **FeatureCard** - Feature highlights
4. **CodeTabs** - Multi-language code examples
5. **ApiEndpoint** - API endpoint documentation
6. **EnvVariable** - Environment variable documentation
7. **PageList** - Dynamic page list generator
8. **ComparisonTable** - Compare with alternatives (existing)

## Usage

### Adding a New Page

1. Create a markdown file in the appropriate section directory
2. Add frontmatter with `title` and `description`
3. The page will automatically appear in:
   - The sidebar (if configured in `config.ts`)
   - The sitemap
   - The homepage page list

### Using Components

Import components in markdown:

```vue
<script setup>
import ComponentName from './.vitepress/components/ComponentName.vue';
</script>

<ComponentName />
```

Or use them directly if they're globally available:

```md
<EnvVariable
  name="MY_VAR"
  required
  description="Description here"
  example="value"
/>
```

## Development

```bash
# Start dev server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview
```

## Notes

- All pages with `<UnderDevelopment />` need content written
- The dynamic page list automatically updates when pages are added
- SEO metadata is included in all page frontmatter
- The site is fully responsive and accessible
