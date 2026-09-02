<script lang="ts">
  import ColorSelector from '$lib/components/form/ColorSelector.svelte';
  import { updateAlbum } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';
  import type { AlbumResource } from '$shared/types';

  interface Props {
    isOpen: boolean;
    album: AlbumResource;
    onSave?: (album: AlbumResource) => void | Promise<void>;
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(), album, onSave }: Props = $props();
  /* eslint-enable prefer-const */

  let title = $state('');
  let description = $state('');
  let permission = $state<'public' | 'private'>('private');
  let color = $state<string | null>(null);
  let isFavourited = $state(false);
  let updating = $state(false);

  // Reset the form from the album whenever the modal is opened
  $effect(() => {
    if (isOpen) {
      title = album.title;
      description = album.description || '';
      permission = album.permission;
      color = album.color || null;
      isFavourited = album.is_favourited ?? false;
    }
  });

  async function handleSubmit() {
    if (updating) return;
    updating = true;

    try {
      const updated = await updateAlbum(album.album, {
        title,
        description: description || undefined,
        permission,
        color,
        is_favourited: isFavourited,
      });

      toast.success(t(m.toast_album_updated));
      isOpen = false;
      await onSave?.(updated);
    } catch (err) {
      handleError(err, {
        operation: 'Update album',
        component: 'EditAlbumModal',
        toast: 'Failed to update album',
      });
    } finally {
      updating = false;
    }
  }
</script>

<dialog class="modal" class:modal-open={isOpen}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">{t(m.albums_edit)}</h3>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
      class="space-y-4"
    >
      <div class="form-control w-full">
        <label for="album-title" class="label">
          <span class="label-text font-medium">{t(m.albums_title_label)}</span>
        </label>
        <input
          id="album-title"
          type="text"
          bind:value={title}
          placeholder={t(m.albums_title_placeholder)}
          disabled={updating}
          class="input input-bordered w-full
                 focus:input-primary focus:outline-none transition-colors duration-200"
          required
        />
      </div>

      <div class="form-control w-full">
        <label for="album-description" class="label">
          <span class="label-text font-medium">{t(m.albums_description_label)}</span>
        </label>
        <textarea
          id="album-description"
          bind:value={description}
          rows="3"
          disabled={updating}
          class="textarea textarea-bordered w-full resize-none
                 focus:textarea-primary focus:outline-none transition-colors duration-200"
        ></textarea>
      </div>

      <div class="form-control w-full">
        <label for="album-permission" class="label">
          <span class="label-text font-medium">{t(m.albums_publicProfilePermission)}</span>
        </label>
        <select
          id="album-permission"
          bind:value={permission}
          class="select select-bordered w-full focus:select-primary focus:outline-none"
          disabled={updating}
        >
          <option value="private"
            >{t(m.albums_visibilityPrivate)} - {t(m.albums_notListedOnProfile)}</option
          >
          <option value="public"
            >{t(m.albums_visibilityPublic)} - {t(m.albums_listedOnProfile)}</option
          >
        </select>
        <div class="label">
          <span class="label-text-alt opacity-70">
            {t(m.albums_publicProfilePermissionHint)}
          </span>
        </div>
      </div>

      <ColorSelector
        id="album-color"
        label={t(m.albums_colorLabel)}
        bind:value={color}
        disabled={updating}
        hint={t(m.albums_colorHint)}
      />

      <div class="form-control">
        <label class="label cursor-pointer justify-start gap-3">
          <input
            type="checkbox"
            bind:checked={isFavourited}
            disabled={updating}
            class="checkbox checkbox-sm"
          />
          <span class="label-text font-medium">{t(m.albums_favouriteLabel)}</span>
        </label>
        <div class="label">
          <span class="label-text-alt opacity-70">{t(m.albums_favouriteHint)}</span>
        </div>
      </div>

      <div class="modal-action">
        <button
          type="button"
          class="btn btn-ghost min-w-24"
          onclick={() => (isOpen = false)}
          disabled={updating}
        >
          {t(m.common_cancel)}
        </button>
        <button type="submit" class="btn btn-primary min-w-24" disabled={updating}>
          {#if updating}
            <span class="loading loading-spinner loading-sm"></span>
          {/if}
          {t(m.common_save)}
        </button>
      </div>
    </form>
  </div>
  <form method="dialog" class="modal-backdrop">
    <button onclick={() => (isOpen = false)}>{t(m.common_close)}</button>
  </form>
</dialog>
