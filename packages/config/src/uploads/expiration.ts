/**
 * Image expiration configuration
 */

export type ExpirationKey = 'forever' | '1hour' | '1day' | '1week' | '1month' | '1year';

export interface Expiration {
  key: ExpirationKey;
  name: string;
  description: string;
  /** Duration in milliseconds (null for forever) */
  duration: number | null;
}

/** Available expiration options */
export const EXPIRATION_OPTIONS: readonly Expiration[] = [
  {
    key: 'forever',
    name: 'Forever',
    description: 'Never expires',
    duration: null,
  },
  {
    key: '1hour',
    name: '1 Hour',
    description: 'Expires in 1 hour',
    duration: 1 * 60 * 60 * 1000,
  },
  {
    key: '1day',
    name: '1 Day',
    description: 'Expires in 1 day',
    duration: 24 * 60 * 60 * 1000,
  },
  {
    key: '1week',
    name: '1 Week',
    description: 'Expires in 1 week',
    duration: 7 * 24 * 60 * 60 * 1000,
  },
  {
    key: '1month',
    name: '1 Month',
    description: 'Expires in 30 days',
    duration: 30 * 24 * 60 * 60 * 1000,
  },
  {
    key: '1year',
    name: '1 Year',
    description: 'Expires in 365 days',
    duration: 365 * 24 * 60 * 60 * 1000,
  },
] as const;

/** Default expiration */
export const DEFAULT_EXPIRATION: ExpirationKey = 'forever';

/** Currently disabled/locked expiration option */
export const LOCKED_EXPIRATION: ExpirationKey = 'forever';

/** Message for locked expiration */
export const LOCKED_EXPIRATION_MESSAGE = 'Expiration time is currently set to Forever for all uploads on this instance.';
