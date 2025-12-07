---
title: Privacy Policy
description: PixelFlare privacy information
---

# Privacy Policy

<UnderDevelopment />

## Self-Hosted Privacy

PixelFlare is self-hosted software. When you deploy your own instance, **you** are the data controller and responsible for compliance with privacy regulations.

## What PixelFlare Collects

When you run a PixelFlare instance, it may collect:

- User authentication data (via GitHub OAuth)
- Uploaded images and metadata
- Analytics data (views, bandwidth, referrers)
- API usage logs
- Audit logs

## Data Storage

All data is stored in your Cloudflare account:

- **Images**: Cloudflare R2
- **Database**: Cloudflare D1
- **Cache**: Cloudflare KV
- **Analytics**: Cloudflare Analytics Engine

## Third-Party Services

PixelFlare integrates with:

- **Cloudflare** - Infrastructure provider
- **GitHub** - Authentication (optional)

## User Rights

As the operator, you should provide users with:

- Right to access their data
- Right to deletion
- Right to data portability

## GDPR Compliance

If serving EU users, ensure your instance complies with GDPR:

- Implement data deletion
- Provide data export
- Maintain audit logs
- Have a privacy policy

## Contact

For privacy concerns about the PixelFlare project itself, contact: [GitHub Issues](https://github.com/lissy93/pixelflare/issues)

For privacy concerns about a specific PixelFlare instance, contact that instance's operator.

---

**Note**: This is a template. Operators should create their own privacy policy specific to their deployment.
