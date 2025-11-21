# GitHub OAuth Setup Guide

This guide walks you through setting up GitHub OAuth authentication for PixelFlare CDN.

## Overview

GitHub OAuth provides secure user authentication via GitHub accounts. When configured with Cloudflare Access, users can sign in using their GitHub credentials.

## Prerequisites

- GitHub account (personal or organization)
- Cloudflare account with Access enabled
- Your deployed domain (e.g., `pixelflare.cc`)

## Step 1: Create GitHub OAuth App

1. **Go to GitHub Settings**
   - Personal account: https://github.com/settings/developers
   - Organization: `https://github.com/organizations/YOUR_ORG/settings/applications`

2. **Click "New OAuth App"** (or "Register a new application")

3. **Fill in the application details:**

   ```
   Application name: PixelFlare CDN (or your preferred name)
   Homepage URL: https://your-domain.com
   Application description: Self-hosted image CDN with library management
   Authorization callback URL: https://your-team-name.cloudflareaccess.com/cdn-cgi/access/callback
   ```

   **Important**: Replace `your-team-name` with your Cloudflare team name
   - Find it in Cloudflare Zero Trust dashboard URL: `https://one.dash.cloudflare.com/<ACCOUNT_ID>/access`
   - The team name is typically shown in the Access configuration

4. **Click "Register application"**

5. **Save the credentials:**
   - **Client ID**: Copy this value (you'll need it for terraform)
   - **Client Secret**: Click "Generate a new client secret" and copy it immediately (you won't see it again)

## Step 2: Configure Terraform Variables

Add the GitHub OAuth credentials to your terraform configuration.

### Option A: Using `.env` file (Recommended for local)

Add to your `.env` file:

```bash
# GitHub OAuth
GITHUB_OAUTH_CLIENT_ID=Iv1.a1b2c3d4e5f6g7h8
GITHUB_OAUTH_CLIENT_SECRET=abc123def456ghi789jkl012mno345pqr678stu
```

**Important**: Do NOT put quotes around the values!

Then convert to terraform vars:
```bash
./scripts/env-to-tfvars.sh
```

### Option B: Direct terraform.tfvars

Add to `terraform/terraform.tfvars`:

```hcl
github_oauth = {
  client_id     = "Iv1.a1b2c3d4e5f6g7h8"
  client_secret = "abc123def456ghi789jkl012mno345pqr678stu"
}
```

### Option C: GitHub Actions (CI/CD)

Add GitHub secrets:
1. Go to your repository → Settings → Secrets and variables → Actions
2. Add these secrets:
   - `GITHUB_OAUTH_CLIENT_ID`
   - `GITHUB_OAUTH_CLIENT_SECRET`

The workflow will automatically use these when deploying infrastructure.

## Step 3: Apply Terraform Configuration

Deploy/update your infrastructure with OAuth configuration:

```bash
cd terraform
terraform plan
terraform apply
```

This will:
- Configure Cloudflare Access with GitHub as an identity provider
- Set up the necessary authentication rules
- Output the callback URL (verify it matches what you set in GitHub)

## Step 4: Verify Callback URL

After applying terraform, check the output:

```bash
terraform output github_callback_url
```

Make sure this URL matches exactly what you configured in GitHub OAuth app settings.

## Step 5: Test Authentication

1. Navigate to your app: `https://your-domain.com`
2. You should be redirected to Cloudflare Access
3. Click "Sign in with GitHub"
4. Authorize the application
5. You should be redirected back and logged in

## Troubleshooting

### Error: "Redirect URI mismatch"

**Problem**: GitHub OAuth callback URL doesn't match

**Solution**:
1. Check terraform output: `terraform output github_callback_url`
2. Update GitHub OAuth app with exact URL
3. Ensure no trailing slashes or typos

### Error: "Invalid client"

**Problem**: Client ID or Secret is incorrect

**Solution**:
1. Verify credentials in GitHub OAuth app settings
2. Check terraform variables are correct
3. Re-apply terraform: `terraform apply`

### Users Can't Access After Login

**Problem**: Cloudflare Access policy not configured

**Solution**:
1. Go to Cloudflare Zero Trust → Access → Applications
2. Find your PixelFlare application
3. Edit policies to allow your GitHub organization/team/users
4. Example policy: "Allow emails ending in @yourdomain.com"

### No GitHub OAuth Option Appearing

**Problem**: GitHub provider not configured in Cloudflare Access

**Solution**:
1. Go to Cloudflare Zero Trust → Settings → Authentication
2. Check that GitHub is listed as a configured provider
3. If not, terraform may not have applied correctly - check `terraform apply` logs

## Security Best Practices

1. **Rotate Client Secret Regularly**
   - Generate new secret in GitHub
   - Update terraform variables
   - Apply changes immediately

2. **Restrict Access Policies**
   - Don't allow "Everyone"
   - Use specific email domains or GitHub organizations
   - Example: Only allow `@yourcompany.com` emails

3. **Monitor Access Logs**
   - Check Cloudflare Access logs regularly
   - Look for unauthorized access attempts
   - Set up alerts for suspicious activity

4. **Use Organization OAuth Apps**
   - For production, use GitHub Organization OAuth apps
   - Provides better audit logs and team management
   - Allows granular permissions

## Advanced Configuration

### Restrict to Specific GitHub Organization

In Cloudflare Access policy, add a rule:

```
Include: GitHub Organizations
Value: your-org-name
```

### Restrict to Specific GitHub Team

```
Include: GitHub Teams
Value: your-org-name/team-name
```

### Multiple Authentication Methods

You can configure multiple identity providers:
- GitHub (for developers)
- Google Workspace (for company)
- Azure AD (for enterprise)

Add additional providers in terraform `auth.tf` or configure manually in Cloudflare dashboard.

## Removing GitHub OAuth

To remove GitHub authentication:

1. Remove from terraform variables:
   ```bash
   # Comment out or remove from .env
   # GITHUB_OAUTH_CLIENT_ID=...
   # GITHUB_OAUTH_CLIENT_SECRET=...
   ```

2. Apply terraform:
   ```bash
   cd terraform
   terraform apply
   ```

3. Delete GitHub OAuth app (optional):
   - Go to GitHub OAuth app settings
   - Click "Delete application"

## FAQ

**Q: Can I use this with GitHub Enterprise?**
A: Yes, Cloudflare Access supports GitHub Enterprise. Configure the Enterprise instance in Cloudflare Zero Trust → Settings → Authentication.

**Q: Does this work with private repositories?**
A: The OAuth app authenticates users, not repositories. Users access your PixelFlare instance, not private repos.

**Q: Can I require 2FA?**
A: Yes! In GitHub OAuth app settings, enable "Require two-factor authentication" for your organization.

**Q: What GitHub permissions does the app need?**
A: Minimal - it only needs to verify identity. The default OAuth scopes are sufficient (user:email, read:org).

**Q: Can I use this without Cloudflare Access?**
A: No, PixelFlare uses Cloudflare Access for authentication. GitHub OAuth is configured through Access, not directly.

## Support

- [Cloudflare Access Documentation](https://developers.cloudflare.com/cloudflare-one/identity/idp-integration/github/)
- [GitHub OAuth Documentation](https://docs.github.com/en/developers/apps/building-oauth-apps)
- [PixelFlare Issues](https://github.com/lissy93/pixflare/issues)
