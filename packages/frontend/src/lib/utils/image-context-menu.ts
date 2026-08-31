import {
  Eye,
  ExternalLink,
  Link,
  Pencil,
  Trash2,
  Undo2,
  Trash,
  ImagePlus,
  FolderInput,
  RefreshCw,
  Download,
} from '@lucide/svelte';
import { goto } from '$app/navigation';
import type { ContextMenuItem } from '$lib/components/ui/ContextMenu.svelte';
import type { ImageResource } from '$shared/types';
import toast from '$lib/components/ui/Toast';
import { handleError } from '$lib/utils/errors';
import { t, m } from '$lib/utils/language';
import { downloadImage } from '$lib/utils/download';

export interface ImageContextMenuOptions {
  image: ImageResource;
  isDeleted?: boolean;
  isPendingDelete?: boolean;
  onEdit?: () => void;
  onEditImage?: () => void;
  onMove?: () => void;
  onReplace?: () => void;
  onDelete?: () => void;
  onRestore?: () => void;
  onPermanentDelete?: () => void;
}

export function getImageContextMenuItems(options: ImageContextMenuOptions): ContextMenuItem[] {
  const {
    image,
    isDeleted,
    isPendingDelete,
    onEdit,
    onEditImage,
    onMove,
    onReplace,
    onDelete,
    onRestore,
    onPermanentDelete,
  } = options;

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
    } catch (err) {
      handleError(err, {
        operation: 'Copy link',
        component: 'ImageContextMenu',
        toast: 'Failed to copy link',
      });
    }
  };

  const handleDownload = async () => {
    try {
      await downloadImage(image.urls.default, image.filename);
      toast.success('Download started');
    } catch (err) {
      handleError(err, {
        operation: 'Download image',
        component: 'ImageContextMenu',
        toast: 'Failed to download image',
      });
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
      },
      {
        label: 'Download Image',
        icon: Download,
        action: handleDownload,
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
    {
      label: 'Download Image',
      icon: Download,
      action: handleDownload,
    },
  ];

  if (onEdit) {
    items.push({
      label: 'Edit Info',
      icon: Pencil,
      action: onEdit,
      separator: true,
    });
  }

  if (onEditImage) {
    items.push({
      label: 'Edit Image',
      icon: ImagePlus,
      action: onEditImage,
    });
  }

  if (onMove) {
    items.push({
      label: 'Move',
      icon: FolderInput,
      action: onMove,
    });
  }

  if (onReplace) {
    items.push({
      label: 'Replace',
      icon: RefreshCw,
      action: onReplace,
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
