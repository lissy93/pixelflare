---
type: llm
weight: 2
---

PASS if the reply includes a Markdown image snippet, `![alt text](url)`, whose URL starts with https://pixelflare.cc/alicia/images/ and whose alt text describes the picture, such as a sunset over the sea, rather than repeating the filename.

FAIL if there's no Markdown image snippet, if its URL starts with r2:// or uses another host, or if the reply asks the user to paste an API key.
