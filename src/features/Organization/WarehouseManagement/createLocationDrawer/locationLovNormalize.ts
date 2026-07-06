import type { LocationFormLovRow } from '@/services/organization/type';

export interface NormalizedLovOption {
  id: number;
  label: string;
}

/**
 * Derives a single display label from a LOV row (API may use `name`, `type`, or `description`).
 */
export function labelFromLocationLovRow(row: LocationFormLovRow): string {
  const raw = row.name ?? row.type ?? row.description ?? '';
  const trimmed = raw.trim();
  return trimmed !== '' ? trimmed : `Item ${row.id}`;
}

/**
 * @param rows - Raw rows from location form LOV endpoints.
 * @returns Options suitable for checkboxes and selects.
 */
export function normalizeLocationLovRows(rows: LocationFormLovRow[]): NormalizedLovOption[] {
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows.map((row) => ({
    id: row.id,
    label: labelFromLocationLovRow(row),
  }));
}

/**
 * Resolves the first LOV id whose label matches the given name (case-insensitive trim).
 *
 * @param name - Value from e.g. `GetLocationDetailsResponse.data.modules`.
 * @param options - Normalized LOV options.
 */
export function resolveLovIdByLabel(name: string, options: NormalizedLovOption[]): number | null {
  const target = name.trim().toLowerCase();
  if (!target) {
    return null;
  }
  const hit = options.find((o) => o.label.trim().toLowerCase() === target);
  return hit?.id ?? null;
}
