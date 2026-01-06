╭────────────────────────────────────────────────────────────────────────────╮
│                    DOCUMENTATION GENERATION SCRIPTS                        │
┝━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┥
│ Scripts to auto-generate various markdown reference docs from the code,    │
│ which then gets included in our main VitePress documentation website.      │
| NOTE: These are quick'n dirty - just meant for internal use only!          │
│                                                                            │
│ Usage:                                                                     │
│ - All Scripts: `make docs-gen`                                             │
│ - Single Script: `./scripts/doc-gen/[script-name]`                         │ 
│                                                                            │
┝━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┯━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┥
│ Script                        │ Description                                │
┝━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┥ 
│ terraform-docs.sh             │ Gen Terraform infrastructure reference doc │
│ env-docs.cjs                  │ Gen environment variables reference doc    │
│ database-docs.cjs             │ Gen database schema reference doc          │
│ api-docs.cjs                  │ Gen API endpoints reference doc            │
│ config-constants-docs.cjs     │ Gen configuration constants reference      │
│ cli-commands-docs.cjs         │ Gen CLI commands reference                 │
│ queue-schemas-docs.cjs        │ Gen queue message schemas reference        │
│ typescript-types-docs.cjs     │ Gen TypeScript types reference             │
│ error-codes-docs.cjs          │ Gen API error codes reference              │
│ security-config-docs.cjs      │ Gen security configuration reference       │
│ dependencies-docs.cjs         │ Gen dependencies reference                 │
│ components-inventory-docs.cjs │ Gen Svelte components inventory            │
│ licenses-docs.cjs             │ Gen license information reference          │
│ index.cjs                     │ Main entrypoint, runs all scripts          │
╰───────────────────────────────┴────────────────────────────────────────────╯
