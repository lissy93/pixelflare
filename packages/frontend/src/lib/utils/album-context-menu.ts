import { Eye, Pencil, Trash2, Download, ExternalLink, ImagePlus, Link, Star } from '@lucide/svelte';
import { goto } from '$app/navigation';
import type { ContextMenuItem } from '$lib/components/ui/ContextMenu.svelte';
import type { AlbumResource } from '$shared/types';
import { downloadAlbum } from '$lib/actions/album-actions';
import { authStore } from '$lib/stores/auth.svelte';
import toast from '$lib/components/ui/Toast';
import { handleError } from '$lib/utils/errors';
import { t, m } from '$lib/utils/language';

export interface AlbumContextMenuOptions {
  album: AlbumResource;
  onEdit?: () => void;
  onDelete?: () => void;
  onToggleFavourite?: () => void;
}

export function getAlbumContextMenuItems(options: AlbumContextMenuOptions): ContextMenuItem[] {
  const { album, onEdit, onDelete, onToggleFavourite } = options;

  const handleView = () => {
    goto(`/app/albums/${album.album}`);
  };

  const handleOpenNewTab = () => {
    window.open(`/app/albums/${album.album}`, '_blank');
  };

  const handleCopyPublicLink = () => {
    const owner = authStore.userInfo?.owner || authStore.mockUser?.owner;
    if (!owner) return;
    const publicUrl = `${window.location.origin}/u/${owner}/${album.album}`;
    navigator.clipboard.writeText(publicUrl).then(
      () => toast.success('Public link copied to clipboard'),
      (err) =>
        handleError(err, {
          operation: 'Copy public link',
          component: 'AlbumContextMenu',
          toast: 'Failed to copy to clipboard',
        })
    );
  };

  const handleDownload = () => {
    downloadAlbum(album.album, album.title, album.count);
  };

  const handleUpload = () => {
    goto(`/app/upload?album=${album.album}`);
  };

  const items: ContextMenuItem[] = [
    { label: 'View Album', icon: Eye, action: handleView },
    { label: 'Open in New Tab', icon: ExternalLink, action: handleOpenNewTab },
  ];

  if (album.permission === 'public') {
    items.push({ label: 'Copy Public Link', icon: Link, action: handleCopyPublicLink });
  }

  items.push({ label: t(m.upload_uploadImage), icon: ImagePlus, action: handleUpload });
  items.push({ label: 'Download Album', icon: Download, action: handleDownload });

  if (onToggleFavourite) {
    items.push({
      label: album.is_favourited ? t(m.albums_removeFromFavourites) : t(m.albums_addToFavourites),
      icon: Star,
      action: onToggleFavourite,
    });
  }

  if (onEdit) {
    items.push({ label: 'Edit Album', icon: Pencil, action: onEdit, separator: true });
  }

  if (onDelete) {
    items.push({ label: 'Delete Album', icon: Trash2, action: onDelete, danger: true });
  }

  return items;
}
