import type {
  VariantPreset,
  AcceptedImageType,
  ExpirationKey,
  LicenseKey,
  VisibilityKey,
} from '@pixflare/config';

// Re-export config types for convenience
export type { ExpirationKey, LicenseKey, VisibilityKey, VariantPreset, AcceptedImageType };

// Re-export database types from database package
export type {
  User,
  NewUser,
  Album,
  NewAlbum,
  Image,
  NewImage,
  ImageWithBooleans,
  Tag,
  NewTag,
  ImageTag,
  NewImageTag,
  ApiKey,
  NewApiKey,
  Favourite,
  NewFavourite,
  ImageAlias,
  NewImageAlias,
  UserBackupConfig,
  NewUserBackupConfig,
} from '@pixflare/database/schema';

export * from './resources';
export * from './requests';
export * from './settings';
export * from './analytics';
export * from './env';
export * from './auth';
export * from './webhooks';
export * from './billing';
export * from './encryption';
export * from './audit';
export * from './backup';
export * from './domains';
export * from './queues';
export * from './ai';
