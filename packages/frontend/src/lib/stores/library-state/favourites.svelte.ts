import { listFavourites } from '$lib/api/client';
import { handleWarn } from '$lib/utils/errors';
import type { ImageResource } from '$shared/types';

/**
 * Keeps track of the array of favourited items
 */
class FavouritesStore {
  images = $state<ImageResource[]>([]);
  loading = $state(false);
  loaded = $state(false);

  get count() {
    return this.images.length;
  }

  async fetch() {
    if (this.loaded || this.loading) return;
    this.loading = true;
    try {
      const response = await listFavourites();
      this.images = response.data;
      this.loaded = true;
    } catch (err) {
      handleWarn(err, { operation: 'load favourites', component: 'FavouritesStore' });
    } finally {
      this.loading = false;
    }
  }

  seed(images: ImageResource[]) {
    if (this.loaded) return;
    this.images = images;
    this.loaded = true;
  }

  async refresh() {
    this.loaded = false;
    this.loading = false;
    await this.fetch();
  }
}

export const favouritesStore = new FavouritesStore();
