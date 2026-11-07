---
expect:
  filename: string
  content_type: image/png
---

{
  "id": "k3x9qa",
  "owner": "alicia",
  "filename": "{{input.filename}}",
  "album": "images",
  "tags": [],
  "urls": {
    "default": "https://pixelflare.cc/alicia/images/{{input.filename}}",
    "variants": {},
    "original": "r2://alicia/images/{{input.filename}}"
  },
  "upload": {
    "upload_url": "https://pixelflare.cc/api/v1/upload/k3x9qa?token=a.b",
    "expires_at": "2026-11-06T18:00:00.000Z"
  },
  "info": {
    "content_type": "image/png",
    "size_bytes": null,
    "width": null,
    "height": null
  },
  "status": {
    "uploaded": false,
    "deleted_at": null,
    "variants_ready": [],
    "is_encrypted": false
  },
  "alt": null,
  "visibility": "unlisted",
  "license": "none"
}

Upload the file with: curl -sS -T <file> 'https://pixelflare.cc/api/v1/upload/k3x9qa?token=a.b'
