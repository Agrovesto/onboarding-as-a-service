import type { GetLocationsResponse, GetLocationTypesResponse } from '@/services/organization/type';

export type LocationListRow = GetLocationsResponse['data'][number];
export type LocationTypeRow = GetLocationTypesResponse['data'][number];

/**
 * Finds the API id for the Warehouse location type.
 * Matching: case-insensitive exact `type === 'warehouse'` first; else first row whose normalized
 * `type` equals `warehouse` or includes the substring `warehouse`.
 *
 * @param rows - Rows from `getLocationTypes`.
 * @returns The `id` to pass as `locationTypeId`, or null if not found.
 */
export function resolveWarehouseLocationTypeId(
  rows: LocationTypeRow[],
): number | null {
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }

  const normalizedRows = rows.map((row) => ({
    id: row.id,
    typeNorm: row.type.trim().toLowerCase(),
  }));

  const exact = normalizedRows.find((r) => r.typeNorm === 'warehouse');
  if (exact) {
    return exact.id;
  }

  const partial = normalizedRows.find(
    (r) => r.typeNorm === 'warehouse location' || r.typeNorm.includes('warehouse'),
  );
  return partial?.id ?? null;
}

/**
 * @param capacity - Total capacity from the location row (same units as current usage).
 * @param currentUsage - Current usage from the location row.
 * @returns Integer 0–100 for UI; 0 when capacity is not positive.
 */
export function computeUsagePercent(capacity: number, currentUsage: number): number {
  if (!Number.isFinite(capacity) || !Number.isFinite(currentUsage) || capacity <= 0) {
    return 0;
  }
  const raw = Math.round((currentUsage / capacity) * 100);
  return Math.min(100, Math.max(0, raw));
}

/**
 * Resolves usage from a location row: prefers API `currentUsage` when present, else `stockLevel`.
 *
 * @param row - Location list row from `getLocations`.
 * @returns Non-negative usage value for capacity calculations.
 */
/**
 * Whether the location is treated as active in the UI when `isActive` is omitted.
 *
 * @param row - Location list row from `getLocations`.
 */
export function resolveLocationActiveStatus(row: LocationListRow): boolean {
  if (typeof row.isActive === 'boolean') {
    return row.isActive;
  }
  const status = row.locationStatus.trim().toLowerCase();
  if (status) {
    if (status.includes('inactive') || status.includes('disabled')) {
      return false;
    }
    if (status.includes('active')) {
      return true;
    }
  }
  return true;
}

export function resolveLocationUsageStock(row: LocationListRow): number {
  const extended = row as LocationListRow & {
    currentUsage?: number;
    stockLevel?: number;
  };
  if (typeof extended.currentUsage === 'number' && Number.isFinite(extended.currentUsage)) {
    return extended.currentUsage;
  }
  if (typeof extended.stockLevel === 'number' && Number.isFinite(extended.stockLevel)) {
    return extended.stockLevel;
  }
  return 0;
}

/**
 * Keeps only locations whose `locationTypeId` matches the warehouse type id.
 *
 * @param rows - `GetLocationsResponse.data`
 * @param warehouseTypeId - Resolved warehouse type id from `resolveWarehouseLocationTypeId`.
 */
export function filterWarehouseLocations(
  rows: LocationListRow[],
  warehouseTypeId: number,
): LocationListRow[] {
  return rows.filter((row) => row.locationTypeId === warehouseTypeId);
}

/**
 * Display line for map-style location (LGA, State) with optional address fallback.
 */
export function formatWarehouseLocationLine(row: LocationListRow): string {
  const lgaState = [row.lga, row.state].filter(Boolean).join(', ').trim();
  if (lgaState) {
    return lgaState;
  }
  return row.address.trim() || '—';
}
