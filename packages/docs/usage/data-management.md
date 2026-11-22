---
title: Data Management
description: Back up your Pixelflare images to your own S3 storage, download and export your data, restore deleted images, or close your account
head:
  - - meta
    - name: keywords
      content: image backup, s3 backup, export images, download all images, recycle bin, delete account, data export
---

# Data Management

Your images are yours. This page covers backing them up, taking them with you, and deleting them for good.

Everything here starts from **Data** in the sidebar, which gives you an overview and links to each tool.

## Backing Up to S3

Pixelflare can copy your images to storage you own, so you always have a second copy. It works with AWS S3, Backblaze B2, MinIO, Cloudflare R2, and anything else that speaks the S3 API.

1. Create a bucket with your storage provider, and an access key that can write to it
2. In Pixelflare, go to **Settings → Data backup/sync**, and turn on **Enable S3 Backup**
3. Enter your **S3 Endpoint**, **Region**, **Bucket**, **Access Key ID** and **Secret Access Key**
4. Save, then hit **Test Connection** to check Pixelflare can reach your bucket

From then on, any images that haven't been backed up yet are copied over each night. Hit **Sync Now** to start straight away. The **Backup Status** panel shows how many images are synced or pending, and when the last sync ran.

A few things to know:

- Your access keys are stored encrypted
- Images are copied exactly as they're stored, so [encrypted images](/usage/ui/image-options#encrypt-at-rest) stay encrypted in your backup. You'll need your key bundle to read them (see below)
- On instances with paid plans, backups need a paid plan

## Downloading Your Images

- **One image:** use **Download** on the image, or right-click it and choose **Download Image**
- **Lots of images:** select them on the **Images** page, then choose **Download** to get them all in a ZIP
- **Everything, from a script:** use the [API](/usage/api) to list and fetch all your images

## Exporting Other Data

- **Audit log:** go to **Settings → Audit Log** and export your account's history as a CSV file
- **Encryption key bundle:** go to **Settings → Image Encryption** and use **Export Key Bundle**. You'll set a passphrase of at least 8 characters to protect it. Keep both safe, since without them, encrypted images in your backups can't be decrypted

## Deleting and Restoring Images

When you delete an image, it goes to the **Recycle Bin** first. It stays there for 30 days (unless your instance is set differently), and then it's gone for good.

From the recycle bin, at `/app/recycle-bin`, you can:

- **Restore** an image, putting it back where it was
- **Permanently Delete** it straight away
- See images that are **Expiring Soon**

To clear out lots of images at once, go to **Settings → Deletion Tools**, where you can pick images album by album.

To bring back an image that's already gone from the recycle bin, upload it again from your S3 backup or a download. There isn't a one-click restore from backups.

## Closing Your Account

Go to **Settings → Deletion Tools → Delete Account**. You'll be asked to confirm a couple of times, and to type `DELETE MY ACCOUNT`.

Your account is closed straight away, and all your data is permanently deleted after 30 days. If you want to keep anything, download it or back it up first.

> [!TIP]
> Running your own instance? For backing up the whole thing, including the database, see [Disaster Recovery](/deploy/resolving-issues/disaster-recovery).
