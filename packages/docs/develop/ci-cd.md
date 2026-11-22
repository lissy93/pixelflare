---
title: CI/CD Pipeline
description: How Pixelflare's GitHub Actions workflows check pull requests, tag versions, deploy to Cloudflare and draft releases
mermaid: true
head:
  - - meta
    - name: keywords
      content: ci/cd, github actions, continuous integration, continuous deployment, automated testing, release workflow
---

# CI/CD Pipeline

Pixelflare uses GitHub Actions to check every change, and to ship it once it's merged. The workflows live in [`.github/workflows`](https://github.com/lissy93/pixelflare/tree/main/.github/workflows):

| Workflow               | Runs when                            | What it does                                          |
| ---------------------- | ------------------------------------ | ----------------------------------------------------- |
| [🚦 CI](#ci)           | A pull request is opened or updated  | Lints, tests and builds everything the change touches |
| [🔖 Tag](#tag)         | A pull request is merged into `main` | Bumps the version and pushes a `v*` tag               |
| [🚀 Deploy](#deploy)   | A `v*` tag is pushed                 | Deploys everything to Cloudflare                      |
| [🚀 Release](#release) | A `v*.*.0` tag is pushed             | Drafts a GitHub release with the built workers        |
| [🪞 Mirror](#mirror)   | A `v*` tag is pushed, and weekly     | Copies the repo to Codeberg                           |

So a merged pull request flows through like this:

```mermaid
flowchart LR
    PR[PR Merged] --> Tag[Tag: Bump Version]
    Tag --> Deploy[Deploy]
    Tag --> Release["Release (v*.*.0 only)"]
    Tag --> Mirror[Mirror]
    Deploy --> Live[Live!]

    style PR fill:#E0E0E0,stroke:#616161,color:#000
    style Tag fill:#90CAF9,stroke:#1976D2,color:#000
    style Deploy fill:#CE93D8,stroke:#7B1FA2,color:#000
    style Release fill:#FFF176,stroke:#F57F17,color:#000
    style Mirror fill:#FFF176,stroke:#F57F17,color:#000
    style Live fill:#81C784,stroke:#2E7D32,color:#000
```

If you're deploying your own fork with these, see [Deploying with GitHub Actions](/deploy/github-actions) for the secrets you need.

## CI

[`ci.yml`](https://github.com/lissy93/pixelflare/blob/main/.github/workflows/ci.yml) runs on every pull request, on pushes to `main`, and on demand. It needs no secrets, so it works for pull requests from forks too.

On a pull request, it first works out which files changed, and only runs the jobs that care about them. A docs-only change skips the tests, for example. Pushes to `main` run everything.

```mermaid
flowchart LR
    Changes[Detect Changes] --> Jobs[Quality, Test, Build, Docs, ...]
    Secrets[Secrets Scan] --> Verdict
    Jobs --> Verdict{All Passed?}
    Verdict -->|Yes| Merge[Ready to Merge]
    Verdict -->|No| Blocked[Blocked]

    style Changes fill:#E0E0E0,stroke:#616161,color:#000
    style Jobs fill:#90CAF9,stroke:#1976D2,color:#000
    style Secrets fill:#90CAF9,stroke:#1976D2,color:#000
    style Verdict fill:#E1BEE7,stroke:#8E24AA,color:#000
    style Merge fill:#81C784,stroke:#2E7D32,color:#000
    style Blocked fill:#EF9A9A,stroke:#C62828,color:#000
```

| Job             | Runs when these change             | What it checks                                                     |
| --------------- | ---------------------------------- | ------------------------------------------------------------------ |
| 🧹 Lint         | Packages or root config            | `pnpm lint` across every package                                   |
| 💅 Format       | Packages or root config            | `pnpm format:check` across every package                           |
| 🔤 Types        | Packages or root config            | `pnpm type-check` across every package                             |
| 🧪 Test         | Any package except frontend & docs | `pnpm test`                                                        |
| 🏗️ Build        | Packages or root config            | Every package builds, and the frontend, docs and i18n output exist |
| 🌐 Translations | `i18n` or `frontend`               | Translation keys are valid, and reports coverage                   |
| 📄 Docs         | Packages, Terraform, `Makefile`    | Re-runs `pnpm docs:gen` and fails if the generated docs are stale  |
| ☁️ Workers      | Any package except frontend & docs | The API and gateway workers bundle with a Wrangler dry run         |
| 🧬 Migrations   | Database migrations                | Existing migrations weren't edited, renamed or deleted             |
| 🏔️ Terraform    | `terraform/`                       | `terraform fmt` and `terraform validate`                           |
| 🐚 Shell        | Shell scripts or `Makefile`        | ShellCheck                                                         |
| 🤖 Workflows    | `.github/`                         | actionlint and zizmor                                              |
| 🔑 Secrets      | Always                             | TruffleHog scans the git history for leaked credentials            |
| 🔒 Dependencies | `package.json` or the lockfile     | Flags new dependencies with moderate or worse vulnerabilities      |

Finally, **🤘 Final Verdict** collects every result into one summary table, and fails if any job did. That's the one check a pull request needs to pass.

Most of these you can run before pushing, with `pnpm hold-my-beer`. It regenerates the docs, then lints, type checks, formats and tests everything. See [Commands](/develop/commands) for the rest.

## Tag

[`tag.yml`](https://github.com/lissy93/pixelflare/blob/main/.github/workflows/tag.yml) runs when a pull request is merged into `main`. Every package deploys together, so the whole repo shares one version, kept in the root `package.json`.

- If the pull request changed something that ships (`packages/`, `terraform/`, `scripts/`, the Claude Code plugin, the `Makefile` or the lockfile), it bumps the patch version, commits it to `main`, and pushes a `v*` tag
- If the pull request already bumped the version itself, it uses that one instead
- If nothing that ships changed, it does nothing

You can also run it by hand from `main`, with a version number or blank for the next patch. It pushes with a personal access token (`BOT_TOKEN`), since tags pushed with GitHub's built-in token don't start other workflows.

## Deploy

[`deploy.yml`](https://github.com/lissy93/pixelflare/blob/main/.github/workflows/deploy.yml) deploys a tagged commit to production, and can also be run by hand. Its steps are the same `make` targets that `make deploy` runs locally, so you can test any of them on your own machine:

1. **Setup:** Node, pnpm and Terraform, then builds `.env` from the GitHub secrets
2. **Pre-flight checks:** tools, credentials and domain
3. **Infrastructure:** Terraform apply, the resources Terraform can't manage, then the Wrangler config
4. **Build:** installs dependencies, type checks, runs the tests and builds every package
5. **Database:** applies new D1 migrations
6. **Deploy:** the workers, then the frontend, then these docs
7. **Secrets:** sets the Worker secrets
8. **Smoke tests:** checks the live deployment responds

Deploys run one at a time, and a new one never cancels one that's already running.

## Release

[`release.yml`](https://github.com/lissy93/pixelflare/blob/main/.github/workflows/release.yml) drafts a GitHub release for tags ending in `.0`, like `v1.3.0`. Patch tags still deploy, they just don't get a release.

Each release includes the source, the built API and gateway worker bundles, and their checksums. The builds are reproducible, so anyone can rebuild a tag and compare its checksum with the `bundle_sha256` that a running instance reports at `/v1/status`.

## Mirror

[`mirror.yml`](https://github.com/lissy93/pixelflare/blob/main/.github/workflows/mirror.yml) copies the repo to [Codeberg](https://codeberg.org/alicia/pixelflare) on every tag, and once a week.

## Keeping Actions Up to Date

Every third-party action is pinned to a commit hash, so a compromised tag can't change what runs. [Dependabot](https://github.com/lissy93/pixelflare/blob/main/.github/dependabot.yml) opens weekly pull requests to update them, along with the npm dependencies.
