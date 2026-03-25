import { listAlbums } from '$lib/api/client';
import { handleWarn } from '$lib/utils/errors';
import type { AlbumResource } from '$shared/types';

/**
 * Handles shared read-only state for albums across the app
 * So, the Album list gets fetched once to use across all screens,
 * and we only re-fetch when user makes an album change
 */
class AlbumsStore {
  albums = $state<AlbumResource[]>([]);
  loading = $state(false);
  loaded = $state(false);

  /** Get list of all user's albums */
  async fetch() {
    if (this.loaded || this.loading) return;
    this.loading = true;
    try {
      const response = await listAlbums();
      this.albums = response.data;
      this.loaded = true;
    } catch (err) {
      handleWarn(err, { operation: 'load albums', component: 'AlbumsStore' });
    } finally {
      this.loading = false;
    }
  }

  /** Seed store with SSR data to avoid a client-side re-fetch */
  seed(albums: AlbumResource[]) {
    if (this.loaded) return;
    this.albums = albums;
    this.loaded = true;
  }

  /** Force refresh (after mutations) */
  async refresh() {
    this.loaded = false;
    this.loading = false;
    await this.fetch();
  }

  /** Return total num of albums */
  get count() {
    return this.albums.length;
  }
}

export const albumsStore = new AlbumsStore();
