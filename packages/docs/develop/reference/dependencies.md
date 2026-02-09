---
title: Dependencies Reference
description: Package dependencies and version management
priority: 45
---

# Dependencies Reference

Complete inventory of package dependencies across the project.

:::info Dependencies Overview
**10 workspace packages** · **34 dependencies** · **37 dev dependencies**
:::

:::tip Auto-generated
Generated from all `package.json` files. Run `pnpm docs:gen` to update.
:::

## Workspace Packages

Internal packages in the monorepo.

### @pixflare/api

**Version:** 0.1.0

**Path:** [`packages/api`](https://github.com/Lissy93/pixelflare/tree/main/packages/api)

**Dependencies (14):**

- `@auth/core` ^0.34.3
- `@auth/drizzle-adapter` ^1.11.1
- `@aws-sdk/client-s3` ^3.985.0
- `@hono/auth-js` ^1.1.0
- `@hono/zod-openapi` ^1.1.4
- `@pixflare/config` workspace:\*
- `@pixflare/shared` workspace:\*
- `@scalar/hono-api-reference` ^0.9.24
- `drizzle-orm` ^0.44.5
- `hono` ^4.11.9
- `kysely` ^0.28.8
- `kysely-d1` ^0.4.0
- `stripe` ^20.3.1
- `zod` ^4.1.12

**Dev Dependencies (7):**

- `@cloudflare/vitest-pool-workers` ^0.12.10
- `@cloudflare/workers-types` ^4.20260207.0
- `@pixflare/tooling` workspace:\*
- `@vitest/coverage-v8` 2.1.9
- `drizzle-kit` ^0.31.9
- `vitest` ^2.1.8
- `wrangler` ^4.63.0

---

### @pixflare/config

**Version:** 0.1.0

**Path:** [`packages/config`](https://github.com/Lissy93/pixelflare/tree/main/packages/config)

**Dev Dependencies (1):**

- `@pixflare/tooling` workspace:\*

---

### @pixflare/database

**Version:** 0.1.0

**Path:** [`packages/database`](https://github.com/Lissy93/pixelflare/tree/main/packages/database)

**Dependencies (1):**

- `drizzle-orm` ^0.44.5

**Dev Dependencies (4):**

- `@cloudflare/workers-types` ^4.20260207.0
- `@pixflare/tooling` workspace:\*
- `drizzle-kit` ^0.31.9
- `wrangler` ^4.63.0

---

### @pixflare/docs

**Version:** 0.0.1

**Path:** [`packages/docs`](https://github.com/Lissy93/pixelflare/tree/main/packages/docs)

**Dev Dependencies (15):**

- `@eslint/js` ^9.39.1
- `@iconify/vue` ^5.0.0
- `@pixflare/shared` workspace:\*
- `@pixflare/tooling` workspace:\*
- `@types/node` ^22.19.0
- `@vite-pwa/vitepress` ^1.1.0
- `@vueuse/core` ^14.1.0
- `eslint` ^9.39.1
- `globals` ^15.15.0
- `gray-matter` ^4.0.3
- `typescript` ^5.9.3
- `typescript-eslint` ^8.49.0
- `vite-plugin-pwa` ^1.2.0
- `vitepress` ^1.6.4
- `wrangler` ^4.63.0

---

### @pixflare/e2e-tests

**Version:** 1.0.0

**Path:** [`packages/e2e`](https://github.com/Lissy93/pixelflare/tree/main/packages/e2e)

**Dependencies (2):**

- `dotenv` ^17.2.3
- `sharp` ^0.33.5

---

### @pixflare/frontend

**Version:** 0.1.0

**Path:** [`packages/frontend`](https://github.com/Lissy93/pixelflare/tree/main/packages/frontend)

**Dependencies (17):**

- `@pixflare/config` workspace:\*
- `@pixflare/i18n` workspace:\*
- `@pixflare/shared` workspace:\*
- `@uppy/core` ^5.2.0
- `@uppy/dashboard` ^5.1.1
- `@uppy/drag-drop` ^5.1.0
- `@uppy/svelte` ^5.2.0
- `@uppy/thumbnail-generator` ^5.1.0
- `@uppy/xhr-upload` ^5.1.1
- `echarts` ^6.0.0
- `exifreader` ^4.32.0
- `image-js` ^1.1.0
- `jszip` ^3.10.1
- `lucide-svelte` ^0.552.0
- `svelte-virtual` ^0.6.3
- `topojson-client` ^3.1.0
- `tslib` ^2.8.1

**Dev Dependencies (22):**

- `@cloudflare/workers-types` ^4.20260207.0
- `@libsql/client` ^0.15.15
- `@pixflare/tooling` workspace:\*
- `@sveltejs/adapter-cloudflare` ^4.7.4
- `@sveltejs/kit` ^2.50.2
- `@sveltejs/vite-plugin-svelte` ^6.0.0
- `@tailwindcss/forms` ^0.5.9
- `@tailwindcss/typography` ^0.5.15
- `@tailwindcss/vite` ^4.1.16
- `@types/node` ^22.19.0
- `@types/topojson-client` ^3.1.5
- `@vite-pwa/sveltekit` ^1.1.0
- `autoprefixer` ^10.4.20
- `daisyui` ^5.4.3
- `postcss` ^8.4.49
- `svelte` ^5.50.0
- `svelte-check` ^4.0.8
- `tailwindcss` ^4.1.16
- `tsx` ^4.20.6
- `vite` ^6.4.1
- `vite-plugin-pwa` ^1.2.0
- `workbox-window` ^7.4.0

---

### @pixflare/gateway

**Version:** 0.0.1

**Path:** [`packages/gateway`](https://github.com/Lissy93/pixelflare/tree/main/packages/gateway)

**Dev Dependencies (4):**

- `@cloudflare/workers-types` ^4.20260207.0
- `@pixflare/tooling` workspace:\*
- `typescript` ^5.7.2
- `wrangler` ^4.63.0

---

### @pixflare/i18n

**Version:** 0.1.0

**Path:** [`packages/i18n`](https://github.com/Lissy93/pixelflare/tree/main/packages/i18n)

**Dependencies (1):**

- `@inlang/paraglide-js` ^2.5.0

**Dev Dependencies (1):**

- `@pixflare/tooling` workspace:\*

---

### @pixflare/shared

**Version:** 0.1.0

**Path:** [`packages/shared`](https://github.com/Lissy93/pixelflare/tree/main/packages/shared)

**Dependencies (2):**

- `@pixflare/config` workspace:\*
- `@pixflare/database` workspace:\*

**Dev Dependencies (2):**

- `@cloudflare/workers-types` ^4.20260207.0
- `@pixflare/tooling` workspace:\*

---

### @pixflare/tooling

**Version:** 0.1.0

**Path:** [`packages/tooling`](https://github.com/Lissy93/pixelflare/tree/main/packages/tooling)

**Dependencies (10):**

- `@eslint/js` ^9.16.0
- `eslint` ^9.16.0
- `eslint-plugin-import` ^2.32.0
- `eslint-plugin-security` ^3.0.1
- `eslint-plugin-svelte` ^2.46.1
- `globals` ^15.13.0
- `prettier` ^3.4.2
- `prettier-plugin-svelte` ^3.3.2
- `typescript` ^5.7.2
- `typescript-eslint` ^8.18.2

---

## All External Dependencies

Complete list of third-party packages.

| Package                           | Version         | Type | Used By                                                  |
| --------------------------------- | --------------- | ---- | -------------------------------------------------------- |
| `@auth/core`                      | `^0.34.3`       | prod | @pixflare/api                                            |
| `@auth/drizzle-adapter`           | `^1.11.1`       | prod | @pixflare/api                                            |
| `@aws-sdk/client-s3`              | `^3.985.0`      | prod | @pixflare/api                                            |
| `@cloudflare/vitest-pool-workers` | `^0.12.10`      | dev  |                                                          |
| `@cloudflare/workers-types`       | `^4.20260207.0` | dev  | @pixflare/api, @pixflare/database, @pixflare/frontend... |
| `@eslint/js`                      | `^9.39.1`       | dev  | @pixflare/tooling                                        |
| `@hono/auth-js`                   | `^1.1.0`        | prod | @pixflare/api                                            |
| `@hono/zod-openapi`               | `^1.1.4`        | prod | @pixflare/api                                            |
| `@iconify/vue`                    | `^5.0.0`        | dev  |                                                          |
| `@inlang/paraglide-js`            | `^2.5.0`        | prod | @pixflare/i18n                                           |
| `@libsql/client`                  | `^0.15.15`      | dev  |                                                          |
| `@scalar/hono-api-reference`      | `^0.9.24`       | prod | @pixflare/api                                            |
| `@sveltejs/adapter-cloudflare`    | `^4.7.4`        | dev  |                                                          |
| `@sveltejs/kit`                   | `^2.50.2`       | dev  |                                                          |
| `@sveltejs/vite-plugin-svelte`    | `^6.0.0`        | dev  |                                                          |
| `@tailwindcss/forms`              | `^0.5.9`        | dev  |                                                          |
| `@tailwindcss/typography`         | `^0.5.15`       | dev  |                                                          |
| `@tailwindcss/vite`               | `^4.1.16`       | dev  |                                                          |
| `@types/node`                     | `^22.19.0`      | dev  | @pixflare/frontend                                       |
| `@types/topojson-client`          | `^3.1.5`        | dev  |                                                          |
| `@uppy/core`                      | `^5.2.0`        | prod | @pixflare/frontend                                       |
| `@uppy/dashboard`                 | `^5.1.1`        | prod | @pixflare/frontend                                       |
| `@uppy/drag-drop`                 | `^5.1.0`        | prod | @pixflare/frontend                                       |
| `@uppy/svelte`                    | `^5.2.0`        | prod | @pixflare/frontend                                       |
| `@uppy/thumbnail-generator`       | `^5.1.0`        | prod | @pixflare/frontend                                       |
| `@uppy/xhr-upload`                | `^5.1.1`        | prod | @pixflare/frontend                                       |
| `@vite-pwa/sveltekit`             | `^1.1.0`        | dev  |                                                          |
| `@vite-pwa/vitepress`             | `^1.1.0`        | dev  |                                                          |
| `@vitest/coverage-v8`             | `2.1.9`         | dev  |                                                          |
| `@vueuse/core`                    | `^14.1.0`       | dev  |                                                          |
| `autoprefixer`                    | `^10.4.20`      | dev  |                                                          |
| `concurrently`                    | `^9.1.0`        | dev  |                                                          |
| `daisyui`                         | `^5.4.3`        | dev  |                                                          |
| `dotenv`                          | `^17.2.3`       | prod | @pixflare/e2e-tests                                      |
| `drizzle-kit`                     | `^0.31.9`       | dev  | @pixflare/database                                       |
| `drizzle-orm`                     | `^0.44.5`       | prod | @pixflare/api, @pixflare/database                        |
| `echarts`                         | `^6.0.0`        | prod | @pixflare/frontend                                       |
| `eslint`                          | `^9.39.1`       | dev  | @pixflare/tooling                                        |
| `eslint-plugin-import`            | `^2.32.0`       | prod | @pixflare/tooling                                        |
| `eslint-plugin-security`          | `^3.0.1`        | prod | @pixflare/tooling                                        |
| `eslint-plugin-svelte`            | `^2.46.1`       | prod | @pixflare/tooling                                        |
| `exifreader`                      | `^4.32.0`       | prod | @pixflare/frontend                                       |
| `globals`                         | `^15.15.0`      | dev  | @pixflare/tooling                                        |
| `gray-matter`                     | `^4.0.3`        | dev  |                                                          |
| `hono`                            | `^4.11.9`       | prod | @pixflare/api                                            |
| `image-js`                        | `^1.1.0`        | prod | @pixflare/frontend                                       |
| `jszip`                           | `^3.10.1`       | prod | @pixflare/frontend                                       |
| `kysely`                          | `^0.28.8`       | prod | @pixflare/api                                            |
| `kysely-d1`                       | `^0.4.0`        | prod | @pixflare/api                                            |
| `lucide-svelte`                   | `^0.552.0`      | prod | @pixflare/frontend                                       |
| `postcss`                         | `^8.4.49`       | dev  |                                                          |
| `prettier`                        | `^3.4.2`        | prod | @pixflare/tooling                                        |
| `prettier-plugin-svelte`          | `^3.3.2`        | prod | @pixflare/tooling                                        |
| `sharp`                           | `^0.33.5`       | prod | @pixflare/e2e-tests                                      |
| `stripe`                          | `^20.3.1`       | prod | @pixflare/api                                            |
| `svelte`                          | `^5.50.0`       | dev  |                                                          |
| `svelte-check`                    | `^4.0.8`        | dev  |                                                          |
| `svelte-virtual`                  | `^0.6.3`        | prod | @pixflare/frontend                                       |
| `tailwindcss`                     | `^4.1.16`       | dev  |                                                          |
| `topojson-client`                 | `^3.1.0`        | prod | @pixflare/frontend                                       |
| `tslib`                           | `^2.8.1`        | prod | @pixflare/frontend                                       |
| `tsx`                             | `^4.20.6`       | dev  |                                                          |
| `typescript`                      | `^5.7.2`        | dev  | @pixflare/docs, @pixflare/gateway, @pixflare/tooling     |
| `typescript-eslint`               | `^8.49.0`       | dev  | @pixflare/tooling                                        |
| `vite`                            | `^6.4.1`        | dev  |                                                          |
| `vite-plugin-pwa`                 | `^1.2.0`        | dev  | @pixflare/frontend                                       |
| `vitepress`                       | `^1.6.4`        | dev  |                                                          |
| `vitest`                          | `^2.1.8`        | dev  |                                                          |
| `workbox-window`                  | `^7.4.0`        | dev  |                                                          |
| `wrangler`                        | `^4.63.0`       | dev  | @pixflare/api, @pixflare/database, @pixflare/docs...     |
| `zod`                             | `^4.1.12`       | prod | @pixflare/api                                            |

## Engine Requirements

| Engine | Version    |
| ------ | ---------- |
| node   | `>=20.0.0` |
| pnpm   | `>=9.0.0`  |

---

**Source:** All `package.json` files in the workspace
