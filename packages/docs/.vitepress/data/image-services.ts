// image-services.ts

import type { ServiceMetricEntry } from './image-metrics';

export type ServiceCategory =
  | 'pixelflare'
  | 'free-image-host'
  | 'premium-image-cdn'
  | 'dam'
  | 'self-hosted'
  | 'cloud-storage'
  | 'git-hosting'
  | 'object-storage'
  | 'decentralized'
  | 'static-hosting'
  | 'open-source-photo-management';

export interface Service {
  id: string; // slug
  name: string;
  url: string;
  shortDescription: string;
  category: ServiceCategory;
  description: string;
  pros: string[];
  cons: string[];
  metrics: ServiceMetricEntry[];
}

export const services: Service[] = [
  // ---------------- PixelFlare ----------------
  {
    id: 'pixelflare',
    name: 'PixelFlare',
    url: 'https://example.com/pixelflare',
    shortDescription:
      'Open-source, Cloudflare-based image hosting and CDN with albums, AI search, and APIs.',
    category: 'pixelflare',
    description:
      'Deploy to Cloudflare (Workers/R2/D1) and use predictable CDN URLs for fast, edge-served images with organization, AI search, and APIs.',
    pros: [
      'Runs on Cloudflare edge',
      'Open-source and self-controlled',
      'Albums, tags, AI search',
      'REST & GraphQL APIs',
      'No silent compression or expiry',
    ],
    cons: [
      'Depends on Cloudflare platform',
      'Docker-native self-host story still evolving',
    ],
    metrics: [
      { metric: 'cost',             value: 4,   note: 'Cloudflare free/low-cost tiers' },
      { metric: 'performance',      value: 4,   note: 'Edge-served globally' },
      { metric: 'imagesDontExpire', value: true, note: 'Persist until explicitly deleted' },
      { metric: 'imagesDontCompress', value: true, note: 'Originals not recompressed by default' },
      { metric: 'noVendorLockIn',   value: true, note: 'Predictable URLs plus import/export and backups' },
      { metric: 'quickAdFreeUI',    value: 4,   note: 'Fast, focused, ad-free dashboard' },
      { metric: 'scalability',      value: 4,   note: 'Scales with Workers and object storage' },
      { metric: 'organization',     value: 4,   note: 'Albums, tags, metadata, AI search' },
      { metric: 'api',              value: true, note: 'REST, GraphQL, client SDKs' },
      { metric: 'stats',            value: true, note: 'Per-image stats, referrers, cache metrics' },
      { metric: 'transforms',       value: true, note: 'On-the-fly resize/crop/format via URL' },
      { metric: 'privacyControls',  value: 4,   note: 'Private albums, per-image controls, EXIF stripping' },
      { metric: 'selfHostDocker',   value: null, note: 'Cloudflare-first runtime; Docker wrappers possible' },
      { metric: 'encryptionAtRest', value: true, note: 'Backed by encrypted object storage (e.g. R2)' },
    ],
  },

  // ---------------- Imgur ----------------
  {
    id: 'imgur',
    name: 'Imgur',
    url: 'https://imgur.com/',
    shortDescription: 'Ad-supported consumer image host with sharing and embeds.',
    category: 'free-image-host',
    description:
      'Upload images via web or API and use the provided URLs as embeds; mainly for social sharing and memes.',
    pros: [
      'Very easy to use',
      'Huge ecosystem and familiarity',
      'Public API for uploads and albums',
    ],
    cons: [
      'Lossy compression on larger images',
      'Images may be removed or hidden over time',
      'Ad-heavy consumer UI',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Free for typical usage; ad-supported' },
      { metric: 'performance',      value: 3, note: 'CDN-backed but not tuned as a pro CDN' },
      { metric: 'imagesDontExpire', value: false, note: 'Old/unused content can be removed or hidden' },
      { metric: 'imagesDontCompress', value: false, note: 'Large images are lossily compressed above thresholds' },
      { metric: 'noVendorLockIn',   value: false, note: 'Opaque URLs and ToS-driven lifecycle' },
      { metric: 'quickAdFreeUI',    value: 2, note: 'Fast but cluttered with ads and social features' },
      { metric: 'scalability',      value: 3, note: 'Scales fine but rate limits and ToS apply' },
      { metric: 'organization',     value: 2, note: 'Basic albums; not built for big structured libraries' },
      { metric: 'api',              value: true, note: 'REST API for uploads, albums, listings' },
      { metric: 'stats',            value: false, note: 'No serious per-image request analytics' },
      { metric: 'transforms',       value: false, note: 'Mostly static files; no real transform API' },
      { metric: 'privacyControls',  value: 2, note: 'Hidden images/albums but geared to public sharing' },
      { metric: 'selfHostDocker',   value: false, note: 'Closed SaaS; no self-host option' },
      { metric: 'encryptionAtRest', value: null, note: 'Likely encrypted internally; not a user-facing feature' },
    ],
  },

  // ---------------- ImgBB ----------------
  {
    id: 'imgbb',
    name: 'ImgBB',
    url: 'https://imgbb.com/',
    shortDescription: 'Simple free image host with direct links and an API.',
    category: 'free-image-host',
    description:
      'Upload images via web or API and get direct URLs for embedding in forums, chats, and sites.',
    pros: [
      'Very simple to use',
      'Direct linking support',
      'API available on paid tiers',
    ],
    cons: [
      'Ad-supported free UI',
      'Unclear long-term retention for free content',
      'No advanced organization features',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Free tier plus inexpensive Pro plans' },
      { metric: 'performance',      value: 3, note: 'Backed by CDN but not tuned as a pro pipeline' },
      { metric: 'imagesDontExpire', value: false, note: 'Retention subject to plan and ToS' },
      { metric: 'imagesDontCompress', value: false, note: 'Size limits and possible compression' },
      { metric: 'noVendorLockIn',   value: false, note: 'Opaque URLs and vendor-specific behavior' },
      { metric: 'quickAdFreeUI',    value: 2, note: 'Free UI has ads; Pro is cleaner' },
      { metric: 'scalability',      value: 3, note: 'OK for small/medium usage' },
      { metric: 'organization',     value: 2, note: 'Very basic; mainly uploads with links' },
      { metric: 'api',              value: true, note: 'Simple upload API' },
      { metric: 'stats',            value: false, note: 'No detailed request analytics' },
      { metric: 'transforms',       value: false, note: 'No on-the-fly transform API' },
      { metric: 'privacyControls',  value: 1, note: 'Primarily public embedding; limited privacy features' },
      { metric: 'selfHostDocker',   value: false, note: 'Hosted-only service' },
      { metric: 'encryptionAtRest', value: null, note: 'Not positioned as a security product' },
    ],
  },

  // ---------------- Cloudinary ----------------
  {
    id: 'cloudinary',
    name: 'Cloudinary',
    url: 'https://cloudinary.com/',
    shortDescription:
      'Developer-focused image & video platform with powerful transforms and CDN delivery.',
    category: 'premium-image-cdn',
    description:
      'Upload assets to Cloudinary, then use URL-based transformations and a global CDN to serve variants.',
    pros: [
      'Very powerful transformation API',
      'Good SDK ecosystem and tooling',
      'Built-in analytics and performance features',
    ],
    cons: [
      'Can get expensive as usage grows',
      'Complex billing and quotas',
      'More moving parts than simple object storage',
    ],
    metrics: [
      { metric: 'cost',             value: 1, note: 'Usage-based pricing that grows quickly' },
      { metric: 'performance',      value: 4, note: 'Global CDN tuned for media delivery' },
      { metric: 'imagesDontExpire', value: true, note: 'Persist while you pay and keep assets stored' },
      { metric: 'imagesDontCompress', value: true, note: 'You control quality and can preserve originals' },
      { metric: 'noVendorLockIn',   value: false, note: 'APIs and URLs are Cloudinary-specific' },
      { metric: 'quickAdFreeUI',    value: 3, note: 'Pro dashboard but not ultra-lightweight' },
      { metric: 'scalability',      value: 4, note: 'Designed for large-scale production workloads' },
      { metric: 'organization',     value: 3, note: 'Folders, tags, search; dev-centric rather than full DAM' },
      { metric: 'api',              value: true, note: 'Rich REST APIs and SDKs' },
      { metric: 'stats',            value: true, note: 'Usage and delivery analytics' },
      { metric: 'transforms',       value: true, note: 'Extensive URL-based transforms and variants' },
      { metric: 'privacyControls',  value: 3, note: 'Access control via auth, signed URLs, delivery types' },
      { metric: 'selfHostDocker',   value: false, note: 'Hosted SaaS only' },
      { metric: 'encryptionAtRest', value: true, note: 'Enterprise cloud platform with encryption at rest' },
    ],
  },

  // ---------------- Imgix ----------------
  {
    id: 'imgix',
    name: 'Imgix',
    url: 'https://www.imgix.com/',
    shortDescription:
      'On-demand image CDN with real-time transforms over your existing storage.',
    category: 'premium-image-cdn',
    description:
      'Point Imgix at your origin (S3, GCS, web folder), then use URL parameters for transforms and CDN delivery.',
    pros: [
      'Powerful URL-based transforms',
      'Can sit in front of existing storage',
      'Global CDN delivery',
    ],
    cons: [
      'Usage-based pricing to watch',
      'Ties you to Imgix-style URLs',
    ],
    metrics: [
      { metric: 'cost',             value: 1, note: 'Paid service with usage-based pricing' },
      { metric: 'performance',      value: 4, note: 'Global CDN optimized for images' },
      { metric: 'imagesDontExpire', value: true, note: 'Assets live as long as origin + account do' },
      { metric: 'imagesDontCompress', value: true, note: 'You control compression and origin storage' },
      { metric: 'noVendorLockIn',   value: false, note: 'URLs and features are Imgix-specific' },
      { metric: 'quickAdFreeUI',    value: 3, note: 'Clean, dev-focused console' },
      { metric: 'scalability',      value: 4, note: 'Engineered for large enterprise workloads' },
      { metric: 'organization',     value: 2, note: 'Relies on your origin; not a DAM/library' },
      { metric: 'api',              value: true, note: 'Rendering and management APIs' },
      { metric: 'stats',            value: true, note: 'Usage and performance metrics' },
      { metric: 'transforms',       value: true, note: 'Rich transformation via URL params' },
      { metric: 'privacyControls',  value: 3, note: 'Secured origins, signed URLs, access controls' },
      { metric: 'selfHostDocker',   value: false, note: 'SaaS only; no self-hosted engine' },
      { metric: 'encryptionAtRest', value: true, note: 'Runs on cloud infra with encryption at rest' },
    ],
  },

  // ---------------- Bynder (DAM) ----------------
  {
    id: 'bynder',
    name: 'Bynder',
    url: 'https://www.bynder.com/',
    shortDescription: 'Enterprise DAM platform for managing and distributing assets.',
    category: 'dam',
    description:
      'Centralize brand assets in a DAM with workflows, permissions, and CDN-backed delivery.',
    pros: [
      'Strong enterprise-grade organization and workflows',
      'Advanced permissions and governance',
      'Brand management features',
    ],
    cons: [
      'High cost compared to dev tools',
      'Steeper learning curve',
    ],
    metrics: [
      { metric: 'cost',             value: 1, note: 'Enterprise pricing' },
      { metric: 'performance',      value: 4, note: 'Backed by CDNs for enterprise delivery' },
      { metric: 'imagesDontExpire', value: true, note: 'Assets retained per org policy' },
      { metric: 'imagesDontCompress', value: true, note: 'Originals preserved; renditions controlled' },
      { metric: 'noVendorLockIn',   value: false, note: 'Significant process/data tie-in' },
      { metric: 'quickAdFreeUI',    value: 2, note: 'Rich but heavy enterprise UI' },
      { metric: 'scalability',      value: 4, note: 'Built for large orgs and libraries' },
      { metric: 'organization',     value: 4, note: 'Taxonomies, metadata, workflows, approvals' },
      { metric: 'api',              value: true, note: 'APIs and integrations for DAM data' },
      { metric: 'stats',            value: true, note: 'Usage and asset reporting' },
      { metric: 'transforms',       value: true, note: 'Renditions and variants via DAM/CDN' },
      { metric: 'privacyControls',  value: 4, note: 'Roles, permissions, access control' },
      { metric: 'selfHostDocker',   value: false, note: 'SaaS / enterprise managed' },
      { metric: 'encryptionAtRest', value: true, note: 'Enterprise-grade encryption at rest' },
    ],
  },

  // ---------------- Chevereto ----------------
  {
    id: 'chevereto',
    name: 'Chevereto',
    url: 'https://chevereto.com/',
    shortDescription: 'Self-hosted image hosting script to build your own Imgur-like site.',
    category: 'self-hosted',
    description:
      'Run Chevereto on your server (or via Docker) to host and share images with your own domain.',
    pros: [
      'Self-hosted and customizable',
      'Good UI for galleries and sharing',
      'Docker images available',
    ],
    cons: [
      'You manage infra, backups, and scaling',
      'Not edge-native out of the box',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'One-off/low license + infra costs' },
      { metric: 'performance',      value: 2, note: 'Depends on your server and optional CDN' },
      { metric: 'imagesDontExpire', value: true, note: 'You control retention on your server' },
      { metric: 'imagesDontCompress', value: true, note: 'You configure file handling' },
      { metric: 'noVendorLockIn',   value: true, note: 'Fully self-hosted; data in your DB/storage' },
      { metric: 'quickAdFreeUI',    value: 3, note: 'Polished UI without third-party ads' },
      { metric: 'scalability',      value: 2, note: 'Scales with your infra; requires ops work' },
      { metric: 'organization',     value: 3, note: 'Albums/categories better than basic hosts' },
      { metric: 'api',              value: true, note: 'Provides an API for integrations' },
      { metric: 'stats',            value: true, note: 'Basic image stats/usage' },
      { metric: 'transforms',       value: false, note: 'Not a dedicated transform CDN' },
      { metric: 'privacyControls',  value: 4, note: 'Private/public options and user accounts' },
      { metric: 'selfHostDocker',   value: true, note: 'Official Docker images/guides exist' },
      { metric: 'encryptionAtRest', value: false, note: 'Depends on how you configure storage' },
    ],
  },

  // ---------------- Google Drive ----------------
  {
    id: 'google-drive',
    name: 'Google Drive',
    url: 'https://www.google.com/drive/',
    shortDescription: 'General-purpose cloud storage with sharing links.',
    category: 'cloud-storage',
    description:
      'Upload images to Drive and share via links; can be used as a crude CDN but not designed as one.',
    pros: [
      'Everyone has it and knows it',
      'Generous free tier',
      'Simple sharing model',
    ],
    cons: [
      'URLs/behavior not stable enough for production CDN',
      'Rate limits and throttling for heavy traffic',
      'Poor organization for large image libraries',
    ],
    metrics: [
      { metric: 'cost',             value: 3, note: 'Free tier plus affordable plans' },
      { metric: 'performance',      value: 2, note: 'Optimized for file access, not CDN hotlinking' },
      { metric: 'imagesDontExpire', value: true, note: 'Files persist while account and storage remain' },
      { metric: 'imagesDontCompress', value: true, note: 'Stored as uploaded; previews separate' },
      { metric: 'noVendorLockIn',   value: false, note: 'Proprietary platform and APIs' },
      { metric: 'quickAdFreeUI',    value: 3, note: 'No ads, but UI is generic storage' },
      { metric: 'scalability',      value: 2, note: 'Not intended for high-traffic public embeds' },
      { metric: 'organization',     value: 2, note: 'Folders + search; no image-specific taxonomy' },
      { metric: 'api',              value: true, note: 'Drive API for files/sharing' },
      { metric: 'stats',            value: false, note: 'No per-URL request analytics' },
      { metric: 'transforms',       value: false, note: 'No transform/variant API' },
      { metric: 'privacyControls',  value: 4, note: 'Good sharing and access-control options' },
      { metric: 'selfHostDocker',   value: false, note: 'Google-managed SaaS only' },
      { metric: 'encryptionAtRest', value: true, note: 'Google encrypts data at rest' },
    ],
  },

  // ---------------- Dropbox ----------------
  {
    id: 'dropbox',
    name: 'Dropbox',
    url: 'https://www.dropbox.com/',
    shortDescription: 'Cloud file storage and sync with sharing links.',
    category: 'cloud-storage',
    description:
      'Store images in Dropbox and use shared/public links for light embedding (not a proper CDN).',
    pros: [
      'Simple sync model',
      'Good desktop & mobile clients',
    ],
    cons: [
      'Not designed as an image CDN',
      'Linking limits and potential throttling',
    ],
    metrics: [
      { metric: 'cost',             value: 3, note: 'Paid plans; decent value for storage' },
      { metric: 'performance',      value: 3, note: 'Reasonable but not edge/CDN-grade' },
      { metric: 'imagesDontExpire', value: true, note: 'Files persist while account is active' },
      { metric: 'imagesDontCompress', value: true, note: 'Stored as-is; previews separate' },
      { metric: 'noVendorLockIn',   value: false, note: 'Proprietary platform' },
      { metric: 'quickAdFreeUI',    value: 3, note: 'Clean UI, no ads, but heavy for simple hosting' },
      { metric: 'scalability',      value: 2, note: 'Not meant for high-volume hotlinking' },
      { metric: 'organization',     value: 2, note: 'Folder-based organization only' },
      { metric: 'api',              value: true, note: 'API for file operations and sharing' },
      { metric: 'stats',            value: false, note: 'No detailed public request analytics' },
      { metric: 'transforms',       value: false, note: 'No transform API' },
      { metric: 'privacyControls',  value: 4, note: 'Solid sharing/access controls' },
      { metric: 'selfHostDocker',   value: false, note: 'Hosted SaaS only' },
      { metric: 'encryptionAtRest', value: true, note: 'Dropbox encrypts data at rest' },
    ],
  },

  // ---------------- GitHub ----------------
  {
    id: 'github',
    name: 'GitHub',
    url: 'https://github.com/',
    shortDescription: 'Code hosting; sometimes misused to store and hotlink images.',
    category: 'git-hosting',
    description:
      'Commit images into a repo (or use Releases) and hotlink raw URLs, though it’s not intended as an image CDN.',
    pros: [
      'Great dev tooling and workflows',
      'Version history for assets',
    ],
    cons: [
      'Repo bloat and slow clones',
      'Rate limits and bandwidth constraints',
      'Raw URLs not meant as stable CDN endpoints',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Free for public repos; paid org plans' },
      { metric: 'performance',      value: 4, note: 'Backed by a CDN but not for heavy image traffic' },
      { metric: 'imagesDontExpire', value: true, note: 'Files remain until removed from repo' },
      { metric: 'imagesDontCompress', value: true, note: 'Binary blobs stored verbatim' },
      { metric: 'noVendorLockIn',   value: false, note: 'GitHub-specific hosting/ToS' },
      { metric: 'quickAdFreeUI',    value: 1, note: 'UI is for code, not assets' },
      { metric: 'scalability',      value: 1, note: 'Large image repos become painful fast' },
      { metric: 'organization',     value: 1, note: 'No image-specific organization' },
      { metric: 'api',              value: true, note: 'Git/REST APIs for content' },
      { metric: 'stats',            value: false, note: 'No per-image request analytics' },
      { metric: 'transforms',       value: false, note: 'No image transforms' },
      { metric: 'privacyControls',  value: 1, note: 'Repo-level public/private only' },
      { metric: 'selfHostDocker',   value: false, note: 'GitHub.com is SaaS; Enterprise isn’t a simple container' },
      { metric: 'encryptionAtRest', value: true, note: 'GitHub encrypts data at rest' },
    ],
  },

  // ---------------- AWS S3 ----------------
  {
    id: 'aws-s3',
    name: 'Amazon S3',
    url: 'https://aws.amazon.com/s3/',
    shortDescription: 'Object storage with optional CDN and extensive tooling.',
    category: 'object-storage',
    description:
      'Store original images in S3 and front them with CloudFront (or another CDN) as a production asset pipeline.',
    pros: [
      'Extremely durable and scalable',
      'Rich ecosystem and tooling',
      'Encryption and access control',
    ],
    cons: [
      'No image-specific UI or transforms out of the box',
      'Requires configuring a CDN and cache policy',
    ],
    metrics: [
      { metric: 'cost',             value: 3, note: 'Reasonable but egress/requests can add up' },
      { metric: 'performance',      value: 4, note: 'With CloudFront, very fast globally' },
      { metric: 'imagesDontExpire', value: true, note: 'Objects persist unless lifecycle rules delete them' },
      { metric: 'imagesDontCompress', value: true, note: 'Stored exactly as uploaded' },
      { metric: 'noVendorLockIn',   value: false, note: 'AWS-specific APIs and ecosystem' },
      { metric: 'quickAdFreeUI',    value: 1, note: 'Console is infra-focused, not asset-friendly' },
      { metric: 'scalability',      value: 4, note: 'Used at massive scale worldwide' },
      { metric: 'organization',     value: 1, note: 'Bucket + key model only' },
      { metric: 'api',              value: true, note: 'S3 and compatible APIs' },
      { metric: 'stats',            value: true, note: 'Metrics/logging via CloudWatch and access logs' },
      { metric: 'transforms',       value: false, note: 'Requires Lambda@Edge or external service' },
      { metric: 'privacyControls',  value: 4, note: 'Fine-grained IAM, ACLs, bucket policies' },
      { metric: 'selfHostDocker',   value: false, note: 'Managed AWS service' },
      { metric: 'encryptionAtRest', value: true, note: 'Server-side encryption enabled by default' },
    ],
  },

  // ---------------- Cloudflare R2 ----------------
  {
    id: 'cloudflare-r2',
    name: 'Cloudflare R2',
    url: 'https://developers.cloudflare.com/r2/',
    shortDescription:
      'S3-compatible object storage integrated with Cloudflare’s edge network.',
    category: 'object-storage',
    description:
      'Use R2 as origin storage for Workers and Cloudflare CDN, with no egress fees to Cloudflare services.',
    pros: [
      'No egress to Cloudflare properties',
      'Edge-integrated with Workers',
      'S3-compatible API',
    ],
    cons: [
      'You still need your own UI or app',
      'Transforms require Workers or other tooling',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Competitive storage; no intra-Cloudflare egress' },
      { metric: 'performance',      value: 4, note: 'Designed to pair with Cloudflare edge' },
      { metric: 'imagesDontExpire', value: true, note: 'Objects persist until deleted/lifecycle applies' },
      { metric: 'imagesDontCompress', value: true, note: 'Objects stored as uploaded' },
      { metric: 'noVendorLockIn',   value: false, note: 'Cloudflare provider tie, though S3-compatible' },
      { metric: 'quickAdFreeUI',    value: 1, note: 'Console is infra-focused; no library UI' },
      { metric: 'scalability',      value: 4, note: 'Distributed storage for large workloads' },
      { metric: 'organization',     value: 1, note: 'Bucket + key model; no albums/tags' },
      { metric: 'api',              value: true, note: 'R2 API and S3-compatible interface' },
      { metric: 'stats',            value: true, note: 'Usage metrics and logs in Cloudflare dashboard' },
      { metric: 'transforms',       value: false, note: 'Need Workers or other service for transforms' },
      { metric: 'privacyControls',  value: 4, note: 'Tokens, buckets, and Cloudflare security controls' },
      { metric: 'selfHostDocker',   value: false, note: 'Cloudflare-managed service' },
      { metric: 'encryptionAtRest', value: true, note: 'R2 encrypts all objects at rest' },
    ],
  },

  // ---------------- IPFS ----------------
  {
    id: 'ipfs',
    name: 'IPFS',
    url: 'https://ipfs.tech/',
    shortDescription:
      'Decentralized content-addressed storage protocol, not a traditional CDN.',
    category: 'decentralized',
    description:
      'Pin images on IPFS and use gateways to access them; more suited to immutability than low-latency delivery.',
    pros: [
      'Content-addressed and tamper-evident',
      'Decentralized by design',
    ],
    cons: [
      'Reliability and latency are variable',
      'Pinning and persistence can be tricky',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Running a node is cheap; pinning services vary' },
      { metric: 'performance',      value: 1, note: 'Latency/throughput depend on network/gateways' },
      { metric: 'imagesDontExpire', value: true, note: 'Content persists while pinned/hosted somewhere' },
      { metric: 'imagesDontCompress', value: true, note: 'Content-addressed immutable blobs' },
      { metric: 'noVendorLockIn',   value: true, note: 'Open protocol; any node/gateway can serve' },
      { metric: 'quickAdFreeUI',    value: 1, note: 'No native UI; depends on third-party tools' },
      { metric: 'scalability',      value: 2, note: 'Distributed but operational reliability still evolving' },
      { metric: 'organization',     value: 1, note: 'No albums/tags; addressed by hash only' },
      { metric: 'api',              value: true, note: 'HTTP APIs and libraries for pinning/retrieval' },
      { metric: 'stats',            value: false, note: 'No built-in gateway request analytics' },
      { metric: 'transforms',       value: false, note: 'Stores blobs; no transforms' },
      { metric: 'privacyControls',  value: 1, note: 'Public once published unless encrypted client-side' },
      { metric: 'selfHostDocker',   value: true, note: 'IPFS nodes can run via Docker' },
      { metric: 'encryptionAtRest', value: false, note: 'Depends on node’s storage configuration' },
    ],
  },

  // ---------------- Netlify ----------------
  {
    id: 'netlify',
    name: 'Netlify',
    url: 'https://www.netlify.com/',
    shortDescription: 'Static hosting + CDN for frontends.',
    category: 'static-hosting',
    description:
      'Deploy static assets and frontends; images are static files served via Netlify’s CDN.',
    pros: [
      'Great for static sites',
      'Simple deploys from Git',
      'Global edge CDN',
    ],
    cons: [
      'No image-specific organization or UI',
      'No built-in transforms like Cloudinary/Imgix',
    ],
    metrics: [
      { metric: 'cost',             value: 3, note: 'Generous free tier; paid for heavy use' },
      { metric: 'performance',      value: 4, note: 'Fast global CDN for static assets' },
      { metric: 'imagesDontExpire', value: true, note: 'Files persist while site is deployed' },
      { metric: 'imagesDontCompress', value: true, note: 'Serves what you build/upload' },
      { metric: 'noVendorLockIn',   value: false, note: 'Platform-specific deploy model' },
      { metric: 'quickAdFreeUI',    value: 2, note: 'Dev/ops UI; end users see your site' },
      { metric: 'scalability',      value: 2, note: 'Great for sites, not a media backend' },
      { metric: 'organization',     value: 1, note: 'No library; just files in repo/build' },
      { metric: 'api',              value: true, note: 'APIs for deploys, forms, functions' },
      { metric: 'stats',            value: true, note: 'Site-level analytics available' },
      { metric: 'transforms',       value: false, note: 'Transforms require build tools/external service' },
      { metric: 'privacyControls',  value: 2, note: 'Basic password protection; auth via extra setup' },
      { metric: 'selfHostDocker',   value: false, note: 'Managed platform only' },
      { metric: 'encryptionAtRest', value: true, note: 'Runs on cloud infra with encryption' },
    ],
  },

  // ---------------- Vercel ----------------
  {
    id: 'vercel',
    name: 'Vercel',
    url: 'https://vercel.com/',
    shortDescription:
      'Frontend and serverless deployment platform with built-in image optimization for some frameworks.',
    category: 'static-hosting',
    description:
      'Deploy apps (often Next.js) and use the framework’s image component to optimize/serve images via Vercel’s CDN.',
    pros: [
      'Excellent DX for JS frameworks',
      'Built-in image optimization in Next.js',
    ],
    cons: [
      'Image pipeline is tightly coupled to framework/platform',
      'No stand-alone media library UI',
    ],
    metrics: [
      { metric: 'cost',             value: 3, note: 'Free tier plus usage-based paid tiers' },
      { metric: 'performance',      value: 4, note: 'Global edge network for low-latency delivery' },
      { metric: 'imagesDontExpire', value: true, note: 'Files persist with your deployments' },
      { metric: 'imagesDontCompress', value: true, note: 'You configure optimization in your app' },
      { metric: 'noVendorLockIn',   value: false, note: 'Behavior tied to Vercel+framework stack' },
      { metric: 'quickAdFreeUI',    value: 4, note: 'Clean, developer-focused dashboard' },
      { metric: 'scalability',      value: 2, note: 'Great for apps; as pure asset host is overkill' },
      { metric: 'organization',     value: 1, note: 'No asset library; everything in repo/build' },
      { metric: 'api',              value: true, note: 'APIs/CLI for deployments/config' },
      { metric: 'stats',            value: true, note: 'Analytics for pages and sometimes edge functions' },
      { metric: 'transforms',       value: false, note: 'Transforms via framework features, not general media API' },
      { metric: 'privacyControls',  value: 2, note: 'App-level auth; no dedicated media privacy layer' },
      { metric: 'selfHostDocker',   value: false, note: 'Hosted platform; you can self-host app, not Vercel' },
      { metric: 'encryptionAtRest', value: true, note: 'Cloud infra with encryption at rest' },
    ],
  },

  // ---------------- PhotoPrism ----------------
  {
    id: 'photoprism',
    name: 'PhotoPrism',
    url: 'https://www.photoprism.app/',
    shortDescription:
      'Self-hosted AI-powered photo management app with a rich web UI.',
    category: 'open-source-photo-management',
    description:
      'Run PhotoPrism (often via Docker) to manage your photo library with albums, tags, and search. Can be paired with a CDN if you expose it.',
    pros: [
      'Great UI for personal libraries',
      'Albums, tags, and AI-powered search',
      'Docker and self-host friendly',
    ],
    cons: [
      'Not a CDN or edge service by default',
      'More suited to personal collections than public embeds',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Open-source edition; infra costs only' },
      { metric: 'performance',      value: 2, note: 'Depends on server and any fronting CDN' },
      { metric: 'imagesDontExpire', value: true, note: 'You control storage and retention' },
      { metric: 'imagesDontCompress', value: true, note: 'Originals preserved; thumbnails are sidecar' },
      { metric: 'noVendorLockIn',   value: true, note: 'Self-hosted; standard DB and storage' },
      { metric: 'quickAdFreeUI',    value: 4, note: 'Modern, ad-free web UI' },
      { metric: 'scalability',      value: 2, note: 'Good for single-tenant collections' },
      { metric: 'organization',     value: 4, note: 'Albums, labels, search, metadata, AI helpers' },
      { metric: 'api',              value: true, note: 'APIs exist but UI is primary' },
      { metric: 'stats',            value: false, note: 'No built-in request analytics' },
      { metric: 'transforms',       value: false, note: 'Thumbnails only; not a transform CDN' },
      { metric: 'privacyControls',  value: 4, note: 'User auth and private collections by default' },
      { metric: 'selfHostDocker',   value: true, note: 'Official Docker/docker-compose setup' },
      { metric: 'encryptionAtRest', value: false, note: 'Depends on how you provision disks/DB' },
    ],
  },

  // ---------------- LibrePhotos ----------------
  {
    id: 'librephotos',
    name: 'LibrePhotos',
    url: 'https://docs.librephotos.com/',
    shortDescription:
      'Open-source, self-hosted photo management with face recognition and smart search.',
    category: 'open-source-photo-management',
    description:
      'Run LibrePhotos (usually via Docker) to manage photos with face recognition, event-based albums, and semantic search.',
    pros: [
      'Strong AI/ML features (faces, objects, events)',
      'Multi-user support',
      'Self-hosted with Docker',
    ],
    cons: [
      'More ops overhead than SaaS',
      'Not intended as a public-facing CDN',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Free and open-source; infra only' },
      { metric: 'performance',      value: 2, note: 'CPU/ML-heavy; hardware dependent' },
      { metric: 'imagesDontExpire', value: true, note: 'Files live as long as you keep them' },
      { metric: 'imagesDontCompress', value: true, note: 'Raw photos/originals supported' },
      { metric: 'noVendorLockIn',   value: true, note: 'Self-hosted; your DB and storage' },
      { metric: 'quickAdFreeUI',    value: 3, note: 'Modern UI but more “app” than CDN dashboard' },
      { metric: 'scalability',      value: 2, note: 'Great for home/small setups' },
      { metric: 'organization',     value: 4, note: 'Events, faces, objects, metadata search' },
      { metric: 'api',              value: true, note: 'APIs available though UI-focused' },
      { metric: 'stats',            value: false, note: 'No CDN-style request analytics' },
      { metric: 'transforms',       value: false, note: 'Derived media only; no generic transform API' },
      { metric: 'privacyControls',  value: 4, note: 'User accounts and local hosting; private by default' },
      { metric: 'selfHostDocker',   value: true, note: 'Docker/docker-compose recommended' },
      { metric: 'encryptionAtRest', value: false, note: 'Relies on underlying storage encryption' },
    ],
  },

  // ---------------- Immich ----------------
  {
    id: 'immich',
    name: 'Immich',
    url: 'https://immich.app/',
    shortDescription:
      'Self-hosted, mobile-friendly Google Photos alternative with strong AI features.',
    category: 'open-source-photo-management',
    description:
      'Deploy Immich with Docker to sync, back up, and browse photos with mobile apps, face recognition, and map views.',
    pros: [
      'Great mobile experience and auto backup',
      'Face recognition and map/timeline views',
      'Modern UI and active community',
    ],
    cons: [
      'Not designed as a general-purpose public CDN',
      'CPU/GPU intensive for large libraries',
    ],
    metrics: [
      { metric: 'cost',             value: 4, note: 'Open-source; infra and storage only' },
      { metric: 'performance',      value: 2, note: 'Heavy processing for AI and indexing' },
      { metric: 'imagesDontExpire', value: true, note: 'You decide when to delete' },
      { metric: 'imagesDontCompress', value: true, note: 'Keeps originals; generates derivatives separately' },
      { metric: 'noVendorLockIn',   value: true, note: 'All data resides on your servers' },
      { metric: 'quickAdFreeUI',    value: 4, note: 'Modern, mobile-friendly, ad-free UI' },
      { metric: 'scalability',      value: 2, note: 'Ideal for personal/family libraries' },
      { metric: 'organization',     value: 4, note: 'Albums, search, AI tags, timelines, maps' },
      { metric: 'api',              value: true, note: 'API backing web and mobile clients' },
      { metric: 'stats',            value: false, note: 'No built-in CDN-style request analytics' },
      { metric: 'transforms',       value: false, note: 'Different sizes exist, but not a general CDN API' },
      { metric: 'privacyControls',  value: 4, note: 'Self-hosted and authenticated by default' },
      { metric: 'selfHostDocker',   value: true, note: 'Official Docker and docker-compose deployment' },
      { metric: 'encryptionAtRest', value: false, note: 'Relies on disk/volume encryption you set up' },
    ],
  },
];
