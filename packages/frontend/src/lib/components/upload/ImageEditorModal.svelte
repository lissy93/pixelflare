<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';

  interface Props {
    open: boolean;
    imageUrl: string;
    imageName: string;
    onSave: (blob: Blob) => void;
    onClose: () => void;
  }

  let { open = $bindable(), imageUrl, imageName, onSave, onClose }: Props = $props();

  let editorContainer: HTMLDivElement;
  let editor: any = null;
  let FilerobotImageEditor: any = null;
  let loading = $state(true);

  /**
   * Get DaisyUI theme colors from CSS variables and convert to Filerobot theme
   */
  function getDaisyUITheme() {
    if (!browser) return {};

    // Helper to convert CSS variable to actual computed color
    const getColor = (varName: string, alpha: number = 1): string => {
      // Create a temporary element to get computed color
      const temp = document.createElement('div');
      temp.style.backgroundColor = `oklch(var(${varName}) / ${alpha})`;
      temp.style.display = 'none';
      document.body.appendChild(temp);
      const color = getComputedStyle(temp).backgroundColor;
      document.body.removeChild(temp);
      return color || '#000000';
    };

    return {
      palette: {
        // Backgrounds
        'bg-primary': getColor('--b1'),
        'bg-secondary': getColor('--b2'),
        'bg-primary-active': getColor('--b3'),

        // Accents
        'accent-primary': getColor('--p'),
        'accent-primary-active': getColor('--pf'),

        // Icons
        'icons-primary': getColor('--bc'),
        'icons-secondary': getColor('--bc', 0.6),

        // Borders
        'borders-secondary': getColor('--bc', 0.1),
        'borders-primary': getColor('--bc', 0.2),
        'borders-strong': getColor('--bc', 0.3),

        // Shadows
        'light-shadow': getColor('--bc', 0.1),

        // States
        'warning': getColor('--wa'),
      },
      typography: {
        fontFamily: getComputedStyle(document.documentElement).getPropertyValue('font-family') || 'system-ui, sans-serif',
      },
    };
  }

  onMount(async () => {
    if (browser) {
      try {
        const module = await import('filerobot-image-editor');
        FilerobotImageEditor = module.default;
        loading = false;
      } catch (error) {
        console.error('Failed to load image editor:', error);
        loading = false;
      }
    }
  });

  $effect(() => {
    console.log('Effect check:', { open, hasContainer: !!editorContainer, hasUrl: !!imageUrl, hasEditor: !!FilerobotImageEditor, loading });

    if (open && editorContainer && imageUrl && FilerobotImageEditor && !loading) {
      console.log('Initializing editor');
      initializeEditor();
    }

    return () => {
      cleanupEditor();
    };
  });

  function initializeEditor() {
    if (editor) return;

    try {
      const { TABS, TOOLS } = FilerobotImageEditor;
      const theme = getDaisyUITheme();

      const config = {
        source: imageUrl,
        onSave: (editedImageObject: any) => {
          handleSaveImage(editedImageObject);
        },
        theme,
        annotationsCommon: {
          fill: '#ff0000'
        },
        Text: { text: 'Add text...' },
        Rotate: { angle: 90, componentType: 'slider' },
        Crop: {
          presetsItems: [
            { titleKey: 'classicTv', descriptionKey: '4:3', ratio: 4 / 3 },
            { titleKey: 'cinemascope', descriptionKey: '21:9', ratio: 21 / 9 },
          ],
          presetsFolders: [
            {
              titleKey: 'socialMedia',
              groups: [
                {
                  titleKey: 'facebook',
                  items: [
                    { titleKey: 'profile', width: 180, height: 180, descriptionKey: 'fbProfileSize' },
                    { titleKey: 'coverPhoto', width: 820, height: 312, descriptionKey: 'fbCoverPhotoSize' },
                  ],
                },
              ],
            },
          ],
        },
        tabsIds: [TABS.ADJUST, TABS.ANNOTATE, TABS.WATERMARK, TABS.FILTERS, TABS.FINETUNE, TABS.RESIZE],
        defaultTabId: TABS.ANNOTATE,
        defaultToolId: TOOLS.TEXT,
        savingPixelRatio: 4,
        previewPixelRatio: window.devicePixelRatio || 1,
      };

      editor = new FilerobotImageEditor(editorContainer, config);

      editor.render({
        onClose: (closingReason: string) => {
          handleClose();
        }
      });
    } catch (error) {
      console.error('Failed to initialize editor:', error);
    }
  }

  async function handleSaveImage(editedImageObject: any) {
    try {
      // Convert the image to blob
      const response = await fetch(editedImageObject.imageBase64);
      const blob = await response.blob();

      onSave(blob);
      handleClose();
    } catch (error) {
      console.error('Error saving image:', error);
    }
  }

  function cleanupEditor() {
    if (editor) {
      try {
        editor.terminate();
      } catch (e) {
        console.error('Error terminating editor:', e);
      }
      editor = null;
    }
  }

  function handleClose() {
    cleanupEditor();
    onClose();
  }

  onDestroy(() => {
    cleanupEditor();
  });
