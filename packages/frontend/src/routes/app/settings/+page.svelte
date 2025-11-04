<svelte:head>
  <title>Settings - PixelFlare CDN</title>
</svelte:head>

<div class="max-w-2xl space-y-6">
  <h1 class="text-3xl font-bold">Settings</h1>

  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <h2 class="card-title">Account</h2>
      <dl class="space-y-3">
        <div>
          <dt class="text-sm opacity-70">Authentication</dt>
          <dd class="text-sm font-medium">GitHub (via Cloudflare Access)</dd>
        </div>
        <div>
          <dt class="text-sm opacity-70">Owner ID</dt>
          <dd class="text-sm font-mono">Your owner slug</dd>
        </div>
      </dl>
    </div>
  </div>

  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <h2 class="card-title">Storage</h2>
      <p class="text-sm opacity-70 mb-4">
        Images are stored in Cloudflare R2 with metadata in D1.
      </p>
      <div class="alert alert-info">
        <span>
          <strong>Tip:</strong> Export your images using the API or download directly from R2.
        </span>
      </div>
    </div>
  </div>

  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <h2 class="card-title">Danger Zone</h2>
      <p class="text-sm opacity-70 mb-4">
        Destructive actions are irreversible. Please be careful.
      </p>
      <p class="text-sm text-error">
        Contact your administrator to delete your account or purge all images.
      </p>
    </div>
  </div>
</div>
