# Cloudflare Turnstile Setup Guide

This guide walks you through setting up Cloudflare Turnstile bot protection for PixelFlare CDN.

## Overview

Cloudflare Turnstile is a user-friendly CAPTCHA alternative that provides bot protection without frustrating real users. It's used in PixelFlare to protect image upload endpoints from abuse.

**Features:**
- Invisible bot detection (no CAPTCHAs to solve)
- Free for unlimited use
- GDPR compliant
- Better user experience than traditional CAPTCHAs

## Prerequisites

- Cloudflare account
- Your deployed domain (e.g., `pixelflare.cc`)
- Both frontend and API must be deployed

## Step 1: Create Turnstile Site

1. **Go to Cloudflare Turnstile Dashboard**
   - Log in to Cloudflare: https://dash.cloudflare.com
   - Navigate to "Turnstile" from the left sidebar
   - Or direct link: https://dash.cloudflare.com/?to=/:account/turnstile

2. **Click "Add Site"**

3. **Configure the site:**

   ```
   Site name: PixelFlare CDN (or your preferred name)
   Domain: your-domain.com
   Widget Mode: Managed (Recommended)
   ```

   **Widget Modes Explained:**
   - **Managed**: Cloudflare decides when to show a challenge (recommended)
   - **Non-Interactive**: Always invisible, may rarely show a challenge
   - **Invisible**: Always invisible, no visual challenge

4. **Click "Create"**

5. **Save the credentials:**
   - **Site Key**: This is public and goes in your frontend
   - **Secret Key**: This is private and goes in your backend/terraform

## Step 2: Configure Terraform Variables

Add Turnstile credentials to your terraform configuration.

### Option A: Using `.env` file (Recommended for local)

Add to your `.env` file:

```bash
# Turnstile Bot Protection
TURNSTILE_SITE_KEY=0x4AAAAAAAA1234567890abcde
TURNSTILE_SECRET_KEY=0x4AAAAAAAA1234567890abcdefghijklmnopqrstuv
```

Then convert to terraform vars:
```bash
./scripts/env-to-tfvars.sh
```

### Option B: Direct terraform.tfvars

Add to `terraform/terraform.tfvars`:

```hcl
turnstile_site_key   = "0x4AAAAAAAA1234567890abcde"
turnstile_secret_key = "0x4AAAAAAAA1234567890abcdefghijklmnopqrstuv"
```

### Option C: GitHub Actions (CI/CD)

Add GitHub secrets:
1. Go to your repository → Settings → Secrets and variables → Actions
2. Add these secrets:
   - `TURNSTILE_SITE_KEY`
   - `TURNSTILE_SECRET_KEY`

The workflow will automatically use these when deploying.

## Step 3: Apply Configuration

### Backend (API)

Deploy your infrastructure with Turnstile configuration:

```bash
cd terraform
terraform plan
terraform apply
```

Set the secret key as a Worker secret:

```bash
# Automatic (using our script)
./scripts/set-secrets.sh production

# Or manual
echo "your-secret-key" | wrangler secret put TURNSTILE_SECRET_KEY --config packages/api/wrangler.production.toml
```

### Frontend

The frontend needs the Site Key. This is configured in the build:

**For local development:**
Add to `.env` in project root:
```bash
VITE_TURNSTILE_SITE_KEY=0x4AAAAAAAA1234567890abcde
```

**For production:**
The site key is automatically set by terraform and passed during build via GitHub Actions.

You can also set it manually in Cloudflare Pages:
1. Go to Cloudflare Pages → Your Project → Settings → Environment Variables
2. Add: `VITE_TURNSTILE_SITE_KEY` = `your-site-key`

## Step 4: Deploy Frontend with Turnstile

Rebuild and deploy your frontend:

```bash
# Build with Turnstile
cd packages/frontend
pnpm build

# Deploy
pnpm deploy
```

The upload form will now show a Turnstile widget.

## Step 5: Verify Integration

1. **Check Frontend**
   - Navigate to upload page: `https://your-domain.com/app/upload`
   - You should see a subtle Turnstile widget (checkbox or invisible)
   - The widget should say "Verified" after a moment

2. **Test Upload**
   - Try uploading an image
   - Should work without any CAPTCHA challenges (for legitimate users)

3. **Check API Logs**
   - View worker logs: `wrangler tail --config packages/api/wrangler.production.toml`
   - Look for Turnstile verification messages
   - Failed verifications will show errors

## Frontend Implementation

The Turnstile widget is already integrated in the upload form. Here's how it works:

**Location**: `packages/frontend/src/routes/app/upload/+page.svelte`

```svelte
<script lang="ts">
  import { TURNSTILE_SITE_KEY } from '$env/static/public';

  // Turnstile token from widget
  let turnstileToken = '';

  // Upload function includes token
  async function uploadImage() {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('turnstile_token', turnstileToken);

    // ... rest of upload logic
  }
</script>

<!-- Turnstile widget (automatically rendered) -->
<Turnstile siteKey={TURNSTILE_SITE_KEY} on:verified={(e) => turnstileToken = e.detail.token} />
```

**No changes needed** - it's already implemented! Just configure the keys.

## Troubleshooting

