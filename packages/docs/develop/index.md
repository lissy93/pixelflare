---
title: Development Overview
description: Guide to developing Pixelflare locally
---

<script setup>
import SectionIndex from '../.vitepress/components/SectionIndex.vue'
</script>

# Development Overview

This doc outlines how to get Pixelflare setup and running locally, ready for development. It is (or should be), very quick and easy to get started.

## Quick Start

```bash
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare
pnpm install
pnpm setup:local
pnpm dev
```

Visit `http://localhost:5173` to see the running app 🎉

---

## Prerequisites

During the setup script, you'll be warned if you're missing any of the required packages.
Below are the requirements, with links:
- **[Git](https://git-scm.com/downloads)** - VCS to clone the repo
- **[Node.js](https://nodejs.org/)** - JS runtime (v24/LTS or later)
- **[pnpm](https://pnpm.io/installation)** - Package manager
- **[Terraform](https://www.terraform.io/downloads)** - IaC tool (for deployment)
- **[Make](https://www.gnu.org/software/make/)** - Build automation, to run Makefiles
- **[Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)** - Cloudflare CLI tool (run `wrangler login` after installation)
- **[Cloudflare Account](https://dash.cloudflare.com/sign-up)** - Required to login to wrangler and for deploying to Cloudflare

---

## Development Config

Once you've copied the `.env.example` to `.env` (which happens automatically in the first run on the dev setup script), you can complete the template with your real values to configure the setup. However, by default nothing extra is required here for local development. Refer to the [Environmental Variable Directory](/deploy/reference/environment-variables) for a list of all supported variables.

---

## Development Commands

Run `pnpm run` to see a list of all NPM commands available in the root `package.json`.
For running commands in specific packages, cd into the package folder and run `pnpm run` there.
There's also the `Makefile` which covers the deployment commands and scripts.

For a list of commands, see the [Development Commands](/develop/commands) page.

---

## Project Structure


| Directory                                                                       | Description                           |
| ------------------------------------------------------------------------------- | ------------------------------------- |
| [`scripts/`](https://github.com/Lissy93/pixelflare/tree/main/scripts)           | Deployment scripts and automations    |
| [`terraform/`](https://github.com/Lissy93/pixelflare/tree/main/terraform)       | Infrastructure as Code configurations |
| [`.github/`](https://github.com/Lissy93/pixelflare/tree/main/.github)           | GitHub workflows and repo config      |
| [`packages/`](https://github.com/Lissy93/pixelflare/tree/main/packages)         | The actual source code (see below)    |


Within the `packages` folder, we have a dir (sub-project) for each major part of Pixelflare:

| Package                                                                                  | Description                                  |
| ---------------------------------------------------------------------------------------- | -------------------------------------------- |
| [`packages/api`](https://github.com/Lissy93/pixelflare/tree/main/packages/api)           | Hono-based API running on Cloudflare Workers |
| [`packages/frontend`](https://github.com/Lissy93/pixelflare/tree/main/packages/frontend) | SvelteKit frontend                           |
| [`packages/shared`](https://github.com/Lissy93/pixelflare/tree/main/packages/shared)     | Shared types and utilities                   |
| [`packages/config`](https://github.com/Lissy93/pixelflare/tree/main/packages/config)     | Shared configuration constants               |
| [`packages/database`](https://github.com/Lissy93/pixelflare/tree/main/packages/database) | Database migrations and schema               |
| [`packages/i18n`](https://github.com/Lissy93/pixelflare/tree/main/packages/i18n)         | Internationalization strings                 |
| [`packages/gateway`](https://github.com/Lissy93/pixelflare/tree/main/packages/gateway)   | CDN gateway worker                           |
| [`packages/docs`](https://github.com/Lissy93/pixelflare/tree/main/packages/docs)         | This documentation site                      |
| [`packages/tooling`](https://github.com/Lissy93/pixelflare/tree/main/packages/tooling)   | Shared ESLint, Prettier, TypeScript configs  |

---

## Development Guides

<SectionIndex section="develop" />
