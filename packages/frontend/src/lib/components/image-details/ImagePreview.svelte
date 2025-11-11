<script lang="ts">
  import type { ImageResource } from '$shared/types';
  import Modal from '$lib/components/ui/Modal.svelte';

  interface Props {
    image: ImageResource;
  }

  const { image }: Props = $props();
  let showModal = $state(false);

  function openModal() {
    showModal = true;
  }

  function closeModal() {
    showModal = false;
  }
</script>

<div class="card bg-base-200 shadow-lg h-fit">
  <figure class="p-4">
    <button
      type="button"
      onclick={openModal}
      class="w-full focus:outline-none focus:ring-2 focus:ring-primary rounded-lg"
    >
      <img
        src={image.urls.default}
        alt={image.alt || image.filename}
        class="w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
      />
    </button>
  </figure>
</div>

<!-- Image preview modal -->
<Modal bind:isOpen={showModal} title={image.filename} maxWidth="2xl" onClose={closeModal}>
  <div class="flex items-center justify-center">
    <img
      src={image.urls.default}
      alt={image.alt || image.filename}
      class="w-full h-auto object-contain rounded-lg"
    />
  </div>
</Modal>
