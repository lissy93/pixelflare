<script lang="ts">
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { Lock, Key, Download, Image as ImageIcon, Shield, Lightbulb } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    encryptionStatus: EncryptionStatusResponse | null;
  }

  const { encryptionStatus: _encryptionStatus }: Props = $props();
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h2 class="card-title mb-2">{t(m.settings_encryption_guide_title)}</h2>

    <!-- Overview -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Shield class="size-5 opacity-70 shrink-0" />
        {t(m.settings_encryption_guide_architecture_title)}
      </h3>
      <p class="text-sm opacity-90">
        {t(m.settings_encryption_guide_architecture_desc1)}
      </p>
      <p class="text-sm opacity-90">
        {t(m.settings_encryption_guide_architecture_desc2)}
      </p>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Best Practices -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Lightbulb class="size-5 opacity-70 shrink-0" />
        {t(m.settings_encryption_guide_best_practices_title)}
      </h3>
      <p class="text-sm opacity-90">
        <strong>{t(m.settings_encryption_guide_when_to_use)}</strong>
        {t(m.settings_encryption_guide_when_to_use_desc)}
      </p>
      <p class="text-sm opacity-90">
        <strong>{t(m.settings_encryption_guide_when_not_to_use)}</strong>
        {t(m.settings_encryption_guide_when_not_to_use_desc)}
      </p>
      <div class="alert alert-warning alert-soft text-base-content text-sm py-2 px-3">
        <span>{t(m.settings_encryption_guide_warning_tokens)}</span>
      </div>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Encrypting Images -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Lock class="size-5 opacity-70 shrink-0" />
        {t(m.settings_encryption_guide_encrypting_title)}
      </h3>
      <p class="text-sm opacity-90">
        {t(m.settings_encryption_guide_encrypting_desc)}
      </p>
      <div class="alert alert-info alert-soft text-base-content text-sm py-2 px-3">
        <span>{t(m.settings_encryption_guide_encrypting_info)}</span>
      </div>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Viewing Encrypted Images -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <ImageIcon class="size-5 opacity-70 shrink-0" />
        {t(m.settings_encryption_guide_viewing_title)}
      </h3>
      <p class="text-sm opacity-90">
        {t(m.settings_encryption_guide_viewing_desc)}
      </p>
      <ul class="text-sm space-y-1 ml-6 list-disc opacity-90">
        <li>
          <strong>{t(m.settings_encryption_guide_viewing_standard_urls)}</strong>
          {t(m.settings_encryption_guide_viewing_standard_urls_desc)}
        </li>
        <li>
          <strong>{t(m.settings_encryption_guide_viewing_access_tokens)}</strong>
          {t(m.settings_encryption_guide_viewing_access_tokens_desc)}
        </li>
        <li>
          <strong>{t(m.settings_encryption_guide_viewing_token_lifetime)}</strong>
          {t(m.settings_encryption_guide_viewing_token_lifetime_desc)}
        </li>
        <li>
          <strong>{t(m.settings_encryption_guide_viewing_auto_preview)}</strong>
          {t(m.settings_encryption_guide_viewing_auto_preview_desc)}
        </li>
      </ul>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Key Rotation -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Key class="size-5 opacity-70 shrink-0" />
        {t(m.settings_encryption_guide_rotation_title)}
      </h3>
      <p class="text-sm opacity-90">
        {t(m.settings_encryption_guide_rotation_desc)}
      </p>
      <ul class="text-sm space-y-1 ml-6 list-disc opacity-90">
        <li>{t(m.settings_encryption_guide_rotation_old_images)}</li>
        <li>{t(m.settings_encryption_guide_rotation_new_images)}</li>
        <li>{t(m.settings_encryption_guide_rotation_backward_compat)}</li>
        <li>{t(m.settings_encryption_guide_rotation_recommended)}</li>
      </ul>
    </div>

    <hr class="my-4 opacity-20" />

    <!-- Offline Decryption -->
    <div class="flex flex-col gap-2">
      <h3 class="font-semibold flex gap-2 items-center">
        <Download class="size-5 opacity-70 shrink-0" />
        {t(m.settings_encryption_guide_offline_title)}
      </h3>
      <p class="text-sm opacity-90">
        {t(m.settings_encryption_guide_offline_desc)}
      </p>
      <ol class="text-sm space-y-1 ml-6 list-decimal opacity-90">
        <li>{t(m.settings_encryption_guide_offline_step1)}</li>
        <li>{t(m.settings_encryption_guide_offline_step2)}</li>
        <li>{t(m.settings_encryption_guide_offline_step3)}</li>
      </ol>
      <div class="alert alert-warning alert-soft text-base-content text-sm py-2 px-3 mt-2">
        <span>{t(m.settings_encryption_guide_offline_warning)}</span>
      </div>
    </div>
  </div>
</div>
