# Pixelflare for Claude Code

Lets Claude upload, find and organise images in your [Pixelflare](https://pixelflare.cc) library, and drop their CDN URLs straight into your websites, READMEs and docs.

## Install

```
/plugin marketplace add lissy93/pixelflare
/plugin install pixelflare@pixelflare
```

You'll be asked for an API key, which you can create in [Settings → API Keys](https://pixelflare.cc/app/settings/api-keys). Claude only gets the tools that the key's scopes allow, so a read-only key is a good place to start.

Claude Code keeps the key in your system's credential store. Uploads use a signed, single-use URL instead, so the key never needs to reach your shell.

To change the key later, or to point the plugin at your own instance, run `/plugin configure pixelflare@pixelflare` and restart Claude Code.

## Updating

Claude Code doesn't auto-update plugins from other marketplaces unless you turn it on. Either switch on auto-update for `pixelflare` under `/plugin` → Marketplaces, or run `claude plugin update pixelflare@pixelflare` and restart.

## What's included

- Pixelflare's [MCP server](https://pixelflare.cc/docs/usage/mcp), connected with your key
- A skill that teaches Claude the upload flow, image URLs and variants, and how to fix a missing key
- A check at the start of each session that tells you, and Claude, how to fix a missing key or a broken API URL

Then just ask, for example "upload the screenshots in ./docs/img to a new album and use their URLs in the README".

## Development

The eval suite in `evals/` checks that Claude uploads, embeds and handles a missing key the way the skill describes. It mocks Pixelflare's tools, so it needs no API key. From this folder, run:

```
claude plugin eval . --scaffold --model sonnet
```

`--scaffold` lets the upload case put a test image in its workspace. A full run makes 24 short sessions, which cost under a dollar on Sonnet.
