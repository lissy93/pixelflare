<div class="space-y-8">
  <!-- Profile Header Skeleton -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex flex-col md:flex-row gap-6 items-start md:items-center">
        <!-- Avatar Skeleton -->
        <div class="skeleton w-24 h-24 rounded-full shrink-0"></div>

        <!-- Profile Info Skeleton -->
        <div class="flex-1 space-y-4 w-full">
          <div class="skeleton h-8 w-48"></div>
          <div class="skeleton h-4 w-24"></div>
          <div class="skeleton h-16 w-full"></div>

          <!-- Links Skeleton -->
          <div class="flex gap-4">
            <div class="skeleton h-8 w-24"></div>
            <div class="skeleton h-8 w-24"></div>
          </div>

          <!-- Stats Skeleton -->
          <div class="flex gap-6">
            <div class="skeleton h-6 w-32"></div>
            <div class="skeleton h-6 w-32"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Albums Section Skeleton -->
  <div class="space-y-4">
    <div class="skeleton h-8 w-48"></div>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each Array(3) as _}
        <div class="card bg-base-200">
          <div class="card-body flex-row items-start gap-4">
            <div class="skeleton w-16 h-16 rounded-lg shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="skeleton h-6 w-32"></div>
              <div class="skeleton h-4 w-full"></div>
              <div class="skeleton h-3 w-20"></div>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- Images Section Skeleton -->
  <div class="space-y-4">
    <div class="skeleton h-8 w-48"></div>
    <div class="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {#each Array(8) as _}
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
</div>
