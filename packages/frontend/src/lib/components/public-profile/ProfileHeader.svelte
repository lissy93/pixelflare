<script lang="ts">
  import { User, Folder, Image, Globe } from '@lucide/svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import type { PublicProfileResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    profile: PublicProfileResource;
    displayName: string;
    profileImage: string | null;
    githubUrl: string | null;
  }

  const { profile, displayName, profileImage, githubUrl }: Props = $props();
</script>

<section aria-label={t(m.public_profileInfo)} class="card bg-base-200">
  <div class="card-body">
    <div class="flex flex-wrap gap-6 items-start">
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

      <!-- Name, Username, Bio -->
      <div class="flex-1 min-w-0 space-y-1">
        <h1 class="text-3xl font-bold">{displayName}</h1>
        <p class="text-sm opacity-70">@{profile.owner}</p>

        {#if profile.bio}
          <p class="text-base opacity-90">{profile.bio}</p>
        {/if}
      </div>

      <!-- Links and Stats (top-right on desktop, bottom on mobile) -->
      <div class="w-full md:w-auto md:ml-auto flex flex-col justify-center items-end gap-2">
        <!-- Links -->
        {#if profile.website || githubUrl}
          <div class="flex flex-wrap gap-2">
            {#if profile.website}
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-sm btn-soft gap-2"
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
                class="btn btn-sm btn-soft gap-2"
              >
                <GithubIcon class="w-4 h-4" />
                GitHub
              </a>
            {/if}
          </div>
        {/if}

        <!-- Stats -->
        <div class="flex flex-wrap flex-col gap-2 text-sm opacity-70">
          <a href="#albums" class="flex items-center gap-2">
            <Folder class="w-4 h-4 opacity-70" />
            <span><strong>{profile.public_albums_count}</strong> public albums</span>
          </a>
          <a href="#images" class="flex items-center gap-2">
            <Image class="w-4 h-4 opacity-70" />
            <span><strong>{profile.public_images_count}</strong> public images</span>
          </a>
        </div>
      </div>
    </div>
  </div>
</section>
