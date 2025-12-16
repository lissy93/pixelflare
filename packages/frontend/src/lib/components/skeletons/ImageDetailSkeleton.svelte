<div class="space-y-6">
  <!-- Breadcrumb Skeleton -->
  <div class="flex items-center gap-2">
    <div class="skeleton h-4 w-24"></div>
    <div class="skeleton h-4 w-1"></div>
    <div class="skeleton h-4 w-32"></div>
    <div class="skeleton h-4 w-1"></div>
    <div class="skeleton h-4 w-40"></div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <!-- Image Viewer Skeleton -->
    <div class="lg:col-span-2 space-y-4">
      <!-- Image -->
      <div class="card bg-base-200 overflow-hidden">
        <div class="skeleton aspect-video w-full"></div>
      </div>

      <!-- Navigation -->
      <div class="flex justify-between items-center">
        <div class="skeleton h-10 w-32"></div>
        <div class="skeleton h-4 w-64"></div>
        <div class="skeleton h-10 w-32"></div>
      </div>

      <!-- Actions -->
      <div class="card bg-base-200">
        <div class="card-body">
          <div class="skeleton h-6 w-32 mb-3"></div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {#each Array(4) as _}
              <div class="skeleton h-8 w-full"></div>
            {/each}
          </div>
        </div>
      </div>
    </div>

    <!-- Sidebar Skeleton -->
    <div class="space-y-4">
      <div class="card bg-base-200">
        <div class="card-body space-y-4">
          <div class="skeleton h-6 w-48"></div>
          <div class="skeleton h-16 w-full"></div>
          <div class="divider"></div>
          <div class="space-y-3">
            {#each Array(6) as _}
              <div class="skeleton h-4 w-full"></div>
            {/each}
          </div>
        </div>
      </div>
      <div class="skeleton h-10 w-full"></div>
    </div>
  </div>
</div>
