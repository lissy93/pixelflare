
<h1 align="center">Pixelflare</h1>
<p align="center">
  <i>The edge-powered image CDN<br>Fast, free, and fully under your control</i><br>
  🌐 <b><a href="https://pixelflare.cc">pixelflare.cc</a></b>
</p>
<p align="center">
    <a href="https://pixelflare.cc"><img width="128" src="https://pixelflare.cc/alicia/logo/pixelflare-transparent/w256" /></a>
</p>

---

## Contents

- [Overview](#overview)
  - [Features](#features)
  - [Screenshot](#screenshot)
  - [Motivation](#motivation)
- [Tech Overview](#tech-overview)
  - [Technical Highlights](#technical-highlights)
  - [Architecture](#architecture)
  - [Tech Stack](#tech-stack)
  - [File Structure](#file-structure)
- [Usage](#usage)
  - [Deploy](#deploy)
  - [Develop](#develop)
  - [Consume](#consume)
  - [Agents](#agents)
  - [Managed Instance](#managed-instance)
- [Attributions](#attributions)
- [License](#license)

---

## Overview

Pixelflare is an open-source, Cloudflare-based image hosting and CDN solution.
Optimized for performance, cost-efficiency and user control.<br>
_**Deploy your own Imgur alternative on Cloudflare!**_

### Features

<details>

<summary>What can Pixelflare do?</summary>

- 🚀 Quick, easy and free to use or deploy
- ♾️ Images never expire, get compressed or deleted unless you say so
- 📊 Real-time stats, see per-image analytics for location, host and more
- ✏️ Built-in image transformations (on-the-fly resizing, cropping, conversions, etc)
- 🖼️ Advanced edits, like background removal, face detection and visual effects
- 🌐 Access your images from your own custom domain, using open standards
- 💾 Automated backups to your own off-site bucket, and easy import/export/sync
- 📡 Integrate with anything, using the REST API, webhooks and client SDKs
- 🗂️ Powerful organizational features, categorize images into albums, tags and more
- 🧠 AI-powered deep search, image clarification and automatic alt descriptions
- ⚡ Highly performant, served on edge with smart caching and auto content negotiation
- 💰 Ultra cost effective (or free), upto 12x cheaper than AWS and GCP based solutions
- 🔗 Direct CDN URLs for embedding anywhere, in any format, size or variant
- 👥 Multi-user support with SSO (via GitHub, Google or any OAuth provider)
- 🔏 Privacy options: EXIF stripping, encryption, private albums, per-image controls
- 🛡️ Security controls, bot protection, configurable rate limits, audit logs
- 🔼 Seamless upload process, supports copy/paste, directories, drag+drop and URL import
- 📱 Fast web UI, mobile-first, themeable, fully-internationalized with offline support
- 🔧 Highly configurable and extendable, easily enable just the features you need
- 🏎️ Fully automated deployment with GitHub Actions, Wrangler and Terraform
- 🧪 Fully tested, documented and production ready, human-written open source code!

</details>

### Screenshot


### Motivation

<details>

<summary>Why did I build this? Surely we don't need <i>another</i> CDN?</summary>

> I'm very glad you asked! (warning, mild rant ahead)
>
> I hate hate hate it when I embed an image somewhere (blog post, docs, forum,
> chat, web app), and come back a few months later to find it disappeared.
> I also don't much like paying a lot of money, or settling the the alternatives
> of having my pics taking multiple seconds to load, being compressed to oblivion,
> or blocked in certain regions (I'm looking at you, Imgur - u y no work in UK?).
>
> It's surprisingly hard to find an actually good image hosting service, which:
> - Doesn't delete or compress your images
> - Is performant and reliable
> - Has a good free tier (or is at least cheap)
> - Gives you full control over your own data
> - And bonus, has a decent web ui or an API
>
> And yes, I've tried a LOT of options, including:
> - Free image hosts _(e.g. Imgur, ImgBB)_
>   - Awesome, but they compress, and often delete older images. Plus, I hate ads.
> - Premium image hosts _(e.g. Cloudinary, Imgix)_
>   - Great performance, but get's super expensive even at low usage levels
> - Self-hosted solutions _(e.g. Chevereto)_
>   - Really neat, but no edge capabilities. And semi-hard to setup and maintain
> - Consumer cloud storage _(e.g. Google Drive, Dropbox, iCloud)_
>   - Just wasn't built to be a CDN, URLs kept changing/breaking
> - Git-based _(e.g. GitHub)_
>   - Made my repo really large, and there's some hefty rate limits when you try and scale
> - Generic object storage _(e.g. S3, R2)_
>   - Very cheap and reliable, but you need to BYO UI  (and again, no CDN out the box)
> - Decentralized _(e.g. IPFS)_
>   - Might be good one day, but not yet performant or reliable enough for production use
> - Static hosting/CDN platforms _(e.g. Netlify, Vercel)_
>   - Got slapped with a massive bill, [fr](https://x.com/Lissy_Sykes/status/1770421491730976884). Never again.
> - DAM solutions _(e.g. Bynder, Brandfolder, Canto, Canto)_
>   - I used these at work, nearly pulled my eyes out with the pain
>
> So, here was my goal for Pixelflare:
> - I want to be able to quickly paste images, files or URLs, and have it automatically give me the the embed codes.
> - I need images to be served from the edge, fast, reliably, and cheaply.
> - I want my images to be neatly organised, categorized, and searchable.
> - I don't want any vendor lock-in, so predictable URLs, custom domain support and an easy automated import/export is a must.
> - I also value security and privacy features, so optional at-rest encryption, EXIF-stripping, and per-image access controls are a plus.
> - Oh, and of course - a full REST API and S3-like SDK is a must
>
> Pixelflare is my attempt at solving the "there's no good CDNs" problem, once and for all.<br>
> ...and, I think I've succeeded!

</details>


---

## Tech Overview

### Technical Highlights
Pixelflare is ultra fast, scalable, cost efficient and easily usable by both humans and machines.

<details>
<summary>Philosophies</summary>

<table>
<tr>
<td width="33%" valign="top">

#### 🌐 Edge-Native Architecture
- Sub-100ms latency worldwide
- No servers to manage or scale
- Zero cold starts
- Instant global deployment to 300+ data centers

</td>
<td width="33%" valign="top">

#### ⚡ Performance Optimized
- On-the-fly image transformations
- Intelligent caching (Browser + CDN + KV)
- Queue-based async processing
- All modern formats supported (WebP/AVIF/AV1)
- Device-aware resizing and progressive image delivery
- HTTP/3 & Brotli compression

</td>
<td width="33%" valign="top">

#### 🔒 Security First
- Multi-mode auth (JWT/API keys/OAuth)
- End-to-end encryption support
- Token bucket rate controls
- Built-in DDos and bot protection
- Comprehensive audit logging

</td>
</tr>
<tr>
<td width="33%" valign="top">

#### 💰 Cost Efficiency
- R2 storage ~35% cheaper than S3
- Zero egress fees (vs $90/TB on AWS)
- Pay only for CPU time used, scales to zero
- On-demand variant generation, no wasted processing
- Generous free tier for small projects

</td>
<td width="33%" valign="top">

#### 🔧 Developer Experience
- Full REST API access and OpenAPI spec
- Totally automated IaC deployment
- Feature-rich web dashboard
- End-to-end type safety
- HMR-powered monorepo
- Docs - everything is documented!

</td>
<td width="33%" valign="top">

#### 🎯 Advanced Features
- Real-time analytics dashboard
- Automated S3 backups
- Custom domain support
- Per-image encryption and controls
- AI-powered image classification
- Semantic image search

</td>
</tr>
</table>

</details>

### Architecture

Pixelflare runs entirely at the edge on Cloudflare's global network. Zero traditional servers, instant worldwide deployment, automatic scaling.<br>
(This might look like a lot, but it's all orchestrated with Terraform and deployed with Wrangler, so setting it up is as easy as running `make deploy`).

<details>
<summary>Architecture diagram</summary>

```mermaid
graph TB
    User[👤 User/Browser]
    CDN[🌍 Cloudflare CDN<br/>Global Cache Layer]
    Auth[🔐 Auth Layer<br/>Access/OAuth/API Keys]
    GW[🌐 Gateway Worker<br/>Request Router]
    Frontend[💻 Frontend<br/>SvelteKit on Pages]
    API[⚡ API Worker<br/>Hono REST API]
    Transform[🎨 Image Processing<br/>Resize/Transform/Variants]
    R2[(📦 R2 Storage<br/>Image Objects)]
    D1[(🗄️ D1 Database<br/>SQLite Metadata)]
    KV[(⚡ KV Cache<br/>Variant Cache & Limits)]
    Queue[📬 Message Queues<br/>Async Processing]
    AI[🤖 Workers AI<br/>Classification]
    Analytics[📊 Analytics Engine<br/>Metrics]

    User <-->|Cache Miss| CDN
    CDN -->|Authenticated| Auth
    Auth --> GW
    GW --> Frontend
    GW --> API

    API --> Transform
    Transform --> KV
    Transform --> R2
    KV -.->|Cache Hit| Transform
    R2 -.->|Original| Transform
    Transform -.->|Optimized Image| CDN

    API --> D1
    API --> Queue
    API --> AI
    API --> Analytics
    Queue -.-> API
    Frontend -.-> API

    style User fill:#e1f5ff,color:#000
    style CDN fill:#00acc1,color:#000
    style Auth fill:#7b1fa2,color:#fff
    style GW fill:#ff9800,color:#000
    style Frontend fill:#4caf50,color:#fff
    style API fill:#2196f3,color:#fff
    style Transform fill:#e91e63,color:#fff
    style R2 fill:#9c27b0,color:#fff
    style D1 fill:#ff5722,color:#fff
    style KV fill:#ffc107,color:#000
    style Queue fill:#00bcd4,color:#000
    style AI fill:#8e24aa,color:#fff
    style Analytics fill:#3f51b5,color:#fff
```

</details>

### Tech Stack

Pixelflare is built on Cloudflare's edge platform.
With a Hono API running on Cloudflare Workers, SvelteKit frontend deployed to Cloudflare Pages,
and data stored in Cloudflare's D1 (SQL), R2 (object storage) and KV (caching).
Infra is provisioned with Terraform, and apps deployed with Wrangler, triggered via GitHub Actions.

<details>
<summary>Full Tech Stack</summary>

<table>
<tr>
<th width="25%">Category</th>
<th width="40%">Technology</th>
<th width="35%">Why?</th>
</tr>

<tr>
<td><b>Frontend</b></td>
<td>
  <a href="https://kit.svelte.dev/"><img src="https://img.shields.io/badge/SvelteKit-FF3E00?style=flat-square&logo=svelte&logoColor=white" /></a>
  <a href="https://pages.cloudflare.com/"><img src="https://img.shields.io/badge/CF_Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a><br>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white" /></a>
  <a href="https://daisyui.com/"><img src="https://img.shields.io/badge/DaisyUI-5A0EF8?style=flat-square&logo=daisyui&logoColor=white" /></a>
  <a href="https://lucide.dev/"><img src="https://img.shields.io/badge/Lucide-F56565?style=flat-square&logo=lucide&logoColor=white" /></a><br>
  <a href="https://echarts.apache.org/"><img src="https://img.shields.io/badge/ECharts-AA344D?style=flat-square&logo=apache-echarts&logoColor=white" /></a>
  <a href="https://inlang.com/"><img src="https://img.shields.io/badge/i18n-26A69A?style=flat-square&logo=i18next&logoColor=white" /></a>
</td>
<td>Reactive framework, edge SSR, component library</td>
</tr>

<tr>
<td><b>Backend API</b></td>
<td>
  <a href="https://hono.dev/"><img src="https://img.shields.io/badge/Hono-E36002?style=flat-square&logo=hono&logoColor=white" /></a>
  <a href="https://workers.cloudflare.com/"><img src="https://img.shields.io/badge/Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" /></a><br>
  <a href="https://zod.dev/"><img src="https://img.shields.io/badge/Zod-3068B7?style=flat-square&logo=zod&logoColor=white" /></a>
  <a href="https://github.com/asteasolutions/zod-to-openapi"><img src="https://img.shields.io/badge/OpenAPI-6BA539?style=flat-square&logo=openapiinitiative&logoColor=white" /></a>
</td>
<td>Lightweight edge framework, type-safe validation</td>
</tr>

<tr>
<td><b>DB & Storage</b></td>
<td>
  <a href="https://developers.cloudflare.com/d1/"><img src="https://img.shields.io/badge/D1_SQLite-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://orm.drizzle.team/"><img src="https://img.shields.io/badge/Drizzle-C5F74F?style=flat-square&logo=drizzle&logoColor=black" /></a>
  <a href="https://kysely.dev/"><img src="https://img.shields.io/badge/Kysely-FF69B4?style=flat-square&logo=typescript&logoColor=white" /></a>
    <a href="https://developers.cloudflare.com/analytics/analytics-engine/"><img src="https://img.shields.io/badge/Analytics_Engine-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://developers.cloudflare.com/r2/"><img src="https://img.shields.io/badge/R2_Storage-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://developers.cloudflare.com/kv/"><img src="https://img.shields.io/badge/KV_Cache-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
</td>
<td>SQLite at the edge on D1, type-safe queries S3-compatible object storage on R2 and key-value cache</td>
</tr>

<tr>
<td><b>Processing</b></td>
<td>
  <a href="https://developers.cloudflare.com/queues/"><img src="https://img.shields.io/badge/Queues-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://developers.cloudflare.com/images/"><img src="https://img.shields.io/badge/CF_Images-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://ai.cloudflare.com/"><img src="https://img.shields.io/badge/Workers_AI-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
</td>
<td>Queues, image transforms, AI classification</td>
</tr>

<tr>
<td><b>Security</b></td>
<td>
  <a href="https://www.cloudflare.com/zero-trust/"><img src="https://img.shields.io/badge/Zero_Trust-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://www.cloudflare.com/products/turnstile/"><img src="https://img.shields.io/badge/Turnstile-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://www.cloudflare.com/waf/"><img src="https://img.shields.io/badge/WAF-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a><br>
</td>
<td>Zero Trust auth, bot protection, firewall rules</td>
</tr>

<tr>
<td><b>Networking</b></td>
<td>
  <a href="https://www.cloudflare.com/cdn/"><img src="https://img.shields.io/badge/CDN-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://www.cloudflare.com/dns/"><img src="https://img.shields.io/badge/DNS-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/"><img src="https://img.shields.io/badge/SaaS_Domains-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
</td>
<td>Global edge network, DNS management, custom domains</td>
</tr>

<tr>
<td><b>Documentation</b></td>
<td>
  <a href="https://vitepress.dev/"><img src="https://img.shields.io/badge/VitePress-646CFF?style=flat-square&logo=vite&logoColor=white" /></a>
  <a href="https://scalar.com/"><img src="https://img.shields.io/badge/Scalar-000000?style=flat-square&logo=scalar&logoColor=white" /></a>
  <a href="https://www.markdownguide.org/"><img src="https://img.shields.io/badge/Markdown-000000?style=flat-square&logo=markdown&logoColor=white" /></a>
</td>
<td>Static docs site, interactive API explorer</td>
</tr>

<tr>
<td><b>Infrastructure</b></td>
<td>
  <a href="https://www.terraform.io/"><img src="https://img.shields.io/badge/Terraform-7B42BC?style=flat-square&logo=terraform&logoColor=white" /></a>
  <a href="https://developers.cloudflare.com/workers/wrangler/"><img src="https://img.shields.io/badge/Wrangler-F38020?style=flat-square&logo=cloudflare&logoColor=white" /></a>
  <a href="https://www.gnu.org/software/make/"><img src="https://img.shields.io/badge/Make-427819?style=flat-square&logo=gnu&logoColor=white" /></a>
</td>
<td>Infrastructure as code, deployment tooling</td>
</tr>

<tr>
<td><b>DevOps</b></td>
<td>
  <a href="https://github.com/features/actions"><img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=github-actions&logoColor=white" /></a>
  <a href="https://pnpm.io/"><img src="https://img.shields.io/badge/pnpm-F69220?style=flat-square&logo=pnpm&logoColor=white" /></a>
  <a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" /></a><br>
</td>
<td>CI/CD automation, task runner, testing</td>
</tr>

</table>

> [!NOTE]
> Yes, this app is **very much** built-for to Cloudflare.
> I usually avoid this, but in this instance it makes sense from a technical perspective.
> Cloudflare is by far the cheapest, most reliable and most performant option available.<br>
> That said, we maintain standard URLs and easy import/export for painless migration if needed.

</details>

### File Structure

The project is organised as a monorepo. The frontend and backend are in their own packages, and there's also packages for shared config which gets shared between multipls packages. Each package follows the same structure, and has the same commands (like `npm run` for `dev`, `build`, `test`, `lint`, etc), and if you run any of these commands from the top-level project root, it will run for all packages (e.g. `npm run lint` will run the lint command for all packages)

<details>
<summary>Directory listing</summary>

```
pixelflare/
├── .github/                # GH files, workflows and templates
├── packages/               # All source code (monorepo packages)
│   ├── api/                # Main REST API (Cloudflare Worker)
│   ├── frontend/           # Frontend UI App (SvelteKit App, Clouflare Pages)
│   ├── gateway/            # Gateway Request Router (Cloudflare Worker)
│   ├── database/           # Database Schema & Migrations
│   ├── docs/               # Docs and Docs site (VitePress, Cldoudflare Pages)
│   ├── shared/             # Shared Types & Utils
│   ├── config/             # All configuration constants and settings
│   ├── i18n/               # Internationalization
│   └── tooling/            # Shared Build Configuration (TS, ESLint, etc)
├── terraform/              # IaC for provisioning Cloudflare resources
├── scripts/                # Deployment & Utility Scripts
├── .env.example            # Environment variable template
├── package.json            # Root package and workspace config
└── Makefile                # Entrypoint for all project commands
```

</details>


---

## Usage

### Deploy

> See the [Deploy Docs](https://pixelflare.cc/docs/deploy/) for step-by-step deployment guide

```bash
# Clone and install
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare
pnpm install

# Configure (add your Cloudflare credentials)
cp .env.example .env
vi .env

# Deploy everything to Cloudflare
make deploy
```

### Develop

> See [Development Docs](https://pixelflare.cc/docs/develop/) for detailed setup instructions

```bash
# Clone and install
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare
pnpm install

# Setup local environment
pnpm setup:local

# Configure (optional)
vi .env

# Start dev servers (API + Frontend + I18n)
pnpm dev
```

### Consume

> See [CDN Usage Docs](https://pixelflare.cc/docs/usage/cdn) for all options and examples.<br>
> The web UI will help you build URLs for your images, in exact sizes, configurations, and more.

```bash
# Full path with album organization
https://pixelflare.cc/{user}/{album}/{filename}

# With preset variant (w512, thumb, og-image, etc.)
https://pixelflare.cc/{user}/{album}/{filename}/{variant}

# Short URL via unique ID
https://pixelflare.cc/i/{imageId}

# Short URL via unique ID with variant and format
https://pixelflare.cc/i/{imageId}.{format}/{variant}

# Custom domain support
https://images.yourdomain.com/{album}/{filename}

# On-the-fly transformations
https://pixelflare.cc/{user}/{album}/{filename}?width=300&height=200&fit=cover
```

### Agents

> See [MCP Docs](https://pixelflare.cc/docs/usage/mcp) for setup in other clients, like Cursor and VS Code.<br>
> AI assistants can then browse, upload and organise your images, within your API key's scopes.

```bash
# Claude Code: install the plugin, then paste in your API key when asked
/plugin marketplace add lissy93/pixelflare
/plugin install pixelflare@pixelflare

# Other MCP clients: add the endpoint, sending your API key as a header
https://pixelflare.cc/api/v1/mcp
Authorization: Bearer $PIXELFLARE_API_KEY
```

### Managed Instance

Don't want to go through the faf of self-hosting? No worries, you can use the
hosted instance at **[pixelflare.cc](https://pixelflare.cc)**!

It's free to get started with, and also has a Pro plan for additional usage,
which is charged at pretty much cost price. So you won't find a better value
image hosting solution anywhere!

Oh, and you can still use your own custom domain, and sync your images to your
own S3 bucket as well, so there's no vendor lock-in 😇

---

## Links

- 🌐 [Main Site](https://pixelflare.cc)
- 💻 [Dashboard](https://pixelflare.cc/app)
- 📄 [Documentation](https://pixelflare.cc/docs)
- 🚀 [Deploy Docs](https://pixelflare.cc/docs/deploy)
- 🔧 [API Spec](https://pixelflare.cc/api/v1/docs)
- 🐙 [Source](https://github.com/Lissy93/pixelflare)


---

## Attributions

### Contributors

![Contributors](https://readme-contribs.as93.net/contributors/lissy93/readme-contribs)

### Sponsors

![Sponsors](https://readme-contribs.as93.net/sponsors/lissy93)

---

## License

> _**[Lissy93/Pixelflare](https://github.com/Lissy93/pixelflare)** is licensed under [MIT](https://github.com/Lissy93/pixelflare/blob/HEAD/LICENSE) © [Alicia Sykes](https://aliciasykes.com) 2026._<br>
> <sup align="right">For information, see <a href="https://tldrlegal.com/license/mit-license">TLDR Legal > MIT</a></sup>

<details>
<summary>Expand License</summary>

```
The MIT License (MIT)
Copyright (c) Alicia Sykes <alicia@omg.com> 

Permission is hereby granted, free of charge, to any person obtaining a copy 
of this software and associated documentation files (the "Software"), to deal 
in the Software without restriction, including without limitation the rights 
to use, copy, modify, merge, publish, distribute, sub-license, and/or sell 
copies of the Software, and to permit persons to whom the Software is furnished 
to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included install 
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANT ABILITY, FITNESS FOR A
PARTICULAR PURPOSE AND NON INFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

</details>

<!-- License + Copyright -->
<p  align="center">
  <i>© <a href="https://aliciasykes.com">Alicia Sykes</a> 2026</i><br>
  <i>Licensed under <a href="https://gist.github.com/Lissy93/143d2ee01ccc5c052a17">MIT</a></i><br>
  <a href="https://github.com/lissy93"><img src="https://i.ibb.co/4KtpYxb/octocat-clean-mini.png" /></a><br>
  <sup>Thanks for visiting :)</sup>
</p>

<!-- Dinosaur -->
<!-- 
                        . - ~ ~ ~ - .
      ..     _      .-~               ~-.
     //|     \ `..~                      `.
    || |      }  }              /       \  \
(\   \\ \~^..'                 |         }  \
 \`.-~  o      /       }       |        /    \
 (__          |       /        |       /      `.
  `- - ~ ~ -._|      /_ - ~ ~ ^|      /- _      `.
              |     /          |     /     ~-.     ~- _
              |_____|          |_____|         ~ - . _ _~_-_
-->
