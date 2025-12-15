# Auto-Generated Sidebar

The sidebar is now automatically generated from your file structure using the `generateSidebar()` function in `sidebar.ts`.

## How It Works

1. **Scans directories** - Reads all `.md` files in the docs folder
2. **Reads frontmatter** - Extracts metadata from each file
3. **Generates structure** - Creates nested sidebar based on folder hierarchy
4. **Sorts items** - Orders by `order` field, then alphabetically

## Frontmatter Options

Add these fields to the frontmatter of any `.md` file to customize its sidebar entry:

```yaml
---
title: "Custom Page Title"
order: 10
collapsed: false
---
```

### Fields

- **`title`** (string) - Display name in sidebar (defaults to formatted filename)
- **`order`** (number) - Sort order (lower numbers appear first, default: 100)
- **`collapsed`** (boolean) - For directories, whether the section starts collapsed

## Examples

### Custom Page Title

```yaml
---
title: "Getting Started Guide"
---
```

### Control Order

```yaml
---
title: "Quick Start"
order: 1
---
```

```yaml
---
title: "Advanced Configuration"
order: 100
---
```

### Collapsed Directory Section

For `config/index.md`:

```yaml
---
title: "Configuration"
collapsed: true
---
```

## File Naming

If no `title` is provided, filenames are auto-formatted:

- `quick-start.md` → "Quick Start"
- `api-reference.md` → "Api Reference"
- `faq.md` → "Faq"

## Directory Structure

```
docs/
├── overview/
│   ├── index.md          # Order: 0 (appears first)
│   ├── features.md       # Order: 10
│   └── faq.md           # Order: 100
├── deploy/
│   ├── index.md
│   ├── config/
│   │   ├── index.md     # Creates nested section
│   │   └── turnstile.md
│   └── reference/
└── develop/
```

## Manual Override

If you need manual control over specific sections, you can replace `generateSidebar(docsDir)` in `config.ts` with a hybrid approach:

```ts
sidebar: {
  '/overview/': generateSidebar(docsDir)['/overview/'],
  '/deploy/': [
    // Manual configuration
    { text: 'Custom', link: '/deploy/custom' }
  ],
  ...generateSidebar(docsDir)
}
```
