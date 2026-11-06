---
description: Creates the image and hands back the signed-URL curl command, with no API key, plus a snippet
expected_outcome: create_image is called with a content type and alt text from looking at the image, the reply gives the curl command with no API key, and a Markdown snippet built from urls.default
max_turns: 15
allowed_tools: [Read, Glob, Skill]
---

Set up ./sunset.png on Pixelflare and give me the command to upload the file, as I'll run it myself. Then give me a Markdown snippet for my README.
