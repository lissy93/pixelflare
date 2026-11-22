/**
 * Analytics Service - Job Markers
 *
 * How far the analytics jobs have got, kept in analytics_meta as dates or ISO timestamps
 */

import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';

/* A SQL condition and its bound values, to gate a statement on state at the moment it runs */
export interface SqlCondition {
  sql: string;
  params: string[];
}

export const ALWAYS: SqlCondition = { sql: 'true', params: [] };

/* Get the markers that have been set, keyed by name */
export async function getMarkers(rawDb: D1Database, keys: string[]): Promise<Map<string, string>> {
  const { results } = await rawDb
    .prepare(`SELECT key, value FROM analytics_meta WHERE key IN (${keys.map(() => '?').join()})`)
    .bind(...keys)
    .all<{ key: string; value: string }>();
  return new Map(results.map((row) => [row.key, row.value]));
}

/* Set a marker, only ever moving it the given way so a rerun can't wind it back */
export function setMarker(
  rawDb: D1Database,
  key: string,
  value: string,
  keep: 'MIN' | 'MAX'
): D1PreparedStatement {
  return rawDb
    .prepare(
      `INSERT INTO analytics_meta (key, value, updated_at) VALUES (?, ?, datetime('now'))
       ON CONFLICT (key) DO UPDATE SET
         value = ${keep}(value, excluded.value),
         updated_at = excluded.updated_at`
    )
    .bind(key, value);
}

/* Move a marker on from where a run started, doing nothing if another run moved it first */
export function moveMarker(
  rawDb: D1Database,
  key: string,
  from: string,
  to: string
): D1PreparedStatement {
  return rawDb
    .prepare(
      `UPDATE analytics_meta SET value = ?, updated_at = datetime('now')
       WHERE key = ? AND value = ?`
    )
    .bind(to, key, from);
}

/* True while a marker still holds a value, for gating writes inside a batch */
export function markerHolds(key: string, value: string): SqlCondition {
  return { sql: '(SELECT value FROM analytics_meta WHERE key = ?) = ?', params: [key, value] };
}

/* Remove a marker, so whatever uses it starts afresh */
export function clearMarker(rawDb: D1Database, key: string): D1PreparedStatement {
  return rawDb.prepare('DELETE FROM analytics_meta WHERE key = ?').bind(key);
}
