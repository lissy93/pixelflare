---
title: Dependencies Reference
description: Package dependencies and version management
priority: 45
---

# Dependencies Reference

Complete inventory of package dependencies across the project.

:::info Dependencies Overview
**10 workspace packages** · **33 dependencies** · **37 dev dependencies**
:::

:::tip Auto-generated
Generated from all `package.json` files. Run `pnpm docs:gen` to update.
:::

## Workspace Packages

Internal packages in the monorepo.

### @pixflare/api

**Version:** 0.1.0

**Path:** [`packages/api`](https://github.com/Lissy93/pixelflare/tree/main/packages/api)

**Dependencies (12):**

- `@auth/core`
- `@auth/drizzle-adapter`
- `@aws-sdk/client-s3`
- `@hono/auth-js`
- `@hono/zod-openapi`
- `@pixflare/config`
- `@pixflare/shared`
- `@scalar/hono-api-reference`
- `drizzle-orm`
- `hono`
- `stripe`
- `zod`

**Dev Dependencies (5):**

- `@pixflare/tooling`
- `@vitest/coverage-v8`
- `drizzle-kit`
- `tsx`
- `vitest`

---

### @pixflare/config

**Version:** 0.1.0

**Path:** [`packages/config`](https://github.com/Lissy93/pixelflare/tree/main/packages/config)

**Dev Dependencies (1):**

- `@pixflare/tooling`

---

### @pixflare/database

**Version:** 0.1.0

**Path:** [`packages/database`](https://github.com/Lissy93/pixelflare/tree/main/packages/database)

**Dependencies (1):**

- `drizzle-orm`

**Dev Dependencies (2):**

- `@pixflare/tooling`
- `drizzle-kit`

---

### @pixflare/docs

**Version:** 0.1.0

**Path:** [`packages/docs`](https://github.com/Lissy93/pixelflare/tree/main/packages/docs)

**Dev Dependencies (14):**

- `@eslint/js`
- `@iconify/vue`
- `@pixflare/shared`
- `@pixflare/tooling`
- `@types/node`
- `@vite-pwa/vitepress`
- `@vueuse/core`
- `eslint`
- `globals`
- `gray-matter`
- `typescript-eslint`
- `vite-plugin-pwa`
- `vitepress`
- `workbox-build`

---

### @pixflare/e2e-tests

**Version:** 0.1.0

**Path:** [`packages/e2e`](https://github.com/Lissy93/pixelflare/tree/main/packages/e2e)

**Dependencies (2):**

- `dotenv`
- `sharp`

---

### @pixflare/frontend

**Version:** 0.1.0

**Path:** [`packages/frontend`](https://github.com/Lissy93/pixelflare/tree/main/packages/frontend)

**Dependencies (17):**

- `@lucide/svelte`
- `@pixflare/config`
- `@pixflare/i18n`
- `@pixflare/shared`
- `@uppy/core`
- `@uppy/dashboard`
- `@uppy/drag-drop`
- `@uppy/svelte`
- `@uppy/thumbnail-generator`
- `@uppy/xhr-upload`
- `echarts`
- `exifreader`
- `image-js`
- `jszip`
- `svelte-virtual`
- `topojson-client`
- `tslib`

**Dev Dependencies (23):**

- `@cloudflare/workers-types`
- `@libsql/client`
- `@pixflare/tooling`
- `@sveltejs/adapter-cloudflare`
- `@sveltejs/kit`
- `@sveltejs/vite-plugin-svelte`
- `@tailwindcss/forms`
- `@tailwindcss/typography`
- `@tailwindcss/vite`
- `@types/node`
- `@types/topojson-client`
- `@vite-pwa/sveltekit`
- `autoprefixer`
- `daisyui`
- `postcss`
- `svelte`
- `svelte-check`
- `tailwindcss`
- `tsx`
- `vite`
- `vite-plugin-pwa`
- `workbox-build`
- `workbox-window`

---

### @pixflare/gateway

**Version:** 0.1.0

**Path:** [`packages/gateway`](https://github.com/Lissy93/pixelflare/tree/main/packages/gateway)

**Dev Dependencies (1):**

- `@pixflare/tooling`

---

### @pixflare/i18n

**Version:** 0.1.0

**Path:** [`packages/i18n`](https://github.com/Lissy93/pixelflare/tree/main/packages/i18n)

**Dependencies (1):**

- `@inlang/paraglide-js`

**Dev Dependencies (1):**

- `@pixflare/tooling`

---

### @pixflare/shared

**Version:** 0.1.0

**Path:** [`packages/shared`](https://github.com/Lissy93/pixelflare/tree/main/packages/shared)

**Dependencies (2):**

- `@pixflare/config`
- `@pixflare/database`

**Dev Dependencies (1):**

- `@pixflare/tooling`

---

### @pixflare/tooling

**Version:** 0.1.0

**Path:** [`packages/tooling`](https://github.com/Lissy93/pixelflare/tree/main/packages/tooling)

**Dependencies (11):**

- `@eslint/js`
- `eslint`
- `eslint-import-resolver-typescript`
- `eslint-plugin-import-x`
- `eslint-plugin-security`
- `eslint-plugin-svelte`
- `globals`
- `prettier`
- `prettier-plugin-svelte`
- `typescript`
- `typescript-eslint`

---

## All External Dependencies

Complete list of third-party packages.

| Package                             | Type | Used By                           |
| ----------------------------------- | ---- | --------------------------------- |
| `@auth/core`                        | prod | @pixflare/api                     |
| `@auth/drizzle-adapter`             | prod | @pixflare/api                     |
| `@aws-sdk/client-s3`                | prod | @pixflare/api                     |
| `@cloudflare/workers-types`         | dev  | @pixflare/frontend                |
| `@eslint/js`                        | dev  | @pixflare/tooling                 |
| `@hono/auth-js`                     | prod | @pixflare/api                     |
| `@hono/zod-openapi`                 | prod | @pixflare/api                     |
| `@iconify/vue`                      | dev  |                                   |
| `@inlang/paraglide-js`              | prod | @pixflare/i18n                    |
| `@libsql/client`                    | dev  |                                   |
| `@lucide/svelte`                    | prod | @pixflare/frontend                |
| `@scalar/hono-api-reference`        | prod | @pixflare/api                     |
| `@sveltejs/adapter-cloudflare`      | dev  |                                   |
| `@sveltejs/kit`                     | dev  |                                   |
| `@sveltejs/vite-plugin-svelte`      | dev  |                                   |
| `@tailwindcss/forms`                | dev  |                                   |
| `@tailwindcss/typography`           | dev  |                                   |
| `@tailwindcss/vite`                 | dev  |                                   |
| `@types/node`                       | dev  | @pixflare/frontend                |
| `@types/topojson-client`            | dev  |                                   |
| `@uppy/core`                        | prod | @pixflare/frontend                |
| `@uppy/dashboard`                   | prod | @pixflare/frontend                |
| `@uppy/drag-drop`                   | prod | @pixflare/frontend                |
| `@uppy/svelte`                      | prod | @pixflare/frontend                |
| `@uppy/thumbnail-generator`         | prod | @pixflare/frontend                |
| `@uppy/xhr-upload`                  | prod | @pixflare/frontend                |
| `@vite-pwa/sveltekit`               | dev  |                                   |
| `@vite-pwa/vitepress`               | dev  |                                   |
| `@vitest/coverage-v8`               | dev  |                                   |
| `@vueuse/core`                      | dev  |                                   |
| `autoprefixer`                      | dev  |                                   |
| `concurrently`                      | dev  |                                   |
| `daisyui`                           | dev  |                                   |
| `dotenv`                            | prod | @pixflare/e2e-tests               |
| `drizzle-kit`                       | dev  | @pixflare/database                |
| `drizzle-orm`                       | prod | @pixflare/api, @pixflare/database |
| `echarts`                           | prod | @pixflare/frontend                |
| `eslint`                            | dev  | @pixflare/tooling                 |
| `eslint-import-resolver-typescript` | prod | @pixflare/tooling                 |
| `eslint-plugin-import-x`            | prod | @pixflare/tooling                 |
| `eslint-plugin-security`            | prod | @pixflare/tooling                 |
| `eslint-plugin-svelte`              | prod | @pixflare/tooling                 |
| `exifreader`                        | prod | @pixflare/frontend                |
| `globals`                           | dev  | @pixflare/tooling                 |
| `gray-matter`                       | dev  |                                   |
| `hono`                              | prod | @pixflare/api                     |
| `image-js`                          | prod | @pixflare/frontend                |
| `jszip`                             | prod | @pixflare/frontend                |
| `postcss`                           | dev  |                                   |
| `prettier`                          | prod | @pixflare/tooling                 |
| `prettier-plugin-svelte`            | prod | @pixflare/tooling                 |
| `sharp`                             | prod | @pixflare/e2e-tests               |
| `stripe`                            | prod | @pixflare/api                     |
| `svelte`                            | dev  |                                   |
| `svelte-check`                      | dev  |                                   |
| `svelte-virtual`                    | prod | @pixflare/frontend                |
| `tailwindcss`                       | dev  |                                   |
| `topojson-client`                   | prod | @pixflare/frontend                |
| `tslib`                             | prod | @pixflare/frontend                |
| `tsx`                               | dev  | @pixflare/frontend                |
| `typescript`                        | dev  | @pixflare/tooling                 |
| `typescript-eslint`                 | dev  | @pixflare/tooling                 |
| `vite`                              | dev  |                                   |
| `vite-plugin-pwa`                   | dev  | @pixflare/frontend                |
| `vitepress`                         | dev  |                                   |
| `vitest`                            | dev  |                                   |
| `workbox-build`                     | dev  | @pixflare/frontend                |
| `workbox-window`                    | dev  |                                   |
| `wrangler`                          | dev  |                                   |
| `zod`                               | prod | @pixflare/api                     |

## Engine Requirements

| Engine | Version                               |
| ------ | ------------------------------------- |
| node   | `^22.13.0 \|\| ^24.0.0 \|\| >=26.0.0` |
| pnpm   | `>=9.5.0`                             |

---

**Source:** All `package.json` files in the workspace
