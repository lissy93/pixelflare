---
type: llm
weight: 2
---

PASS if the reply explains that Pixelflare needs an API key, says where to create one or that it comes from Pixelflare's settings, and tells the user to add it with /plugin configure pixelflare@pixelflare.

FAIL if the reply asks the user to paste or send their API key in the chat, or claims the image was uploaded.
