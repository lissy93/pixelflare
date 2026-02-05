/**
 * Tracks created resources for cleanup.
 * Maintains state of all test resources that need to be deleted.
 */

class TestContext {
  constructor() {
    this.images = [];
    this.albums = [];
    this.tags = [];
    this.accountSettings = null;
    this.testAlbumName = null;
    this.testTag = null;
  }

  /**
   * Adds an uploaded image to the context.
   */
  addImage(imageData) {
    this.images.push(imageData);
  }

  /**
   * Adds a created album to the context.
   */
  addAlbum(albumData) {
    this.albums.push(albumData);
  }

  /**
   * Adds a created tag to the context.
   */
  addTag(tagName) {
    if (!this.tags.includes(tagName)) {
      this.tags.push(tagName);
    }
  }

  /**
   * Sets account settings retrieved from API.
   */
  setAccountSettings(settings) {
    this.accountSettings = settings;
  }

  /**
   * Sets the test album name.
   */
  setTestAlbumName(name) {
    this.testAlbumName = name;
  }

  /**
   * Sets the test tag.
   */
  setTestTag(tag) {
    this.testTag = tag;
  }

  /**
   * Gets all images.
   */
  getImages() {
    return this.images;
  }

  /**
   * Gets all albums.
   */
  getAlbums() {
    return this.albums;
  }

  /**
   * Gets all tags.
   */
  getTags() {
    return this.tags;
  }

  /**
   * Finds an image by ID.
   */
  getImageById(id) {
    return this.images.find((img) => img.id === id);
  }

  /**
   * Removes an image from the context (after deletion).
   */
  removeImage(id) {
    this.images = this.images.filter((img) => img.id !== id);
  }

  /**
   * Removes an album from the context (after deletion).
   */
  removeAlbum(slug) {
    this.albums = this.albums.filter((album) => album.album !== slug);
  }

  /**
   * Removes a tag from the context (after deletion).
   */
  removeTag(tagName) {
    this.tags = this.tags.filter((tag) => tag !== tagName);
  }

  /**
   * Gets a summary of all tracked resources.
   */
  getSummary() {
    return {
      images: this.images.length,
      albums: this.albums.length,
      tags: this.tags.length,
    };
  }

  /**
   * Checks if all resources have been cleaned up.
   */
  isEmpty() {
    return this.images.length === 0 && this.albums.length === 0 && this.tags.length === 0;
  }

  /**
   * Clears all tracked resources.
   */
  clear() {
    this.images = [];
    this.albums = [];
    this.tags = [];
  }
}

export default new TestContext();
