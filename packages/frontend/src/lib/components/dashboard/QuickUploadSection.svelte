<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { UI_NAVIGATION_DELAY_MS } from '@pixflare/config';
  import CollapsibleSection from './CollapsibleSection.svelte';
  import CustomDropzone from '$lib/components/upload/CustomDropzone.svelte';
  import ImportFromURLModal from '$lib/components/upload/ImportFromURLModal.svelte';
  import {
    createUppy,
    sanitizeFilename,
    importImageFromURL,
    importManyImages,
    handleImagePaste,
    onWindow,
  } from '$lib/utils/uploadHelpers';
  import { uploadStore } from '$lib/stores/upload.svelte';
  import { uppyStore } from '$lib/stores/uppy.svelte';
  import { t, m } from '$lib/utils/language';
  import { isSectionCollapsed } from '$lib/utils/homepage-sections';
  import { getUploadDefaults } from '$lib/utils/userSettings';

  let showImportModal = $state(false);

  const title = $derived.by(() => t(m.dashboard_quickUpload_title));

  // Use global uppy instance
  const uppy = $derived(uppyStore.instance);

  const dropzoneHandlers = {
    onImportFromURL: () => (showImportModal = true),
    onActualImportFromURL: async (url: string) => {
      if (uppy) await importImageFromURL(uppy, url);
    },
    onActualBulkImport: async (urls: string[]) => {
      if (uppy) await importManyImages(uppy, urls);
    },
  };

  onMount(() => {
    // Create or reuse existing uppy instance
    if (!uppyStore.instance) {
      // Load user's saved upload defaults from localStorage
      const savedDefaults = getUploadDefaults();

      const newUppy = createUppy(uploadStore, sanitizeFilename, () => ({
        tags: [],
        nsfw: false,
        license: savedDefaults.license || 'none',
        visibility: savedDefaults.visibility || 'unlisted',
        expiration: savedDefaults.expiration || 'forever',
        stripMetadata: savedDefaults.stripMetadata,
        preserveExtension: savedDefaults.preserveExtension,
      }));

      // When files are added, redirect to upload page
      newUppy.on('files-added', () => {
        if (uploadStore.files.length > 0) {
          // Small delay to ensure files are synced to store before navigation
          setTimeout(() => goto('/app/upload'), UI_NAVIGATION_DELAY_MS);
        }
      });

      uppyStore.setInstance(newUppy);
    }
  });

  // Global paste event listener
  $effect(() => {
    const off = onWindow('paste', (e) => handleImagePaste(e, uppy));
    return () => off();
  });
</script>

<CollapsibleSection id="quick-upload" {title} defaultCollapsed={isSectionCollapsed('quick-upload')}>
  <CustomDropzone {uppy} lessPadding hideButtons {...dropzoneHandlers} />
</CollapsibleSection>

<!-- Import from URL Modal -->
<ImportFromURLModal
  bind:isOpen={showImportModal}
  onImport={dropzoneHandlers.onActualImportFromURL}
  onBulkImport={dropzoneHandlers.onActualBulkImport}
  onCancel={() => (showImportModal = false)}
/>
