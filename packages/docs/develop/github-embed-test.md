---
title: GitHub Embed Test
description: Testing the GitHubFileEmbed component
gh-embed: true
---

# GitHub File Embed Test

This page tests the GitHubFileEmbed component.

## Example 1: Basic Usage

<GitHubFileEmbed>
https://github.com/Lissy93/domain-locker/blob/main/package.json
</GitHubFileEmbed>

## Example 2: With Full Path

<GitHubFileEmbed :showFullPath="true">
https://github.com/Lissy93/domain-locker/blob/main/package.json
</GitHubFileEmbed>

## Example 3: Custom Theme

<GitHubFileEmbed style="github-dark">
https://github.com/Lissy93/domain-locker/blob/main/package.json
</GitHubFileEmbed>

## Example 4: Invalid URL (Fallback Test)

<GitHubFileEmbed>
https://example.com/not-a-github-url
</GitHubFileEmbed>
