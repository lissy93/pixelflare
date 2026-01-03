<script lang="ts">
  import { scale } from 'svelte/transition';
  import type { ComponentType } from 'svelte';

  export interface ContextMenuItem {
    label: string;
    icon?: ComponentType;
    action: () => void;
    separator?: boolean;
    danger?: boolean;
  }

  interface Props {
    items: ContextMenuItem[];
    isOpen: boolean;
    position: { x: number; y: number };
  }

  /* eslint-disable prefer-const */
  let { items, isOpen = $bindable(), position }: Props = $props();
  /* eslint-enable prefer-const */

  let menuRef = $state<HTMLDivElement | null>(null);

  // Adjust position to prevent menu from going off-screen
  const adjustedPosition = $derived.by(() => {
    if (isOpen && menuRef) {
      const rect = menuRef.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let x = position.x;
      let y = position.y;

      // Adjust horizontal position
      if (x + rect.width > viewportWidth) {
        x = viewportWidth - rect.width - 8;
      }

      // Adjust vertical position
      if (y + rect.height > viewportHeight) {
        y = viewportHeight - rect.height - 8;
      }

      return { x, y };
    }
    return position;
  });

  function handleItemClick(item: ContextMenuItem) {
    if (item.action) {
      item.action();
    }
    isOpen = false;
  }

  function handleClickOutside(e: MouseEvent) {
    if (menuRef && !menuRef.contains(e.target as Node)) {
      isOpen = false;
    }
  }

  function handleContextMenu(e: MouseEvent) {
    if (menuRef && !menuRef.contains(e.target as Node)) {
      isOpen = false;
    }
  }

  function handleEscape(e: KeyboardEvent) {
    if (e.key === 'Escape' && isOpen) {
      isOpen = false;
    }
  }

  // Add/remove event listeners
  $effect(() => {
    if (isOpen) {
      // Defer adding listeners to next tick to avoid closing on the same event that opened the menu
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
        document.addEventListener('contextmenu', handleContextMenu);
        document.addEventListener('keydown', handleEscape);
      }, 0);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
        document.removeEventListener('contextmenu', handleContextMenu);
        document.removeEventListener('keydown', handleEscape);
      };
    }
  });
</script>

{#if isOpen}
  <div
    bind:this={menuRef}
    class="fixed z-50 menu bg-base-200 rounded-box shadow-lg min-w-[200px] p-2"
    style="left: {adjustedPosition.x}px; top: {adjustedPosition.y}px;"
    transition:scale={{ duration: 100, start: 0.95 }}
    role="menu"
  >
    {#each items as item, index (item.label)}
      {#if item.separator && index > 0}
        <div class="divider my-1"></div>
      {/if}
      <li>
        <button
          type="button"
          onclick={() => handleItemClick(item)}
          class="flex items-center gap-2"
          class:text-error={item.danger}
          role="menuitem"
        >
          {#if item.icon}
            {@const Icon = item.icon}
            <Icon class="w-4 h-4" />
          {/if}
          <span>{item.label}</span>
        </button>
      </li>
    {/each}
  </div>
{/if}
