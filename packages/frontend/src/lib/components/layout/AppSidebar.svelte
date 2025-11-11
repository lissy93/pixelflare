<script lang="ts">
  import SidebarNav from './SidebarNav.svelte';

  interface Props {
    collapsed?: boolean;
  }

  const { collapsed = false }: Props = $props();
</script>

<aside class="h-full bg-base-200 w-full z-6 {collapsed ? 'overflow-visible' : ''}">
  <SidebarNav {collapsed} />
</aside>
