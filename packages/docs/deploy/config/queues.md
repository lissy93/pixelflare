---
title: Queues
description: Configure Cloudflare Queues for async processing of variant generation, S3 backup, and custom domain verification
mermaid: true
head:
  - - meta
    - name: keywords
      content: cloudflare queues, async processing, background jobs, variant generation, s3 backup, custom domain verification, queue consumer, message queue
  - - meta
    - property: og:title
      content: Queues - Pixflare Documentation
  - - meta
    - property: og:description
      content: Configure Cloudflare Queues for async processing of variant generation, S3 backup, and custom domain verification without blocking user requests
---

# Queues

Handle time-consuming tasks asynchronously without blocking user requests. Pixflare uses three queues for variant generation, S3 backup, and custom domain verification.

## Setup

Enable queues with:

```bash
ENABLE_QUEUES='true'
```

Queues are provisioned by Terraform and bound in `wrangler.toml`. They cost $5/month on Cloudflare (includes 1 million operations).

## Why They're Needed

Some operations take too long to run synchronously:

- **Variant generation** - Creating 8 different image sizes can take 5-15 seconds
- **S3 backup** - Uploading to external storage adds latency
- **Domain verification** - DNS propagation requires polling over 20 minutes

Running these in-request would timeout Workers (max 30s CPU time) and frustrate users waiting for uploads to finish.

## How It Works

After an upload completes, the API returns immediately while queues process in the background:

1. **Upload endpoint** stores the image in R2 and enqueues a variant generation job
2. **Queue consumer** fetches the job, generates variants, stores them, and triggers AI if enabled
3. **Frontend polls** the API to check when variants are ready (typically 10-30 seconds)

Messages are processed in batches (configurable per queue) with automatic retries on failure.

## The Three Queues

### Variant Queue

- **Purpose**: Generate image variants (w128, w256, etc.) and run AI classification
- **Batch size**: 5 messages
- **Timeout**: 30 seconds per batch
- **Retries**: 3 attempts with exponential backoff

```mermaid
flowchart TB
    subgraph VQueue["Queue"]
        direction LR
        VTrigger[Image Upload Complete] --> VEnqueue["Enqueue to VARIANT_QUEUE<br/>Message: imageId, owner"]
        VEnqueue --> VConsumer["Queue Consumer<br/>Batch: 5, Timeout: 30s"]
    end

    subgraph VGenerate["Generate"]
        direction LR
        VFetch[Fetch Original from R2] --> VGen["Generate 8 Variants:<br/>w128, w256, w512, w1024,<br/>w1536, w2048, thumb, og-image"]
        VGen --> VStore[Store to R2<br/>owner/album/file/variant]
    end

    subgraph VSave["Save"]
        direction LR
        VUpdate[Update D1<br/>variants_ready array] --> VCheck{AI Enabled?}
        VCheck -->|Yes| VAI[Trigger AI Classification]
        VCheck -->|No| VDone[Complete]
        VAI --> VDone
    end

    VQueue --> VGenerate --> VSave

    style VTrigger fill:#90E24A,color:#000
```

### Backup Queue

- **Purpose**: Sync images to S3-compatible storage
- **Batch size**: 10 messages
- **Timeout**: 60 seconds per batch
- **Retries**: 3 attempts

```mermaid
flowchart TB
    subgraph BQueue["Queue"]
        direction LR
        BTrigger[Upload/Delete Event] --> BEnqueue["Enqueue to BACKUP_QUEUE<br/>Message: imageId, action"]
        BEnqueue --> BConsumer["Queue Consumer<br/>Batch: 10, Timeout: 60s"]
    end

    subgraph BUpload["Upload"]
        direction LR
        BFetch[Fetch from R2] --> BEncrypt[Encrypt if Configured]
        BEncrypt --> BS3[Upload to S3-compatible<br/>AWS/MinIO/Backblaze]
    end

    subgraph BSave["Save"]
        direction LR
        BUpdate[Update backup_status in D1] --> BDone[Complete]
    end

    BQueue --> BCheck{Action Type}
    BCheck -->|upload| BUpload
    BCheck -->|delete| BDelete[Delete from S3]
    BUpload --> BSave
    BDelete --> BSave

    style BTrigger fill:#4A90E2,color:#000
```

### Custom Domain Queue

- **Purpose**: Poll Cloudflare API for DNS verification status
- **Batch size**: 5 messages
- **Timeout**: 30 seconds per batch
- **Retries**: Up to 40 checks (every 30 seconds for 20 minutes)

```mermaid
flowchart TB
    subgraph DQueue["Queue"]
        direction LR
        DTrigger[Domain Verification Request] --> DEnqueue["Enqueue to CUSTOM_DOMAIN_QUEUE<br/>Message: domainId, hostname"]
        DEnqueue --> DConsumer["Queue Consumer<br/>Batch: 5, Timeout: 30s"]
    end

    DQueue --> DDNSCheck[Check DNS Records<br/>CNAME + TXT]
    DDNSCheck --> DVerified{DNS Valid?}
    DVerified -->|Yes| DActivate[Activate Custom Hostname<br/>via Cloudflare for SaaS API]
    DVerified -->|No| DRetry{Retry Count < 40?}
    DRetry -->|Yes| DRequeue[Re-enqueue with Delay]
    DRetry -->|No| DFail[Mark as Failed]
    DActivate --> DUpdate[Update status in D1]
    DFail --> DUpdate
    DRequeue --> DQueue
    DUpdate --> DDone[Complete]

    style DTrigger fill:#E2904A,color:#000
```

## Scheduled Jobs

Alongside the queues, three daily cron triggers handle cleanup, analytics and backup sync.

```mermaid
flowchart LR
    Cron1[Daily 1 AM UTC:<br/>Cleanup Job]
    Cron2[Daily 2 AM UTC:<br/>Analytics Aggregation]
    Cron3[Daily 3 AM UTC:<br/>Backup Sync]

    Cron1 --> Clean1[Delete Expired Soft-deletes]
    Cron1 --> Clean2[Remove Orphaned Variants]

    Cron2 --> Agg1[Roll up View Counts]
    Cron2 --> Agg2[Generate Daily/Monthly Stats]

    Cron3 --> Sync1[Queue Pending Images]
    Cron3 --> Sync2[Verify Backup Status]

    style Cron1 fill:#7B42BC,color:#fff
    style Cron2 fill:#7B42BC,color:#fff
    style Cron3 fill:#7B42BC,color:#fff
```

## Disabling

To disable queues (development only):

```bash
ENABLE_QUEUES='false'
```

Uploads will still work but variants won't be generated, backups won't sync, and custom domains won't verify. Images will only have the `original` variant.
