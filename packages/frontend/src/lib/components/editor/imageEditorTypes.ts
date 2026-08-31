import type { Image } from 'image-js';
import type { Component } from 'svelte';

export type Tool = 'rotate' | 'resize' | 'crop' | 'filters' | 'compress' | 'adjustments' | null;

export interface ImageState {
  image: Image | null;
  dataUrl: string;
}

export interface HistoryEntry {
  image: Image;
  dataUrl: string;
}

export interface ToolButton {
  id: Tool;
  icon: Component;
  label: string;
  onClick?: () => void;
}

export interface QuickActionButton {
  icon: Component;
  label: string;
  onClick: () => void;
}

export type FilterType = 'blur' | 'pixelate' | 'denoise';
export type PixelAlgorithm = 'center' | 'mean' | 'median';
export type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';
export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';
