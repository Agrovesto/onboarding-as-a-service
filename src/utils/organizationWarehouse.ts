import type {
  GetLocationTypesResponse,
  LocationListItem,
} from '@/services/organization/type';

export type LocationListRow = LocationListItem;
export type LocationTypeRow = GetLocationTypesResponse['data'][number];

/**
 * @param value - Raw string field from the API (may be null or undefined).
 */
export function coalesceTrimmedLocationString(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

function coalesceTrimmedString(value: string | null | undefined): string {
  return coalesceTrimmedLocationString(value);
}

/**
 * Finds the API id for the Warehouse location type.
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
 * @param capacity - Total capacity from the location row.
 * @param currentUsage - Current usage (`stockLevel`) from the location row.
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
 * Whether the location is active for list cards and filters.
 *
 * @param row - Location list row from `getLocations`.
 */
export function resolveLocationActiveStatus(row: LocationListRow): boolean {
  return typeof row.isActive === 'boolean' ? row.isActive : true;
}

/**
 * Usage stock for capacity bar; list API exposes `stockLevel`.
 *
 * @param row - Location list row from `getLocations`.
 */
export function resolveLocationUsageStock(row: LocationListRow): number {
  if (typeof row.stockLevel === 'number' && Number.isFinite(row.stockLevel)) {
    return Math.max(0, row.stockLevel);
  }
  return 0;
}

/**
 * Assigned agent count from list payload.
 * Deduplicates by `agentId` when the API returns duplicate agent entries.
 *
 * @param row - Location list row from `getLocations`.
 * @returns Unique assigned agent count.
 */
export function resolveAssignedAgentCount(row: LocationListRow): number {
  if (!Array.isArray(row.agents) || row.agents.length === 0) {
    return 0;
  }
  const uniqueAgentIds = new Set(
    row.agents
      .map((agent) => agent.agentId)
      .filter((agentId): agentId is number => typeof agentId === 'number'),
  );
  return uniqueAgentIds.size;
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
 * Display line for warehouse cards (address from list API).
 *
 * @param row - Location list row from `getLocations`.
 */
export function formatWarehouseLocationLine(row: LocationListRow): string {
  const address = coalesceTrimmedString(row.address);
  return address !== '' ? address : '—';
}

/**
 * Normalizes list API rows; returns empty array when payload is not an array.
 *
 * @param data - `GetLocationsResponse.data` from the API.
 */
export function normalizeLocationListRows(data: unknown): LocationListRow[] {
  return Array.isArray(data) ? (data as LocationListRow[]) : [];
}
