/**
 * Shared Status Check Configuration
 * Single source of truth for all dependency service definitions
 */

export interface ServiceDefinition {
  readonly key: string;
  readonly label: string;
  readonly icon: string;
  readonly core: boolean;
  readonly description: string;
}

/**
 * All possible dependency services that can be monitored
 * Order matters - core services first, then optional ones
 */
export const DEPENDENCY_SERVICES = [
  {
    key: 'database',
    label: 'Database (D1)',
    icon: 'Database',
    core: true,
    description: 'DB for metadata and user data',
  },
  {
    key: 'storage',
    label: 'Storage (R2)',
    icon: 'HardDrive',
    core: true,
    description: 'Object store for user images and files',
  },
  {
    key: 'cache',
    label: 'Cache (KV)',
    icon: 'Zap',
    core: true,
    description: 'Quick access store for caching',
  },
  {
    key: 'analytics',
    label: 'Analytics Engine',
    icon: 'Network',
    core: false,
    description: 'Analytics store and aggregation',
  },
  {
    key: 'ai',
    label: 'Workers AI',
    icon: 'Brain',
    core: false,
    description: 'Image classification and analysis',
  },
  {
    key: 'vectorize',
    label: 'Vectorize',
    icon: 'Sparkles',
    core: false,
    description: 'Vector database for semantic image search',
  },
  {
    key: 'queues',
    label: 'Queues',
    icon: 'Layers',
    core: false,
    description: 'Background job processing',
  },
  {
    key: 'turnstile',
    label: 'Turnstile',
    icon: 'ShieldCheck',
    core: false,
    description: 'CAPTCHA protection',
  },
  {
    key: 'pages',
    label: 'Pages',
    icon: 'FileCode',
    core: false,
    description: 'Frontend app hosting',
  },
] as const satisfies readonly ServiceDefinition[];

export type DependencyKey = (typeof DEPENDENCY_SERVICES)[number]['key'];

/**
 * Map for O(1) lookup by key
 */
export const DEPENDENCY_SERVICE_MAP = Object.fromEntries(
  DEPENDENCY_SERVICES.map((s) => [s.key, s])
) as Record<DependencyKey, ServiceDefinition>;

/**
 * Core services that are always required
 */
export const CORE_SERVICES = DEPENDENCY_SERVICES.filter((s) => s.core).map((s) => s.key);

/**
 * Optional services that may not be configured
 */
export const OPTIONAL_SERVICES = DEPENDENCY_SERVICES.filter((s) => !s.core).map((s) => s.key);

/**
 * Queue binding definitions
 * Add new queues here to automatically include them in health checks
 */
export const QUEUE_BINDINGS = [
  { key: 'VARIANT_QUEUE', label: 'Variant Queue' },
  { key: 'BACKUP_QUEUE', label: 'Backup Queue' },
] as const;

export type QueueBindingKey = (typeof QUEUE_BINDINGS)[number]['key'];
