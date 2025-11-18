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