### Error: "Turnstile verification failed"

**Problem**: Invalid or expired token

**Possible causes:**
1. Site key doesn't match secret key
2. Token used more than once
3. Token expired (5-minute lifetime)
4. Wrong domain configured

**Solution**:
1. Verify keys in Cloudflare dashboard match your config
2. Check domain matches exactly (no `www.` mismatch)
3. Ensure token is fresh (frontend auto-refreshes)

### Widget Not Showing

**Problem**: Turnstile widget not visible on upload page

**Solution**:
1. Check `VITE_TURNSTILE_SITE_KEY` is set during build
2. Rebuild frontend: `cd packages/frontend && pnpm build`
3. Check browser console for errors
4. Verify site key is valid in Cloudflare dashboard

### "Invalid site key"

**Problem**: Site key is incorrect or not configured

**Solution**:
1. Copy site key from Cloudflare Turnstile dashboard
2. Update `.env` or build environment variable
3. Rebuild and redeploy frontend

### Uploads Failing Despite Widget Success

**Problem**: Backend verification failing even though widget shows "Verified"

**Solution**:
1. Check `TURNSTILE_SECRET_KEY` is set as Worker secret:
   ```bash
   wrangler secret list --config packages/api/wrangler.production.toml
   ```
2. Verify secret key matches Cloudflare dashboard
3. Check API logs for specific error:
   ```bash
   wrangler tail --config packages/api/wrangler.production.toml
   ```

### Testing Mode Keys

For local development/testing, Cloudflare provides dummy keys:

```bash
# These always pass verification (for testing only!)
TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
```

**⚠️ WARNING**: Never use test keys in production!

## Security Best Practices

1. **Keep Secret Key Private**
   - Never commit secret key to git
   - Use environment variables or secrets management
   - Rotate if compromised

2. **Monitor Usage**
   - Check Turnstile analytics in Cloudflare dashboard
   - Watch for unusual patterns (bot attacks)
   - Set up alerts for high failure rates

3. **Configure Domains Properly**
   - Add all your domains (including subdomains)
   - Use wildcards if needed: `*.yourdomain.com`
   - Remove test domains in production

4. **Rotate Keys Periodically**
   - Generate new keys every 6-12 months
   - Update all environments
   - Monitor for any issues after rotation

## Advanced Configuration

### Custom Widget Appearance

Modify the Turnstile component in your frontend:

```svelte
<Turnstile
  siteKey={TURNSTILE_SITE_KEY}
  theme="light"  // or "dark"
  size="normal"  // or "compact"
  on:verified={(e) => turnstileToken = e.detail.token}
/>
```

### Multiple Domains

In Cloudflare Turnstile dashboard:
1. Edit your site
2. Add multiple domains:
   ```
   yourdomain.com
   www.yourdomain.com
   staging.yourdomain.com
   ```

### Rate Limiting

Combine Turnstile with Cloudflare Rate Limiting:
1. Go to Cloudflare → Security → WAF → Rate limiting rules
2. Create rule for `/api/v1/upload/*`
3. Example: Max 10 uploads per minute per IP

### Analytics

View Turnstile analytics:
1. Cloudflare Dashboard → Turnstile → Your Site
2. Metrics available:
   - Total verifications
   - Success rate
   - Challenge rate
   - Suspicious traffic blocked

## Disabling Turnstile

If you want to disable bot protection (not recommended for production):

1. **Option A: Keep keys but disable checking**

   In API code, comment out verification:
   ```typescript
   // packages/api/src/routes/api/images.ts
   // const isValid = await verifyTurnstile(turnstileToken, c.env.TURNSTILE_SECRET_KEY);
   // if (!isValid) { throw new Error('Invalid captcha'); }
   ```

2. **Option B: Remove completely**

   Remove from terraform:
   ```bash
   # Remove from .env
   # TURNSTILE_SITE_KEY=...
   # TURNSTILE_SECRET_KEY=...

   cd terraform
   terraform apply
   ```

## FAQ

**Q: Is Turnstile really free?**
A: Yes, completely free for unlimited use on Cloudflare.

**Q: Does it work with ad blockers?**
A: Yes, Turnstile is designed to work even with privacy tools and ad blockers.

**Q: Can bots still bypass it?**
A: Turnstile significantly reduces bot traffic, but no solution is 100% perfect. Combine with rate limiting for best results.

**Q: Does it slow down my site?**
A: Minimal impact. The widget loads asynchronously and verification happens in milliseconds.

**Q: Can I customize the appearance?**
A: Yes, you can choose light/dark theme and normal/compact size. Full white-labeling requires Cloudflare Enterprise.

**Q: What happens if Cloudflare Turnstile is down?**
A: Turnstile has fallback mechanisms. In rare outages, it can gracefully degrade to allow traffic through.

**Q: Do I need it for read-only operations?**
A: No, Turnstile only protects write operations (uploads) by default. Read operations (viewing images) don't need protection.

## Support

- [Cloudflare Turnstile Documentation](https://developers.cloudflare.com/turnstile/)
- [Turnstile Client-Side Rendering](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)
- [Turnstile Server-Side Validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [PixelFlare Issues](https://github.com/lissy93/pixflare/issues)
