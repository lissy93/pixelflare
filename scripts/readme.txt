
The scripts directory contains everything for setup, managing and deploying Pixelflare.
While scripts can be executed directly, it's much easier to use the Makefile's commands.
Simpley run `make` (from the root of the project) to see all commands

Quick Start:
  setup                 First-time dev setup
  dev                   Start development server
  deploy                Deploy to production

Deployment Steps:
  preflight-checks      Check all the requirements are met
  env-to-tfvars         Generate Terraform variables from .env
  terraform-apply       Provision the architecture with Terraform
  non-terraform-setup   Use the Cloudflare API to complete the rest
  generate-wrangler     Uses configurated env vars to populate a Wrangler config
  install-dependencies  Install all NPM and package dependencies
  build-packages        Build the application (fronted, api, etc)
  migrate-database      Apply the database schemas
  deploy-workers        Deploy the API and gateway to Cloudflare Workers
  deploy-frontend       Deploy frontend to Cloudflare Pages
  deploy-docs           Deploy docs site to Cloudflare Pages
  set-secrets           Securley pass secrets and config values to workers
  smoke-tests           Verify everything is deployed succesfully

Misc:
  migrate-local         Apply local database migrations
  db-explorer           Open Drizzle Studio to explore local database
  build                 Build all packages
  test                  Run all tests
  check                 Run type-check, lint, format-check
  lint                  Run linters
  format                Format all code
  update                Update from git and prepare for redeployment
  docs-gen              Generate all reference documentation
  reset                 Reset project (clean + remove .env)
