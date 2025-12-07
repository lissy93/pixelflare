---
title: Features
description: Explore everything PixelFlare has to offer
head:
  - - meta
    - name: og:title
      content: PixelFlare Features
  - - meta
    - name: og:description
      content: Image CDN, transformations, analytics, and more
---

# Features

<UnderDevelopment />

PixelFlare is packed with features to make image hosting and management simple and powerful.

## Core Features

### Image Management
- Upload via web UI, API, or direct URL
- Drag-and-drop, paste from clipboard, or file selection
- Bulk uploads with progress tracking
- Image metadata and EXIF support
- License selection (public domain, CC, proprietary, etc.)
- NSFW/content filtering options

### Organization
- **Albums** - Group related images together
- **Tags** - Flexible categorization system
- **Favorites** - Quick access to frequently used images
- **Search** - Full-text search with advanced filters

### Image Transformations
- On-demand resizing and cropping
- Format conversion (WebP, AVIF, PNG, JPEG)
- Automatic responsive variants
- Quality optimization
- Smart crop with face detection

### CDN & Delivery
- Global edge delivery via Cloudflare
- Automatic caching
- Custom domains for users
- Direct image URLs
- Embed codes for common platforms

## Advanced Features

### Authentication & Access
- GitHub SSO via Cloudflare Access
- API key management
- Multi-user support with isolation
- Granular permissions (coming soon)

### Analytics
- Per-image bandwidth tracking
- View counts and engagement metrics
- Geographic distribution
- Referrer tracking
- User dashboard with insights

### Developer Tools
- RESTful API
- Comprehensive API documentation
- Webhook support (coming soon)
- CLI tool (planned)

### AI-Powered
- Automatic content classification
- NSFW detection
- Object and scene recognition
- Alt text generation (planned)

### Security
- Rate limiting
- Usage quotas per user
- Cloudflare Turnstile protection
- WAF integration
- Audit logging

### Data Management
- Automated backups to S3
- Export/import capabilities
- Bulk operations
- Scheduled cleanup tasks

## Infrastructure

### Built on Cloudflare
- **Workers** - Serverless API and routing
- **R2** - Object storage for images
- **D1** - SQLite database at the edge
- **KV** - Edge caching layer
- **Queues** - Async processing
- **Pages** - Frontend hosting
- **Access** - Zero-trust authentication

### Deployment
- Infrastructure as Code (Terraform)
- GitHub Actions CI/CD
- One-click deployment option
- Automated wrangler configuration

## Coming Soon

- User permissions and roles
- Image collections
- Collaborative albums
- Webhooks for automation
- CLI tool
- Desktop app
- Browser extension

## See It in Action

Ready to try it yourself? [Get started with deployment](/deploy/) or explore the [comparison with other services](/overview/comparison).
