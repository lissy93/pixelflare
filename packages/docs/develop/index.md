---
title: Development Overview
description: Guide to developing Pixelflare locally
---

# Development Overview

<UnderDevelopment />

Welcome to the Pixelflare development guide. This section covers running Pixelflare locally, contributing, and following best practices.

## Quick Start

```bash
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare
pnpm install
pnpm setup:local
pnpm dev
```

Visit `http://localhost:5173`

## Development Sections

- [Local Setup](/develop/local-setup) - Get started developing locally
- [Architecture](/develop/architecture) - Understand the system design
- [Testing](/develop/testing) - Run and write tests
- [Contributing](/develop/contributing) - How to contribute

## Best Practices

- [Error Handling](/develop/error-handling) - Using error utilities
- [Logging](/develop/logging) - Structured logging
- [Validation](/develop/validation) - Input validation
- [Security](/develop/security) - Security practices

## CI/CD

- [GitHub Actions](/develop/github-actions) - Automated workflows
- [Deployment](/develop/deployment) - Deployment process

## All Development Topics

<script setup>
import SectionIndex from '../.vitepress/components/SectionIndex.vue'
</script>

<SectionIndex section="develop" />
