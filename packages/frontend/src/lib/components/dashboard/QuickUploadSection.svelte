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
      try {
        if (uppy) await importImageFromURL(uppy, url);
      } catch {
        // Already handled
      }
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

      uppyStore.setInstance(newUppy);
    }
  });

  // Always attach files-added handler (whether Uppy is new or existing)
  // This ensures navigation to upload page whenever files are added
  $effect(() => {
    if (!uppy) return;

    const handleFilesAdded = () => {
      // Navigate to upload page when files are added on homepage
      setTimeout(() => goto('/app/upload'), UI_NAVIGATION_DELAY_MS);
    };
    uppy.on('files-added', handleFilesAdded);
    return () => {
      uppy.off('files-added', handleFilesAdded);
    };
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
