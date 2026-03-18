/**
 * Reusable multi-select manager with shift+click range selection,
 * ctrl+click toggle, keyboard shortcuts, and stale-selection cleanup.
 */
export function createSelectionManager<T extends { id: string }>(getItems: () => T[]) {
  let selectedIds = $state<Set<string>>(new Set());
  let lastSelectedIndex = $state<number | null>(null);
  let rangePreview = $state<Set<string>>(new Set());

  const selectedItems = $derived(getItems().filter((item) => selectedIds.has(item.id)));

  function toggleSelection(id: string, shiftKey = false, ctrlKey = false) {
    const items = getItems();
    const currentIndex = items.findIndex((item) => item.id === id);

    if (shiftKey && lastSelectedIndex !== null && currentIndex !== -1) {
      const newSelection = new Set(selectedIds);
      const start = Math.min(lastSelectedIndex, currentIndex);
      const end = Math.max(lastSelectedIndex, currentIndex);
      for (let i = start; i <= end; i++) {
        newSelection.add(items[i].id);
      }
      selectedIds = newSelection;
      rangePreview = new Set();
    } else if (ctrlKey || shiftKey) {
      const newSelection = new Set(selectedIds);
      if (newSelection.has(id)) {
        newSelection.delete(id);
      } else {
        newSelection.add(id);
        lastSelectedIndex = currentIndex;
      }
      selectedIds = newSelection;
    } else {
      const newSelection = new Set(selectedIds);
      if (newSelection.has(id)) {
        newSelection.delete(id);
        lastSelectedIndex = null;
      } else {
        newSelection.add(id);
        lastSelectedIndex = currentIndex;
      }
      selectedIds = newSelection;
    }
  }

  function updateRangePreview(id: string, shiftKey: boolean) {
    if (!shiftKey || lastSelectedIndex === null) {
      rangePreview = new Set();
      return;
    }
    const items = getItems();
    const currentIndex = items.findIndex((item) => item.id === id);
    if (currentIndex === -1) return;

    const preview = new Set<string>();
    const start = Math.min(lastSelectedIndex, currentIndex);
    const end = Math.max(lastSelectedIndex, currentIndex);
    for (let i = start; i <= end; i++) {
      if (!selectedIds.has(items[i].id)) {
        preview.add(items[i].id);
      }
    }
    rangePreview = preview;
  }

  function clearSelection() {
    selectedIds = new Set();
    lastSelectedIndex = null;
    rangePreview = new Set();
  }

  function selectAll() {
    selectedIds = new Set(getItems().map((item) => item.id));
  }

  // Clean up selections for items that no longer exist
  $effect(() => {
    const itemIds = new Set(getItems().map((item) => item.id));
    let hasStale = false;
    for (const id of selectedIds) {
      if (!itemIds.has(id)) {
        hasStale = true;
        break;
      }
    }
    if (hasStale) {
      const cleaned = new Set<string>();
      for (const id of selectedIds) {
        if (itemIds.has(id)) cleaned.add(id);
      }
      selectedIds = cleaned;
    }
  });

  // Keyboard shortcuts
  $effect(() => {
    const items = getItems();
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'a' && items.length > 0) {
        e.preventDefault();
        selectAll();
      }
      if (e.key === 'Escape' && selectedIds.size > 0) {
        e.preventDefault();
        clearSelection();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return {
    get selectedIds() {
      return selectedIds;
    },
    get lastSelectedIndex() {
      return lastSelectedIndex;
    },
    get rangePreview() {
      return rangePreview;
    },
    get selectedItems() {
      return selectedItems;
    },
    toggleSelection,
    updateRangePreview,
    clearSelection,
    selectAll,
  };
}
