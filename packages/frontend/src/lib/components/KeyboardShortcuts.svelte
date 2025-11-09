<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';

  onMount(() => {
    function handleKeydown(e: KeyboardEvent) {
      // Cmd/Ctrl + K - Focus search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();

        // If not on search page, navigate there
        if (!$page.url.pathname.startsWith('/app/search')) {
          goto('/app/search');
        }

        // Focus search input after a tick
        setTimeout(() => {
          const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
          if (searchInput) {
            searchInput.focus();
            searchInput.select();
          }
        }, 100);
      }

      // Escape - Clear search if focused
      if (e.key === 'Escape') {
        const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
        if (searchInput && document.activeElement === searchInput) {
          // Let the SearchBar component handle this
          return;
        }
      }
    }

    window.addEventListener('keydown', handleKeydown);

    return () => {
      window.removeEventListener('keydown', handleKeydown);
    };
  });
</script>

<!-- This component has no UI, just handles global keyboard shortcuts -->
