/**
 * Toast state management using Svelte 5 runes
 */

import {
  Info as InfoIcon,
  Check as SuccessIcon,
  TriangleAlert as WarningIcon,
  X as ErrorIcon,
  Loader as LoadingIcon,
} from 'lucide-svelte';
import type { IconComponent, MergedToastOptions, Toast, ToastOptions, ToastType } from './types';
import { handleError, getUserMessage } from '$lib/utils/errors';

// Svelte 5 state using runes
export const toasts = $state<Toast[]>([]);

const defaultOptions: {
  position: MergedToastOptions['position'];
  duration: MergedToastOptions['duration'];
  icons: { [type in ToastType]?: IconComponent };
  dismissOnClick: boolean;
} = {
  position: 'bottom-end',
  duration: 5000,
  icons: {
    default: undefined,
    info: InfoIcon as unknown as IconComponent,
    success: SuccessIcon as unknown as IconComponent,
    warning: WarningIcon as unknown as IconComponent,
    error: ErrorIcon as unknown as IconComponent,
    loading: LoadingIcon as unknown as IconComponent,
  },
  dismissOnClick: true,
};

let toastId = 0;
const timeouts = new Map<number, ReturnType<typeof setTimeout>>();

function mergeToastOptions(type: ToastType, options?: ToastOptions): MergedToastOptions {
  return {
    position: options?.position ?? defaultOptions.position,
    duration: options?.duration ?? defaultOptions.duration,
    icon: options?.icon ?? defaultOptions.icons[type],
    dismissOnClick: options?.dismissOnClick ?? defaultOptions.dismissOnClick,
    props: options?.props,
  };
}

function removeToastAfterDelay(id: number, delay: number) {
  // Clear existing timeout if any
  const existingTimeout = timeouts.get(id);
  if (existingTimeout) {
    clearTimeout(existingTimeout);
    timeouts.delete(id);
  }

  if (delay > 0) {
    const timeout = setTimeout(() => {
      dismiss(id);
      timeouts.delete(id);
    }, delay);
    timeouts.set(id, timeout);
  }
}

function createToast(message: Toast['message'], type: ToastType, options?: ToastOptions): number {
  try {
    const id = toastId++;
    const mergedOptions = mergeToastOptions(type, options);

    toasts.push({
      id,
      message,
      type,
      options: mergedOptions,
    });

    removeToastAfterDelay(id, mergedOptions.duration);
    return id;
  } catch (error) {
    // Fallback if toast creation fails - log to console
    handleError(error, { operation: 'Create toast' });
    console.error('Failed to create toast:', message);
    return -1;
  }
}

function updateToast(
  id: number,
  message: Toast['message'],
  type: ToastType,
  options?: ToastOptions
) {
  try {
    const index = toasts.findIndex((t) => t.id === id);
    if (index !== -1) {
      const mergedOptions = mergeToastOptions(type, options);
      toasts[index] = {
        id,
        message,
        type,
        options: mergedOptions,
      };
      removeToastAfterDelay(id, mergedOptions.duration);
    }
  } catch (error) {
    handleError(error, { operation: 'Update toast' });
  }
}

function instanceOfComponent(object: unknown): object is IconComponent {
  return typeof object === 'function';
}

function setDefaultToastOptions(options: {
  position?: MergedToastOptions['position'];
  duration?: MergedToastOptions['duration'];
  icons?: { [type in ToastType]?: IconComponent };
  dismissOnClick?: boolean;
}) {
  if (options.position) defaultOptions.position = options.position;
  if (options.duration) defaultOptions.duration = options.duration;
  if (options.icons) {
    defaultOptions.icons = {
      ...defaultOptions.icons,
      ...options.icons,
    };
  }
  if (options.dismissOnClick !== undefined) {
    defaultOptions.dismissOnClick = options.dismissOnClick;
  }
}

function clear() {
  // Clear all timeouts
  timeouts.forEach((timeout) => clearTimeout(timeout));
  timeouts.clear();
  // Clear toasts
  toasts.length = 0;
}

export function dismiss(id: number) {
  try {
    const index = toasts.findIndex((t) => t.id === id);
    if (index !== -1) {
      toasts.splice(index, 1);
    }
    // Clear timeout
    const timeout = timeouts.get(id);
    if (timeout) {
      clearTimeout(timeout);
      timeouts.delete(id);
    }
  } catch (error) {
    handleError(error, { operation: 'Dismiss toast' });
  }
}

/**
 * Display a toast.
 * @param message The message to display in the toast. Can be a string or a Svelte component.
 * @param options Options to customize the toast.
 * @returns The ID of the created toast.
 */
const toast = (message: Toast['message'], options?: ToastOptions) =>
  createToast(message, 'default', options);

/**
 * Display an info toast.
 */
toast.info = (message: Toast['message'], options?: ToastOptions) =>
  createToast(message, 'info', options);

/**
 * Display a success toast.
 */
toast.success = (message: Toast['message'], options?: ToastOptions) =>
  createToast(message, 'success', options);

/**
 * Display a warning toast.
 */
toast.warning = (message: Toast['message'], options?: ToastOptions) =>
  createToast(message, 'warning', options);

/**
 * Display an error toast.
 */
toast.error = (message: Toast['message'], options?: ToastOptions) =>
  createToast(message, 'error', options);

toast.warn = (message: Toast['message'], options?: ToastOptions) =>
  createToast(message, 'warning', options);

/**
 * Display an error toast from an unknown error (auto-converts to user-friendly message)
 */
toast.fromError = (error: unknown, options?: ToastOptions) => {
  try {
    const userMessage = getUserMessage(error);
    return createToast(userMessage, 'error', {
      duration: 7000, // Longer duration for errors
      ...options,
    });
  } catch (err) {
    handleError(err, { operation: 'Create error toast' });
    return createToast('An error occurred', 'error', options);
  }
};

/**
 * Wrap a promise to display a loading toast while the promise is pending.
 */
toast.promise = async <T>(
  promise: Promise<T>,
  messages: {
    loading: Toast['message'];
    success: Toast['message'] | ((arg: T) => Toast['message']);
    error: Toast['message'] | ((arg: unknown) => Toast['message']);
  },
  options?: ToastOptions
): Promise<T> => {
  const id = createToast(messages.loading, 'loading', {
    ...options,
    icon: LoadingIcon as unknown as IconComponent,
    duration: 0,
  });

  try {
    const data = await promise;
    let successMessage: Toast['message'];
    if (typeof messages.success === 'string' || instanceOfComponent(messages.success)) {
      successMessage = messages.success;
    } else {
      // Type assertion needed because TypeScript can't narrow the union type properly
      successMessage = (messages.success as (arg: T) => Toast['message'])(data);
    }

    updateToast(id, successMessage, 'success', options);
    return data;
  } catch (error) {
    let errorMessage: Toast['message'];
    if (typeof messages.error === 'string' || instanceOfComponent(messages.error)) {
      errorMessage = messages.error;
    } else {
      // Type assertion needed because TypeScript can't narrow the union type properly
      errorMessage = (messages.error as (arg: unknown) => Toast['message'])(error);
    }

    updateToast(id, errorMessage, 'error', { duration: 7000, ...options });
    throw error; // Re-throw to allow caller to handle
  }
};

/**
 * Set default options for toasts.
 */
toast.setDefaultOptions = setDefaultToastOptions;

/**
 * Clear all toasts.
 */
toast.clear = clear;

/**
 * Dismiss a toast.
 */
toast.dismiss = dismiss;

export default toast;
