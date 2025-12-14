<script lang="ts">
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import {
    Lock,
    Key,
    Download,
    Image as ImageIcon,
    Shield,
    BookOpen,
    Lightbulb,
  } from 'lucide-svelte';

  interface Props {
    encryptionStatus: EncryptionStatusResponse | null;
  }

  const { encryptionStatus }: Props = $props();
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h2 class="card-title mb-2">How Encryption Works</h2>

    <!-- Overview -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Shield class="size-5 opacity-70 shrink-0" /> Encryption Architecture
      </h3>
      <p class="text-sm opacity-90">
        Images are encrypted at rest using AES-256-GCM with a two-tier key hierarchy. Each encrypted
        image uses a unique Data Encryption Key (DEK), which is itself encrypted with your account's
        Tenant Master Key (TMK).
      </p>
      <p class="text-sm opacity-90">
        This ensures that even if storage is compromised, images cannot be decrypted without access
        to your TMK.
      </p>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Best Practices -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Lightbulb class="size-5 opacity-70 shrink-0" /> Best Practices
      </h3>
      <p class="text-sm opacity-90">
        <strong>When to use encryption:</strong> Ideal for sensitive content like medical images, personal
        photos, confidential documents, or any images requiring access control and privacy protection.
      </p>
      <p class="text-sm opacity-90">
        <strong>When NOT to use encryption:</strong> Public-facing images (websites, documentation, marketing
        materials) where encryption adds unnecessary complexity. Drawbacks include performance overhead
        from token generation, token expiry management, no CDN edge caching, and inability to share via
        standard URLs.
      </p>
      <div class="alert alert-warning alert-soft text-base-content text-sm py-2 px-3">
        <span
          >Encrypted images require active token management. Use only when security benefits
          outweigh operational overhead.</span
        >
      </div>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Encrypting Images -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Lock class="size-5 opacity-70 shrink-0" /> Encrypting Images
      </h3>
      <p class="text-sm opacity-90">
        To encrypt an image, enable the "Encrypt at rest" option during upload. Encryption is
        applied per-image, allowing you to choose which images require protection.
      </p>
      <div class="alert alert-info alert-soft text-base-content text-sm py-2 px-3">
        <span
          >Only new uploads can be encrypted. Existing images cannot be retroactively encrypted.</span
        >
      </div>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Viewing Encrypted Images -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <ImageIcon class="size-5 opacity-70 shrink-0" /> Viewing Encrypted Images
      </h3>
      <p class="text-sm opacity-90">
        Encrypted images are decrypted on-demand using time-limited HMAC-signed access tokens:
      </p>
      <ul class="text-sm space-y-1 ml-6 list-disc opacity-90">
        <li>
          <strong>Standard URLs:</strong> Do not work for encrypted images
        </li>
        <li>
          <strong>Access tokens:</strong> Generate from the image detail page
        </li>
        <li>
          <strong>Token lifetime:</strong> Configurable from 5 minutes to 90 days
        </li>
        <li>
          <strong>Auto-preview:</strong> 5-minute tokens are auto-generated for viewing
        </li>
      </ul>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Key Rotation -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Key class="size-5 opacity-70 shrink-0" /> Key Rotation
      </h3>
      <p class="text-sm opacity-90">
        Rotate your TMK to create a new version for future encrypted images:
      </p>
      <ul class="text-sm space-y-1 ml-6 list-disc opacity-90">
        <li>Old images continue working with their original key version</li>
        <li>New encrypted images use the new key version</li>
        <li>Both versions are maintained for backward compatibility</li>
        <li>Recommended for periodic security hygiene</li>
      </ul>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Offline Decryption -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Download class="size-5 opacity-70 shrink-0" /> Offline Decryption
      </h3>
      <p class="text-sm opacity-90">
        If you enable S3 backups, export a key bundle to decrypt backed-up images offline:
      </p>
      <ol class="text-sm space-y-1 ml-6 list-decimal opacity-90">
        <li>Export the key bundle with a strong passphrase</li>
        <li>Store the bundle securely alongside your S3 backups</li>
        <li>Use the bundle to decrypt images if needed (custom tooling required)</li>
      </ol>
      <div class="alert alert-warning alert-soft text-base-content text-sm py-2 px-3 mt-2">
        <span
          >Key bundles are essential for disaster recovery. Store them securely and separately from
          backups.</span
        >
      </div>
    </div>
  </div>
</div>
