<script lang="ts">
  /**
   * TagChip - A reusable tag badge component with optional color and link
   *
   * Performance: This component receives pre-fetched tag data to avoid
   * making API calls for each tag instance across many images.
   */

  import { Tag } from '@lucide/svelte';

  interface Props {
    tag: string;
    color?: string | null;
    size?: 'sm' | 'md' | 'lg';
    clickable?: boolean;
  }

  const { tag, color = null, size = 'sm', clickable = true }: Props = $props();

  // Generate a consistent color based on tag name if no color provided
  function getTagColor(tagName: string): string {
    const colors = [
      'badge-primary',
      'badge-secondary',
      'badge-accent',
      'badge-info',
      'badge-success',
      'badge-warning',
    ];

    // Simple hash function to consistently map tag to color
    let hash = 0;
    for (let i = 0; i < tagName.length; i++) {
      hash = tagName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  }

  const sizeClass = $derived(size === 'sm' ? 'badge-sm' : size === 'lg' ? 'badge-lg' : '');
  const _colorClass = $derived(color ? '' : getTagColor(tag));

  // If custom hex color is provided, use it as background
  const customColorClasses = $derived(color ? `bg-${color}-400 ` : 'bg-slate-400');
</script>

{#if clickable}
  <a
    href="/app/tags/{encodeURIComponent(tag)}"
    class="badge {sizeClass} text-black {customColorClasses} hover:brightness-110 transition-all"
  >
    <Tag class="w-3 h-4 inline-block align-text-bottom opacity-70" />
    {tag}
  </a>
{:else}
  <span class="badge {sizeClass} text-black {customColorClasses}">
    <Tag class="w-3 h-4 inline-block align-text-bottom opacity-70" />
    {tag}
  </span>
{/if}
