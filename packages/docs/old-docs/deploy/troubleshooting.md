---
title: "Troubleshooting"
---

## Troubleshooting

### `Error: Module not installed`
Run `terraform init` to download required modules.

### `Error: error creating workers queue: error from makeRequest`
Queues needs a Pro plan, $5/month. Either disable ques with `enable_queues=false`, or upgrade your Cloudflare account

### `Resource already exists`
- Resource was created outside Terraform
- Import it: `terraform import module.storage.cloudflare_r2_bucket.images <bucket-id>`

### `Invalid API token`
- Check token permissions
- Ensure token hasn't expired

### `Zone not found`
- Verify domain is added to Cloudflare account
- Check account_id is correct

### DNS records for Worker custom domains not created automatically
Worker custom domains (via `workers_route`) don't auto-create DNS records.
Create AAAA records pointing to `100::` (dummy IPv6) with `proxied = true` in the DNS module.

### Cloudflare Access authentication fails with cross-subdomain architecture
Access JWT cookies are scoped per-subdomain (e.g., `app.example.com` cookies won't be sent to `api.example.com`). Either:
1. Use same domain for app and API with different paths
2. Extract JWT client-side and send in `Authorization: Bearer` header
3. Remove Access from API and verify JWTs manually in Worker

### Frontend shows 401 errors after login despite having Access cookie
1. Ensure `export const ssr = false` in page load functions to disable SSR when using client-side cookie extraction for cross-subdomain authentication
2. Verify Access app and policies are correctly set up in Cloudflare dashboard

### Worker logs show "Failed to fetch Access certs" error
Cloudflare Access uses your **team domain** (not account ID) for the certs endpoint. Set `ACCESS_TEAM_DOMAIN` in `.env` (e.g., `as93`) and ensure `access_team_domain` is passed to the Access module in Terraform. The certs URL should be `https://{team_domain}.cloudflareaccess.com/cdn-cgi/access/certs`, not using your account ID. Find your team domain in the Cloudflare Zero Trust dashboard or from your Access application URLs.

### `./scripts/xxx.sh: Permission denied`
Just make the script executable with `chmod +x ./scripts/xxx.sh`


### Image variants return original size (not resized)
If requesting `/owner/album/image.jpg/w128` returns the full-size image instead of a 128px variant, the R2 custom domain is not configured correctly. Check the response header `X-Variant-Status`:
- `original` or `generating` = R2 custom domain not set up or misconfigured

### Typechecking fails with 

└─ Failed in 985ms at /home/alicia/Documents/code/cdn/packages/api
/home/alicia/Documents/code/cdn/packages/api:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @pixflare/api@0.1.0 type-check: `tsc --noEmit`
Exit status 1
 ELIFECYCLE  Command failed with exit code 1.

✗ FAILED  Type checking



**Fix:**
1. Configure R2 custom domain in Cloudflare Dashboard:
   - Go to **R2** → **your-bucket** → **Settings** → **Custom Domains**
   - Click **Connect Domain** and enter a **separate** subdomain (e.g., `r2.pixelflare.cc`)
   - **IMPORTANT:** This must be DIFFERENT from your CDN subdomain!
2. Ensure `R2_CUSTOM_DOMAIN` is set in your Worker environment:
   - Run `terraform apply` to update outputs
   - Run `./scripts/generate-wrangler-config.sh prod` to regenerate wrangler.toml
   - Redeploy with `pnpm deploy:worker`

**Why a separate subdomain?** Cloudflare Image Resizing works by fetching from a URL with `cf.image` options. If you use the same domain as your Worker (e.g., `cdn.pixelflare.cc`), the fetch hits the Worker again instead of R2 directly, causing an infinite loop that fails silently. Use a dedicated R2 subdomain like `r2.pixelflare.cc`.

### Image resizing returns 404 or fails silently
If `R2_CUSTOM_DOMAIN` is set but images still aren't resizing:
1. Verify the R2 custom domain is actually connected in the Cloudflare Dashboard (R2 → bucket → Settings → Custom Domains should show your domain as "Active")
2. Check the R2 bucket contains the original image at the expected path (e.g., `owner/album/filename.jpg`)
3. Ensure the domain in `R2_CUSTOM_DOMAIN` exactly matches what you configured in the dashboard (no `https://` prefix, just the domain)

### Image resizing shows `x-variant-status: passthrough` (not transformed)
This means the fetch succeeded but **Cloudflare Image Resizing did not process the image**. Causes:
1. **Image Resizing not enabled**: Requires Pro, Business, or Enterprise plan, AND must be enabled in the zone settings (Speed → Optimization → Image Resizing)
2. **Image too small**: If the original is already smaller than the requested width, Cloudflare may skip resizing
3. **Unsupported format**: Some formats may not be supported for transformation

**To verify Image Resizing is working**, check the response headers:
- `x-variant-status: transformed` + `x-cf-resized: yes` = Image was resized
- `x-variant-status: passthrough` = Image was NOT resized (check plan/settings)
- `x-variant-status: original` or `generating` = R2 custom domain not configured

**How to enable Image Resizing:**
1. Go to Cloudflare Dashboard → Your Zone → Speed → Optimization
2. Under "Image Resizing", toggle ON
3. Requires Pro ($20/mo), Business, or Enterprise plan
