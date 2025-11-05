<script lang="ts">
  import { page } from '$app/stores';
  import {
    Home,
    CloudUpload,
    Image,
    Folder,
    Star,
    Tag,
    Key,
    Settings
  } from 'lucide-svelte';

  const isActive = (path: string) => $page.url.pathname === path;
</script>

<aside class="h-full bg-base-200 w-64">
  <ul class="menu p-4 h-full">
    <li>
      <a
        href="/app"
        class:active={isActive('/app')}
        class="flex items-center gap-3"
      >
        <Home class="w-5 h-5" />
        <span>Dashboard</span>
      </a>
    </li>

    <li>
      <a
        href="/app/upload"
        class:active={isActive('/app/upload')}
        class="flex items-center gap-3"
      >
        <CloudUpload class="w-5 h-5" />
        <span>Upload</span>
      </a>
    </li>

    <li>
      <a
        href="/app/images"
        class:active={isActive('/app/images')}
        class="flex items-center gap-3"
      >
        <Image class="w-5 h-5" />
        <span>Images</span>
      </a>
    </li>

    <li>
      <a
        href="/app/albums"
        class:active={isActive('/app/albums')}
        class="flex items-center gap-3"
      >
        <Folder class="w-5 h-5" />
        <span>Albums</span>
      </a>
    </li>

    <li>
      <a
        href="/app/favourites"
        class:active={isActive('/app/favourites')}
        class="flex items-center gap-3"
      >
        <Star class="w-5 h-5" />
        <span>Favourites</span>
      </a>
    </li>

    <li>
      <a
        href="/app/tags"
        class:active={isActive('/app/tags')}
        class="flex items-center gap-3"
      >
        <Tag class="w-5 h-5" />
        <span>Tags</span>
      </a>
    </li>

    <li>
      <a
        href="/app/keys"
        class:active={isActive('/app/keys')}
        class="flex items-center gap-3"
      >
        <Key class="w-5 h-5" />
        <span>API Keys</span>
      </a>
    </li>

    <li class="mt-auto">
      <a
        href="/app/settings"
        class:active={isActive('/app/settings')}
        class="flex items-center gap-3"
      >
        <Settings class="w-5 h-5" />
        <span>Settings</span>
      </a>
    </li>
  </ul>
</aside>
