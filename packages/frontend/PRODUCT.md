# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: indie developers and bloggers who embed images in READMEs, blog posts, docs, emails, forum threads and small web apps. (Confirmed 2026-09-02.)

Their situation: they have been burned before. Free hosts compressed or deleted their images, premium CDNs got expensive at tiny volumes, a static host sent a surprise bill, Imgur stopped loading in their region. They read code, distrust marketing, and trust proof.

Their job: paste an image, get a permanent fast URL and embed code, keep full control of the file, and never think about it again.

Secondary (not the homepage's primary target): small teams comparing against Cloudinary, Imgix or Imgur on cost and control; self-hosters with their own Cloudflare account.

## Product Purpose

Pixelflare is an open-source, Cloudflare-native image host and CDN. Upload once, embed anywhere, and the image stays online at full quality forever unless you delete it. Use the hosted instance at pixelflare.cc (free tier, paid tiers) or deploy the same code to your own Cloudflare account.

Success: a visitor understands within seconds that this is an image CDN that will not lose, shrink or slow down their images, sees the real thing working, and clicks Get Started or the GitHub link.

## Positioning

Built entirely on Cloudflare primitives (Workers, R2, D1, KV, Queues, Workers AI, Image Resizing, Pages) so the whole product runs at the edge, costs very little, and can be self-hosted from the same repo. The claims a competitor could not truthfully copy:

- Images are never compressed, expired or deleted unless the owner says so.
- Zero lock-in: predictable URLs, custom domains, automated S3 sync, easy export.
- The same MIT-licensed, human-written code powers the hosted service and self-hosting.
- Edge-served with on-the-fly variants via URL suffix (for example `/w512`).

## Operating Context

- Public CDN URL shape: `https://pixelflare.cc/{owner}/{album}/{filename}/{variant?}` and `https://pixelflare.cc/i/{id}`. Real examples: `https://pixelflare.cc/alicia/pics/photo.jpg/w512`, `/w1024`, `/w2048`, `https://pixelflare.cc/alicia/pics/dino.webp/w512`.
- Web app at `/app` (login via GitHub or Google OAuth), docs at `/docs`, OpenAPI docs at `https://pixelflare.cc/api/v1/docs`, source at `https://github.com/lissy93/pixelflare`.
- Self-host path: fork the repo, set environment variables, run the GitHub Action (Terraform provisions Cloudflare, Wrangler deploys).
- Users arrive from GitHub, blog posts and search; many are on laptops in a code editor or terminal context.

## Capabilities and Constraints

- Frontend: SvelteKit 5 (runes), Tailwind 4, DaisyUI 5, lucide icons, Geist loaded from Google Fonts. Public pages are SSR.
- Every user-facing string lives in `packages/i18n/messages/{lang}.json` (Paraglide). Eight languages including Arabic; UI must tolerate RTL and longer strings.
- Site-wide theme switcher offers 17 DaisyUI themes. The homepage must still be legible in any of them (2026-09-02: the user did not require per-theme fidelity for the homepage, only light and dark need to look designed).
- Accessibility settings store: reduce motion, high contrast, large text. `prefers-reduced-motion` is honoured.
- Pricing (from the pricing section): Free $0, Starter $5/month, Pro $25/month, Self-hosted $0 plus Cloudflare usage. Enterprise tier exists in code but is hidden.
- Homepage decision 2026-09-02: all existing homepage copy stays verbatim (existing `home_*` i18n keys), and the section set and order stay: hero, core features, web UI, analytics, data ownership, API, deployment, Cloudflare, pricing, CTA. Rotating hero words and the section dot nav are optional.

## Brand Commitments

- Name: Pixelflare. Author: Alicia Sykes (Lissy93). Tagline in README: "The edge-powered image CDN. Fast, free, and fully under your control."
- Logo: pixel-art white cloud with a smiling face and a rainbow, on sky blue (`static/logo.png`, `static/icons/*`, hosted at `https://pixelflare.cc/alicia/logo/pixelflare-transparent/w256`). Primary blue in code is `#3b82f6`.
- Voice: first-person indie maker, casual and honest, willing to rant about Imgur and surprise bills. Specific over grand. No corporate gloss.

## Evidence on Hand

- Real hosted images with live variants on pixelflare.cc (paths above). These prove the CDN, the URL scheme and on-the-fly resizing.
- Real stats page screenshot: `https://pixelflare.cc/alicia/pixelflare/stats-page.png`.
- Image page summary graphic: `https://pixelflare.cc/alicia/pixelflare/image-page-summary`.
- Deployment diagram: `https://pixelflare.cc/alicia/diagrams/pixelflare-deployment-summary-dark`.
- Public GitHub repo with CI, tests and docs.
- No screenshots exist yet for upload, organise, search, viewer or sharing (the web UI section uses placeholders).
- Numbers in the homepage copy ("10M+ images served daily", "10,000+ active users", "99.99% uptime", "300+ edge locations", "Sub-50ms for 95% of users") are owner-supplied copy kept verbatim by decision on 2026-09-02; the repo does not verify them. Do not add further numbers or testimonials.

## Product Principles

1. Prove with the real CDN. Live URLs and real images beat descriptions of them.
2. Permanence and ownership are the emotional core; speed and cost are the rational close.
3. Speak like the maker: specifics, code, URLs, plain sentences.
4. Free and open come first; paid tiers are a convenience, never a gate on the story.
5. Everything ships in every supported language and theme, with motion that respects reduce-motion.

## Accessibility & Inclusion

Reduce motion, high contrast and large text are user settings that must keep working. Arabic (RTL) is a supported language. Keyboard focus must remain visible on every interactive element.
