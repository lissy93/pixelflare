<script lang="ts">
  import { Eye, Trash2, Edit } from '@lucide/svelte';
  import { getTagColorClass } from '$lib/constants/colors';
  import { tooltip } from '$lib/actions/tooltip';
  import type { TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    tag: TagResource;
    onView?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
  }

  const { tag, onView, onEdit, onDelete }: Props = $props();
</script>

<div class="card bg-base-200 hover:bg-base-300 transition-colors">
  <div class="card-body p-4">
    <div class="flex items-start gap-3">
      <!-- Tag info -->
      <div class="flex-1 min-w-0">
        <h3 class="font-semibold text-lg truncate flex items-center gap-2">
          {#if tag.color}
            <span class="w-4 h-4 rounded {getTagColorClass(tag.color)}" aria-hidden="true"></span>
          {/if}
          <a href="/app/tags/{tag.tag}" class="hover:underline focus:underline focus:outline-none">
            {tag.tag}
          </a>
        </h3>
        {#if tag.description}
          <p class="text-sm opacity-70 truncate" title={tag.description}>
            {tag.description}
          </p>
        {/if}
        <p class="text-sm opacity-70">
          {tag.count}
          {tag.count === 1 ? 'image' : 'images'}
        </p>
      </div>

      <!-- Actions -->
      <div class="flex gap-1">
        <button
          type="button"
          onclick={onView}
          use:tooltip={{ text: t(m.tags_viewTag, { tag: tag.tag }), delay: 500 }}
          class="btn btn-ghost btn-sm btn-square hover:bg-base-content/10"
          aria-label={t(m.tags_viewTag)}
        >
          <Eye class="w-4 h-4" />
        </button>

        <button
          type="button"
          onclick={onEdit}
          use:tooltip={{ text: t(m.tags_editTag, { tag: tag.tag }), delay: 500 }}
          class="btn btn-ghost btn-sm btn-square hover:bg-primary/10"
          aria-label={t(m.tags_editTag)}
        >
          <Edit class="w-4 h-4" />
        </button>

        <button
          type="button"
          onclick={onDelete}
          use:tooltip={{
            text: t(m.tags_deleteTag, { tag: tag.tag }),
            delay: 500,
            position: 'left',
          }}
          class="btn btn-ghost btn-sm btn-square text-error hover:bg-error/10"
          aria-label={t(m.tags_deleteTag)}
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</div>
