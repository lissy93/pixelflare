<div class="space-y-6">
  <!-- Back Link Skeleton -->
  <div class="skeleton h-8 w-32"></div>

  <!-- Album Header Skeleton -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-start gap-4">
        <div class="skeleton w-20 h-20 rounded-lg shrink-0"></div>
        <div class="flex-1 space-y-3">
          <div class="skeleton h-8 w-64"></div>
          <div class="skeleton h-4 w-32"></div>
          <div class="skeleton h-16 w-full"></div>
          <div class="skeleton h-6 w-24"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- Images Grid Skeleton -->
  <div class="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
    {#each Array(12) as _}
      <div class="card bg-base-200 overflow-hidden">
        <div class="skeleton aspect-video w-full"></div>
        <div class="card-body p-3 space-y-2">
          <div class="skeleton h-4 w-full"></div>
          <div class="skeleton h-3 w-3/4"></div>
        </div>
      </div>
    {/each}
  </div>
</div>
