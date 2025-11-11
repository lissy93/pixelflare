import type { Component } from 'svelte';

// Type for Svelte 5 components - more permissive to handle lucide-svelte icons
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type IconComponent = Component<any, any> | ((props: any) => any);

export interface MergedToastOptions {
  position:
    | 'top-start'
    | 'top-center'
    | 'top-end'
    | 'middle-start'
    | 'middle-center'
    | 'middle-end'
    | 'bottom-start'
    | 'bottom-center'
    | 'bottom-end';
  duration: number;
  dismissOnClick: boolean;
  icon?: string | IconComponent;
  props?: Record<string, unknown>;
}

export type ToastOptions = Partial<MergedToastOptions>;

export type ToastType = 'default' | 'info' | 'success' | 'warning' | 'error' | 'loading';

export interface Toast {
  id: number;
  message: string | IconComponent;
  type: ToastType;
  options: MergedToastOptions;
}
