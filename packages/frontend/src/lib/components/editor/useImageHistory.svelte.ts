import { Image } from 'image-js';
import type { HistoryEntry, ImageState } from './imageEditorTypes';
import { createDataUrl } from './imageEditorUtils';

const MAX_HISTORY_ENTRIES = 20;

/**
 * Svelte 5 rune for managing image editing history with undo/redo support
 */
export function useImageHistory() {
  let history = $state<HistoryEntry[]>([]);
  let historyIndex = $state(-1);
  let currentState = $state<ImageState>({ image: null, dataUrl: '' });

  /**
   * Adds an entry to history, removing any future entries if not at the end
   */
  function addToHistory(img: Image, dataUrl: string) {
    // Remove any future history if we're not at the end
    if (historyIndex < history.length - 1) {
      history = history.slice(0, historyIndex + 1);
    }

    history.push({ image: img.clone(), dataUrl });
    historyIndex = history.length - 1;

    // Limit history to MAX_HISTORY_ENTRIES
    if (history.length > MAX_HISTORY_ENTRIES) {
      history.shift();
      historyIndex--;
    }
  }

  /**
   * Updates the current image and adds it to history
   */
  async function updateImage(newImage: Image) {
    const dataUrl = await createDataUrl(newImage);
    currentState = { image: newImage, dataUrl };
    addToHistory(newImage, dataUrl);
  }

  /**
   * Undoes the last operation
   */
  function undo() {
    if (historyIndex > 0) {
      historyIndex--;
      const entry = history[historyIndex];
      currentState = { image: entry.image.clone(), dataUrl: entry.dataUrl };
    }
  }

  /**
   * Redoes an undone operation
   */
  function redo() {
    if (historyIndex < history.length - 1) {
      historyIndex++;
      const entry = history[historyIndex];
      currentState = { image: entry.image.clone(), dataUrl: entry.dataUrl };
    }
  }

  /**
   * Sets the current state directly (for initial load or preview updates)
   */
  function setCurrentState(state: ImageState) {
    currentState = state;
  }

  /**
   * Gets the history array (for cleanup)
   */
  function getHistory() {
    return history;
  }

  return {
    get currentState() {
      return currentState;
    },
    get history() {
      return history;
    },
    get historyIndex() {
      return historyIndex;
    },
    addToHistory,
    updateImage,
    undo,
    redo,
    setCurrentState,
    getHistory,
  };
}
