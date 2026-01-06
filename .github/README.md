
<h1 align="center">Pixelflare</h1>
<p align="center">
  <i>The edge-powered image CDN<br>Fast, free, and fully under your control</i><br>
  🌐 <b><a href="https://pixelflare.cc">pixelflare.cc</a></b>
</p>
<p align="center">
  <a href="https://pixelflare.cc"><img width="128" src="https://pixelflare.cc/alicia/images/cloud.png" /></a>
</p>


## Features

Pixelflare is an open-source, Cloudflare-based image hosting and CDN solution.
Optimized for performance, cost-efficiency and user control.

> Deploy your own Imgur alternative on Cloudflare!

- 🚀 Quick, easy and free to deploy
- 🗂️ Image can be categorized and organised into albums and tags
- 🧠 AI-powered search, image clarification and alt descriptions
- 🎨 Built-in image transformations (on-the-fly resizing, cropping, etc)
- 🔗 Direct CDN URLs for embedding anywhere, in any format, size or variant
- ⚡ Highly performant (served on edge), and cost effective (or free)
- 💾 Automated backups and off-site imports, exports and syncing
- ♾️ Images never expire, get compressed or deleted unless you say so
- 👥 Multi-user support with SSO (via GitHub, Google or any OAuth provider)
- 🔏 Privacy options: EXIF stripping, private albums, per-image controls
- 📊 Stats, like image request counts, top referrers, popular images, cache stats
- 📱 Fast web UI, mobile-first, themeable, fully-internationalized with offline support
- 📡 Use programmatically via REST and GraphQL APIs or client SDKs
- 🛡️ Security controls, bot protection and configurable rate limits
- 🔧 Highly configurable, easily enable or disable just the features you want
- 🏎️ Automated CI/CD deployment via GitHub Actions, Wrangler and Terraform
- 🧪 Fully tested, documented and production ready!


## Motivation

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

