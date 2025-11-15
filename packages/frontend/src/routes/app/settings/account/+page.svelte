<script lang="ts">
  import { Trash2, AlertTriangle } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
</script>

<svelte:head>
  <title>Account - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader
    title="Account"
    description="Manage your account settings and authentication"
  />

  <!-- Authentication Method -->
  <SettingsCard title="Authentication Method" description="How you sign in to PixelFlare">
    <div class="mt-4">
      <div class="flex items-center gap-3 p-4 bg-base-300 rounded-lg">
        <div class="flex-1">
          <div class="font-medium">GitHub via Cloudflare Access</div>
          <div class="text-sm opacity-70 mt-1">
            You're currently authenticated through Cloudflare Access using your GitHub account
          </div>
        </div>
        <div class="badge badge-success">Active</div>
      </div>
    </div>

    <ComingSoonAlert
      type="info"
      message="Contact your administrator to change authentication settings"
    />
  </SettingsCard>

  <!-- Owner ID / Slug -->
  <SettingsCard title="Owner ID" description="Your unique identifier for API access and ownership">
    <div class="mt-4">
      <label class="form-control">
        <div class="label">
          <span class="label-text">Owner Slug</span>
        </div>
        <input
          type="text"
          value="your-owner-slug"
          class="input input-bordered font-mono"
          readonly
          disabled
        />
        <div class="label">
          <span class="label-text-alt opacity-70">This is managed by your administrator</span>
        </div>
      </label>
    </div>
  </SettingsCard>

  <!-- Danger Zone -->
  <div class="card bg-base-200 border-2 border-error/20">
    <div class="card-body">
      <h3 class="card-title text-lg text-error">
        <AlertTriangle class="w-5 h-5" />
        Danger Zone
      </h3>
      <p class="text-sm text-base-content/70">Irreversible and destructive actions</p>

      <div class="divider"></div>

      <div>
        <h4 class="font-medium mb-2">Delete Account</h4>
        <p class="text-sm opacity-70 mb-4">
          Permanently delete your account and all associated data. This action cannot be undone.
        </p>

        <button class="btn btn-error btn-outline" disabled>
          <Trash2 class="w-4 h-4" />
          Delete Account
        </button>

        <ComingSoonAlert
          type="warning"
          message="Account deletion must be performed by your administrator. Contact them for assistance."
        />
      </div>
    </div>
  </div>
</div>
