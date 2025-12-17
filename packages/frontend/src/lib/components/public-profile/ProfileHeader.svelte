<script lang="ts">
  import { User, Folder, Image, Globe, Github } from 'lucide-svelte';
  import type { PublicProfileResource } from '@pixflare/shared/types';

  interface Props {
    profile: PublicProfileResource;
    displayName: string;
    profileImage: string | null;
    githubUrl: string | null;
  }

  const { profile, displayName, profileImage, githubUrl }: Props = $props();
</script>

<section aria-label="Profile information" class="card bg-base-200">
  <div class="card-body">
    <div class="flex flex-col md:flex-row gap-6 items-start md:items-center">
      <!-- Avatar -->
      {#if profileImage}
        <div class="avatar">
          <div class="w-24 h-24 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
            <img src={profileImage} alt={displayName} />
          </div>
        </div>
      {:else}
        <div class="avatar placeholder">
          <div
            class="bg-neutral text-neutral-content rounded-full w-24 h-24 flex items-center justify-center"
          >
            <User class="w-12 h-12" />
          </div>
        </div>
      {/if}

      <!-- Profile Info -->
      <div class="flex-1 space-y-2">
        <h1 class="text-3xl font-bold">{displayName}</h1>
        <p class="text-sm opacity-70">@{profile.owner}</p>

        {#if profile.bio}
          <p class="text-base opacity-90 mt-2">{profile.bio}</p>
        {/if}

        <!-- Links -->
        <div class="flex flex-wrap gap-4 mt-4">
          {#if profile.website}
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-sm btn-ghost gap-2"
            >
              <Globe class="w-4 h-4" />
              Website
            </a>
          {/if}

          {#if githubUrl}
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-sm btn-ghost gap-2"
            >
              <Github class="w-4 h-4" />
              GitHub
            </a>
          {/if}
        </div>

        <!-- Stats -->
        <div class="flex gap-6 mt-4 text-sm">
          <div class="flex items-center gap-2">
            <Folder class="w-4 h-4 opacity-70" />
            <span><strong>{profile.public_albums_count}</strong> public albums</span>
          </div>
          <div class="flex items-center gap-2">
            <Image class="w-4 h-4 opacity-70" />
            <span><strong>{profile.public_images_count}</strong> public images</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
