<script lang="ts">
  import { Plus } from 'lucide-svelte';
  import Select from '$lib/components/form/Select.svelte';
  import CreateAlbumModal from '$lib/components/albums/CreateAlbumModal.svelte';
  import { createAlbum, listAlbums } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { tooltip } from '$lib/actions/tooltip';
  import { t, m } from '$lib/utils/language';

  interface Props {
    albums: string[];
    selectedAlbum: string;
    disabled?: boolean;
    onAlbumsChange?: (albums: string[]) => void;
  }

  /* eslint-disable prefer-const */
  let {
    albums = $bindable(),
    selectedAlbum = $bindable(),
    disabled = false,
    onAlbumsChange,
  }: Props = $props();
  /* eslint-enable prefer-const */

  let showCreateModal = $state(false);

  function handleCreateClick() {
    showCreateModal = true;
  }

  async function handleSaveAlbum(albumName: string, title: string, description: string) {
    try {
      await createAlbum({
        album: albumName,
        title: title,
        description: description || undefined,
      });

      toast.success(`Album "${title}" created successfully`);

      // Reload albums list
      const response = await listAlbums();
      const newAlbums = response.data.map((a) => a.album);
      albums = newAlbums;

      // Select the newly created album
      selectedAlbum = albumName;

      // Notify parent if callback provided
      if (onAlbumsChange) {
        onAlbumsChange(newAlbums);
      }
    } catch (err) {
      handleError(err, {
        operation: 'Create album',
        component: 'AlbumDropdown',
      });
      throw err; // Re-throw so modal knows save failed
    }
  }
</script>

<div class="flex gap-2 items-end w-[98%]">
  <div class="flex-1">
    <Select id="album" label="Album" bind:value={selectedAlbum} required {disabled}>
      <option value="images">images (default)</option>
      {#each albums.filter((a) => a !== 'images') as album (album)}
        <option value={album}>{album}</option>
      {/each}
    </Select>
  </div>

  <button
    type="button"
    class="btn btn-square btn-primary"
    onclick={handleCreateClick}
    {disabled}
    aria-label={t(m.upload_createNewAlbum)}
    use:tooltip={t(m.upload_createNewAlbum)}
  >
    <Plus class="w-5 h-5" />
  </button>
</div>

<!-- Create Album Modal -->
<CreateAlbumModal bind:isOpen={showCreateModal} onSave={handleSaveAlbum} />