</script>

{#if open}
  <dialog class="modal modal-open">
    <div class="modal-box max-w-7xl w-full h-[90vh] p-0 relative">
      {#if loading}
        <div class="flex items-center justify-center h-full">
          <span class="loading loading-spinner loading-lg"></span>
        </div>
      {:else}
        <!-- Editor Container -->
        <div bind:this={editorContainer} class="w-full h-full"></div>
      {/if}
    </div>

    <!-- Backdrop -->
    <form method="dialog" class="modal-backdrop">
      <button type="button" onclick={handleClose}>close</button>
    </form>
  </dialog>
{/if}

<style>
  :global(.FIE_root) {
    width: 100% !important;
    height: 100% !important;
  }

  /* Left sidebar tabs */
  :global(.FIE_main-container .FIE_tabs.FIE_tabs) {
    background-color: oklch(var(--b2)) !important;
    border-right: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab) {
    background-color: transparent !important;
    color: oklch(var(--bc)) !important;
    border: none !important;
    transition: all 0.2s !important;
  }

  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab:hover) {
    background-color: oklch(var(--b3)) !important;
    color: oklch(var(--bc)) !important;
  }

  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab:hover svg),
  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab:hover .SfxLabel-text) {
    color: oklch(var(--bc)) !important;
    fill: oklch(var(--bc)) !important;
  }

  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab[aria-selected="true"]) {
    background-color: oklch(var(--p)) !important;
    color: oklch(var(--pc)) !important;
  }

  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab[aria-selected="true"]:hover) {
    background-color: oklch(var(--pf)) !important;
    color: oklch(var(--pc)) !important;
  }

  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab[aria-selected="true"] svg),
  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab[aria-selected="true"] .SfxLabel-text) {
    color: oklch(var(--pc)) !important;
    fill: oklch(var(--pc)) !important;
  }

  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab[aria-selected="true"]:hover svg),
  :global(.FIE_main-container .FIE_tabs .FIE_tab.FIE_tab[aria-selected="true"]:hover .SfxLabel-text) {
    color: oklch(var(--pc)) !important;
    fill: oklch(var(--pc)) !important;
  }

  /* Top toolbar */
  :global(.FIE_topbar) {
    background-color: oklch(var(--b2)) !important;
    border-bottom: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  /* Tool options panel */
  :global(.FIE_tool-options-wrapper),
  :global(.FIE_tools-bar-wrapper) {
    background-color: oklch(var(--b1)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  /* Input fields */
  :global(.FIE_root input[type="text"]),
  :global(.FIE_root input[type="number"]),
  :global(.FIE_root input),
  :global(.FIE_root textarea),
  :global(.SfxInput-root input),
  :global(.SfxInput-root),
  :global(.SfxSelect-root),
  :global(.SfxInput-Base input),
  :global(.SfxTextarea-Textarea textarea) {
    background-color: oklch(var(--b3)) !important;
    color: oklch(var(--bc)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  :global(.FIE_root input[type="text"]:focus),
  :global(.FIE_root input[type="number"]:focus),
  :global(.FIE_root input:focus),
  :global(.FIE_root textarea:focus),
  :global(.SfxInput-root input:focus),
  :global(.SfxInput-root:focus-within),
  :global(.SfxSelect-root:focus-within),
  :global(.SfxInput-Base input:focus),
  :global(.SfxTextarea-Textarea textarea:focus) {
    border-color: oklch(var(--p)) !important;
    outline: none !important;
  }

  /* Buttons */
  :global(.FIE_root button) {
    background-color: oklch(var(--b3)) !important;
    color: oklch(var(--bc)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  :global(.FIE_root button:hover) {
    background-color: oklch(var(--b2)) !important;
  }

  :global(.FIE_root button[aria-selected="true"]),
  :global(.FIE_root button.FIE_active) {
    background-color: oklch(var(--p)) !important;
    color: oklch(var(--pc)) !important;
    border-color: oklch(var(--p)) !important;
  }

  /* Primary action buttons */
  :global(.FIE_root button[color="primary"]),
  :global(.FIE_topbar-save-button) {
    background-color: oklch(var(--p)) !important;
    color: oklch(var(--pc)) !important;
  }

  :global(.FIE_root button[color="primary"]:hover),
  :global(.FIE_topbar-save-button:hover) {
    background-color: oklch(var(--pf)) !important;
  }

  /* Icons - ensure they inherit color */
  :global(.FIE_root svg) {
    fill: currentColor !important;
    color: oklch(var(--bc)) !important;
  }

  :global(.FIE_root button svg),
  :global(.FIE_tab svg),
  :global(.FIE_root .FIE_icon svg) {
    fill: currentColor !important;
    color: inherit !important;
  }

  /* Canvas background */
  :global(.konvajs-content),
  :global(.FIE_canvas-container) {
    background-color: oklch(var(--b1)) !important;
  }

  /* Main canvas area */
  :global(.FIE_canvas-node) {
    background: repeating-conic-gradient(
      oklch(var(--b2)) 0% 25%,
      oklch(var(--b3)) 0% 50%
    ) 50% / 20px 20px !important;
  }

  /* Sliders */
  :global(.FIE_root input[type="range"]) {
    background-color: oklch(var(--b3)) !important;
  }

  :global(.FIE_root input[type="range"]::-webkit-slider-thumb) {
    background-color: oklch(var(--p)) !important;
  }

  :global(.FIE_root input[type="range"]::-moz-range-thumb) {
    background-color: oklch(var(--p)) !important;
  }

  /* Dropdowns and selects */
  :global(.FIE_root select) {
    background-color: oklch(var(--b3)) !important;
    color: oklch(var(--bc)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  /* Labels and text */
  :global(.FIE_root label),
  :global(.FIE_root .FIE_label),
  :global(.FIE_root span) {
    color: oklch(var(--bc)) !important;
  }

  /* Tooltips */
  :global(.FIE_root .FIE_tooltip) {
    background-color: oklch(var(--b1)) !important;
    color: oklch(var(--bc)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  /* Panels and sections */
  :global(.FIE_root .FIE_panel),
  :global(.FIE_root .FIE_section) {
    background-color: oklch(var(--b2)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  /* Separator lines */
  :global(.FIE_root hr),
  :global(.FIE_root .FIE_separator) {
    border-color: oklch(var(--bc) / 0.2) !important;
  }

  /* Close button */
  :global(.FIE_topbar-close-button) {
    color: oklch(var(--bc)) !important;
  }

  :global(.FIE_topbar-close-button:hover) {
    color: oklch(var(--er)) !important;
    background-color: oklch(var(--er) / 0.1) !important;
  }

  /* Save Modal */
  :global(.SfxModal-Wrapper > .SfxModal-Container.SfxModal-Container) {
    background-color: oklch(var(--b1)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
    border-radius: var(--rounded-box, 1rem) !important;
  }

  :global(.SfxModal-Container > .SfxModal-root.SfxModal-root) {
    background-color: oklch(var(--b2)) !important;
    border-radius: var(--rounded-box, 1rem) !important;
  }

  :global(.SfxModal-Wrapper > .SfxModal-Overlay.SfxModal-Overlay) {
    background-color: oklch(var(--bc) / 0.3) !important;
  }

  :global(.SfxModal-Container .SfxModalTitle-LabelPrimary),
  :global(.SfxModal-Container .SfxModalTitle-LabelSecondary),
  :global(.SfxModal-Container.SfxModal-Container h2),
  :global(.SfxModal-Container.SfxModal-Container h3),
  :global(.SfxModal-Container.SfxModal-Container h4),
  :global(.SfxModal-Container.SfxModal-Container p),
  :global(.SfxModal-Container.SfxModal-Container label),
  :global(.SfxModal-Container.SfxModal-Container span) {
    color: oklch(var(--bc)) !important;
  }

  :global(.SfxModal-Container .SfxButton-root.SfxButton-root) {
    background-color: oklch(var(--b3)) !important;
    color: oklch(var(--bc)) !important;
    border: 1px solid oklch(var(--bc) / 0.2) !important;
  }

  :global(.SfxModal-Container .SfxButton-root.SfxButton-root:hover) {
    background-color: oklch(var(--b1)) !important;
  }

  :global(.SfxModal-Container .SfxButton-root.SfxButton-root .SfxButton-Label) {
    color: oklch(var(--bc)) !important;
  }

  :global(.SfxModal-Container .SfxButton-root.SfxButton-root[color="warning-primary"]),
  :global(.SfxModal-Container .SfxButton-root.SfxButton-root[color="primary"]) {
    background-color: oklch(var(--p)) !important;
    color: oklch(var(--pc)) !important;
    border-color: oklch(var(--p)) !important;
  }

  :global(.SfxModal-Container .SfxButton-root.SfxButton-root[color="warning-primary"]:hover),
  :global(.SfxModal-Container .SfxButton-root.SfxButton-root[color="primary"]:hover) {
    background-color: oklch(var(--pf)) !important;
  }

  :global(.SfxModal-Container .SfxButton-root.SfxButton-root[color="warning-primary"] .SfxButton-Label),
  :global(.SfxModal-Container .SfxButton-root.SfxButton-root[color="primary"] .SfxButton-Label) {
    color: oklch(var(--pc)) !important;
  }

  :global(.SfxModal-Container .SfxModalTitle-Icon svg),
  :global(.SfxModal-Container .SfxCrossButton-root svg) {
    color: oklch(var(--bc)) !important;
    fill: oklch(var(--bc)) !important;
  }

  /* Saving/Processing Dialog */
  :global(.FIE_spinner-wrapper),
  :global(.FIE_processing-wrapper),
  :global(.SfxSpinner-root),
  :global([class*="Spinner"]) {
    background-color: oklch(var(--b1)) !important;
  }

  :global(.FIE_spinner-wrapper),
  :global(.FIE_processing-wrapper) {
    border: 1px solid oklch(var(--bc) / 0.2) !important;
    border-radius: var(--rounded-box, 1rem) !important;
  }

  :global(.FIE_spinner-wrapper p),
  :global(.FIE_processing-wrapper p),
  :global(.SfxSpinner-root p),
  :global(.SfxSpinner-root span) {
    color: oklch(var(--bc)) !important;
  }

  :global(.FIE_spinner),
  :global(.FIE_spinner-icon),
  :global(.SfxSpinner-root svg),
  :global(.SfxSpinner-root circle) {
    color: oklch(var(--p)) !important;
    stroke: oklch(var(--p)) !important;
    border-color: oklch(var(--p)) !important;
  }
</style>
