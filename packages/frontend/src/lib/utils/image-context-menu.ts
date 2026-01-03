import { Eye, ExternalLink, Link, Pencil, Trash2, Undo2, Trash } from 'lucide-svelte';
import { goto } from '$app/navigation';
import type { ContextMenuItem } from '$lib/components/ui/ContextMenu.svelte';
import type { ImageResource } from '$shared/types';
import toast from '$lib/components/ui/Toast';
import { t, m } from '$lib/utils/language';

export interface ImageContextMenuOptions {
  image: ImageResource;
  isDeleted?: boolean;
  isPendingDelete?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onRestore?: () => void;
  onPermanentDelete?: () => void;
}

export function getImageContextMenuItems(options: ImageContextMenuOptions): ContextMenuItem[] {
  const { image, isDeleted, isPendingDelete, onEdit, onDelete, onRestore, onPermanentDelete } =
    options;

  const handleView = () => {
    goto(`/app/albums/${image.album}/${image.filename}`);
  };

  const handleOpenInNewTab = () => {
    window.open(image.urls.default, '_blank');
  };

  const handleCopyDirectLink = async () => {
    try {
      await navigator.clipboard.writeText(image.urls.default);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Failed to copy link');
    }
  };

  // If deleted or pending delete, show restore options
  if (isDeleted || isPendingDelete) {
    const items: ContextMenuItem[] = [];

    if (onRestore) {
      items.push({
        label: 'Restore',
        icon: Undo2,
        action: onRestore,
      });
    }

    if (onPermanentDelete) {
      items.push({
        label: 'Permanently Delete',
        icon: Trash,
        action: onPermanentDelete,
        danger: true,
        separator: true,
      });
    }

    items.push(
      {
        label: t(m.images_view),
        icon: Eye,
        action: handleView,
      },
      {
        label: 'Open in new tab',
        icon: ExternalLink,
        action: handleOpenInNewTab,
      },
      {
        label: t(m.images_copy_url),
        icon: Link,
        action: handleCopyDirectLink,
      }
    );

    return items;
  }

  // Normal menu items
  const items: ContextMenuItem[] = [
    {
      label: t(m.images_view),
      icon: Eye,
      action: handleView,
    },
    {
      label: 'Open in new tab',
      icon: ExternalLink,
      action: handleOpenInNewTab,
    },
    {
      label: t(m.images_copy_url),
      icon: Link,
      action: handleCopyDirectLink,
    },
  ];

  if (onEdit) {
    items.push({
      label: 'Edit',
      icon: Pencil,
      action: onEdit,
      separator: true,
    });
  }

  if (onDelete) {
    items.push({
      label: 'Delete',
      icon: Trash2,
      action: onDelete,
      danger: true,
    });
  }

  return items;
}
