// image-metrics.ts

// 1 = worst, 4 = best
export type ScaleValue = 1 | 2 | 3 | 4;
export type BoolValue = boolean;
export type MetricValue = ScaleValue | BoolValue | null;

// ---------- Metric schema (single source of truth) ----------

export const metricDefinitions = [
  { id: 'cost',              label: 'Cost / Pricing',        kind: 'scale'   },
  { id: 'performance',       label: 'Performance',           kind: 'scale'   },
  { id: 'imagesDontExpire',  label: 'Images Never Expire',   kind: 'boolean' },
  { id: 'imagesDontCompress',label: 'No Forced Compression', kind: 'boolean' },
  { id: 'noVendorLockIn',    label: 'No Vendor Lock-in',     kind: 'boolean' },
  { id: 'quickAdFreeUI',     label: 'Quick, Ad-Free UI',     kind: 'scale'   },
  { id: 'scalability',       label: 'Scalability',           kind: 'scale'   },
  { id: 'organization',      label: 'Organization Features', kind: 'scale'   },
  { id: 'api',               label: 'API Available',         kind: 'boolean' },
  { id: 'stats',             label: 'Request Stats',         kind: 'boolean' },
  { id: 'transforms',        label: 'Transforms / Variants', kind: 'boolean' },
  { id: 'privacyControls',   label: 'Privacy Controls',      kind: 'scale'   },
  { id: 'selfHostDocker',    label: 'Self-Host with Docker', kind: 'boolean' },
  { id: 'encryptionAtRest',  label: 'Encryption at Rest',    kind: 'boolean' },
] as const;

export type MetricDefinition = (typeof metricDefinitions)[number];
export type MetricId = MetricDefinition['id'];
export type MetricKind = MetricDefinition['kind'];

type BooleanMetricDefinition = Extract<MetricDefinition, { kind: 'boolean' }>;
type ScaleMetricDefinition   = Extract<MetricDefinition, { kind: 'scale' }>;

export type BooleanMetricId = BooleanMetricDefinition['id'];
export type ScaleMetricId   = ScaleMetricDefinition['id'];

export const metricDefinitionMap: Record<MetricId, MetricDefinition> =
  metricDefinitions.reduce((acc, def) => {
    acc[def.id] = def;
    return acc;
  }, {} as Record<MetricId, MetricDefinition>);

// ---------- Service metric entry ----------

export interface ServiceMetricEntry {
  metric: MetricId;
  value: MetricValue;
  note?: string;
}

// For helpers – anything that has metrics
export interface HasMetrics {
  metrics: ServiceMetricEntry[];
}

// ---------- Helpers for UI (emoji / color etc.) ----------

export function isBooleanMetric(metricId: MetricId): boolean {
  return metricDefinitionMap[metricId].kind === 'boolean';
}

export function isScaleMetric(metricId: MetricId): boolean {
  return metricDefinitionMap[metricId].kind === 'scale';
}

export interface CellDisplay {
  symbol: string;
  color: string;
  bgColor: string;
}

export function booleanToDisplay(value: BoolValue | null): CellDisplay {
  if (value === true) return { symbol: '✓', color: '#1bf785', bgColor: '#1bf78533' };
  if (value === false) return { symbol: '✗', color: '#ff2f56', bgColor: '#ff2f563b' };
  return { symbol: '⊙', color: '#fff', bgColor: '#ffffff14' };
}

export function scaleToDisplay(value: ScaleValue | null): CellDisplay {
  if (value == null) return { symbol: '○', color: '#6b7280', bgColor: '#f3f4f6' };
  switch (value) {
    case 4: return { symbol: '●', color: '#1bf785', bgColor: '#1bf78533' };
    case 3: return { symbol: '◑', color: '#eeff28', bgColor: '#ffef0033' };
    case 2: return { symbol: '◔', color: '#fda433', bgColor: '#fda43333' };
    case 1:
    default: return { symbol: '○', color: '#ff2f56', bgColor: '#ff2f563b' };
  }
}

// Legacy emoji functions (kept for compatibility)
export function booleanToEmoji(value: BoolValue | null): string {
  return booleanToDisplay(value).symbol;
}

export function scaleToEmoji(value: ScaleValue | null): string {
  return scaleToDisplay(value).symbol;
}

export function scaleToColor(value: ScaleValue | null): string {
  if (value == null) return 'gray';
  switch (value) {
    case 4: return 'green';
    case 3: return 'yellow';
    case 2: return 'orange';
    case 1:
    default: return 'red';
  }
}

export function getMetricValue(
  item: HasMetrics,
  metricId: MetricId,
): MetricValue {
  const entry = item.metrics.find((m) => m.metric === metricId);
  return entry?.value ?? null;
}

export function getMetricNote(
  item: HasMetrics,
  metricId: MetricId,
): string | undefined {
  return item.metrics.find((m) => m.metric === metricId)?.note;
}