Links:
- 🌐 [Main Site](https://pixelflare.cc)
- 💻 [Dashboard](https://pixelflare.cc/app)
- 📄 [Documentation](https://pixelflare.cc/docs)
- 🚀 [Deploy Docs](https://pixelflare.cc/docs/deploy)
- 🔧 [API Spec](https://pixelflare.cc/api/v1/docs)
- 🐙 [Source](https://github.com/Lissy93/pixelflare)


Pages:
- `/` - Homepage
- `/app` - Your dashboard (behind auth, if enabled)
- `/docs` - Documentation
- `/api` - API
- `/u/[user]` - User profile page (if user has public profile, albums and images setup)

CDN Image URLs:
- `/[user]/[album]/[filename]` - Image CDN URLs
- `/[user]/[album]/[filename]/[variant]` - Image CDN URLs with variant
- `/i/[id]` - Image CDN URLs via unique short id (again variants and params supported)
- `https://[custom-domain]/[album]/[filename]` - Custom domain support for CDN URLs
- `https://[custom-domain]/[id]` - Custom domain support for CDN URLs

From the UI, you can get embed codes for images, using a URL of your choice (custom domain, short URL, full path), and specifying variants or custom parameters to customize the image and it's size as needed.

Embedding Images
- Raw: `https://pixelflare.cc/[user]/[album]/[filename]` (replace with your domain if self-hosted)
- Preset Variant: `https://pixelflare.cc/[user]/[album]/[filename]/[variant]` - For variants, e.g. w512, thumb-square
- Custom Params: `https://pixelflare.cc/[user]/[album]/[filename]?width=300&height=200&fit=crop` - On-the-fly transformations via query params
- Short URL: `https://pixelflare.cc/i/[id]` - Unique short id access (variants and params also supported)


---

## Structure

```
infra/
packages/
  api/                       # Workers runtime (Hono)
  frontend/                  # UI app for Pages (SvelteKit)
  shared/                    # constants, types, utility fns
  migrations/                # D1 schema + drizzle migrations
.github
	README.md									 # You're looking at it ;)
	/workflows/           		 # Actions for deploy + migrate
wrangler.toml                # Config for deployment
```

---

### Tech Stack
We're using SvelteKit, Hono, Drizzle and.... Cloudflare.

> Yes, this app is **_very much_** vendor-locked to Cloudflare.<br>
> I usually avoid this, but in this instance the "expensive" part is the object storage, and I chose Cloudflare because of their low pricing and very generous free tier. And all the other CF services and components used here are basically free and/or easily swappable. That said, we do still have easy import/export and very standard URLs, to migrating to another platform shouldn't be hard.

- Frontend - Cloudflare Pages as a SvelteKit app
- Image storage - Cloudflare R2 object storage
- Image transformations - Cloudflare Images for common operations
- Caching and serving - Cloudflare CDN
- API - Cloudflare Workers running Hono app
- Metadata - Cloudflare D1 accessed via Drizzle ORM
- Authentication - Cloudflare Access Zero Trust with GitHub IdP
- Caching - Cloudflare KV for frequent/recent lookups and rate limit counting
- Analytics - Cloudflare Analytics engine for user-facing image request counts and stats
- Protection -  Cloudflare Turnstile on bulk upload, Cloudflare WAF rules for rate-limiting
- Deployment - Terraform for orchestration, with Wrangler for binding everything together
- Source and CI/CD - GitHub Actions for deploys and migrations

---

## Development

> See [Dev Docs](https://pixelflare.cc/docs/develop/) for detailed setup instructions

```bash
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare
pnpm install
pnpm setup:local
vi .env # (optionally) configure your environment
pnpm dev
```

Before commiting, please make sure that all tests and checks pass:

```bash
pnpm test
pnpm ci
```

---

## Usage: Managed

➡️ Visit [pixelflare.cc/app](https://pixelflare.cc/app) to create an account and start uploading images right away!

We got a free plan, which should cover everything you need for most use cases, and for additional features and higher usage paid plan starts from $5.

> [!NOTE]
> The hosted instance has some T&Cs. In summary:
> - We disallow NSFW content (nothing adult, violent, hateful, illegal, etc)
> - We accept take-down requests (for valid reasons)
> - We reserve the right to suspend abusive accounts (we'll warn first)<br>

If any of that bothers you, keep reading for self-hosting options...

---

## Usage: Self-Hosted

### Option 1: Easy Cloudflare Deploy

Deployment is done via Terraform (to provision the infra), Wrangler (to deploy the code), and some Bash scripts (to glue it all together).<br>
All you need to do is get an API key, set some env vars, and run `make deploy`.

➡️ See the [Automated Deploy Docs](https://pixelflare.cc/docs/deploy/)

```bash
# Step 0: Follow the dev instructions (above) to clone and setup repo
# Step 1: Add your environment variables
vi .env
# Step 2: Deploy everything to Cloudflare
make deploy
```

> [!TIP]
> This is the recommended approach, it's quick, reliable, easy and supports all features and high-availability

### Option 2: Manual Cloudflare Deployment

You can manually setup, configure and deploy Pixelflare via the Cloudflare UI

➡️ See the [Manual Deploy Docs](https://pixelflare.cc/docs/deploy/manual)

> [!WARNING]
> This process is quite long and involved


### Option 3: Docker

Pixelflare can also be deployed locally or to any generic cloud provider using Docker containers.

➡️ See the [Docker Deploy Docs](https://pixelflare.cc/docs/deploy/docker)

> [!WARNING]
> This is less reccomended, as it slightly defeats the objective of having a high-availability, edge-powered CDN. But you do you!

---

## Configuring
Once your instance is up and running, you can configure additional settings and enable features, via environmental variables.
These are documented in the [env var docs](https://pixelflare.cc/docs/deploy/reference/environment-variables).

For guides on enabling and setting up specific features, see the relevant docs:
- Authentication
- Custom Domains
- Image Variants
- Webhooks
- Rate Limiting
- Analytics
- Backups
- Imports/Exports
- API Access
