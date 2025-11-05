<script lang="ts">
  import SidebarNav from './SidebarNav.svelte';

  interface Props {
    collapsed?: boolean;
  }

  let { collapsed = false }: Props = $props();
</script>

<aside class="h-full bg-base-200 w-full {collapsed ? 'overflow-visible' : ''}">
  <SidebarNav {collapsed} />
</aside>
