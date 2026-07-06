import type { GetLocationDetailsResponse } from '@/services/organization/type';

export type WarehouseLocationDetailTab = 'overview' | 'inventory' | 'subwarehouses' | 'agents';

export type SubWarehouseLocationDetailTab = 'overview' | 'inventory' | 'agents';

/**
 * Parses the warehouse location detail tab from URL search params.
 *
 * @param raw - Value of `detailTab` query param.
 * @returns A valid tab key; defaults to `overview`.
 */
export function parseWarehouseLocationDetailTab(raw: string | null): WarehouseLocationDetailTab {
  if (
    raw === 'overview' ||
    raw === 'inventory' ||
    raw === 'subwarehouses' ||
    raw === 'agents'
  ) {
    return raw;
  }
  return 'overview';
}

/**
 * Parses the sub-warehouse location detail tab from URL search params.
 *
 * @param raw - Value of `detailTab` query param.
 * @returns A valid tab key; defaults to `overview`.
 */
export function parseSubWarehouseLocationDetailTab(
  raw: string | null,
): SubWarehouseLocationDetailTab {
  if (raw === 'overview' || raw === 'inventory' || raw === 'agents') {
    return raw;
  }
  return 'overview';
}

/**
 * Builds a stable display warehouse code from the numeric location id.
 *
 * @param locationId - Location primary key.
 * @returns Human-readable code such as `WH-42`.
 */
export function formatWarehouseDisplayCode(locationId: number): string {
  if (!Number.isFinite(locationId) || locationId <= 0) {
    return '—';
  }
  return `WH-${String(locationId).padStart(3, '0')}`;
}

/**
 * Formats an ISO or API date string for short UI display.
 *
 * @param raw - Raw date string from API; may be empty.
 * @returns Formatted date or em dash when missing/invalid.
 */
export function formatWarehouseDetailDate(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return '—';
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }
  return parsed.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export type LocationDetailsData = GetLocationDetailsResponse['data'];

/**
 * @param id - Location id from API or route.
 * @returns True when id is a positive finite number.
 */
function isPositiveLocationId(id: number | null | undefined): id is number {
  return id != null && Number.isFinite(id) && id > 0;
}

/**
 * Hub id for sub-warehouse create/list: API `parentLocationId` when set, else the location's own `id`.
 *
 * @param details - Loaded location details from `getLocationDetails`; null while loading.
 * @param routeLocationId - Id from the detail route (`useParams`).
 * @returns Parent hub id, or null when no valid id is available.
 */
export function resolveParentLocationIdForSubCreate(
  details: LocationDetailsData | null,
  routeLocationId: number,
): number | null {
  if (details != null) {
    if (isPositiveLocationId(details.parentLocationId)) {
      return details.parentLocationId;
    }
    if (isPositiveLocationId(details.id)) {
      return details.id;
    }
  }
  if (isPositiveLocationId(routeLocationId)) {
    return routeLocationId;
  }
  return null;
}

/**
 * Computes capacity usage percent from stock vs capacity (same semantics as list cards).
 *
 * @param capacity - Total capacity.
 * @param stockLevel - Current stock / usage level.
 * @returns Integer 0–100.
 */
export function computeDetailUsagePercent(capacity: number, stockLevel: number): number {
  if (!Number.isFinite(capacity) || !Number.isFinite(stockLevel) || capacity <= 0) {
    return 0;
  }
  const raw = Math.round((stockLevel / capacity) * 100);
  return Math.min(100, Math.max(0, raw));
}

/**
 * @param value - Raw string field from location detail API (may be null).
 */
export function coalesceTrimmedWarehouseDetailString(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Normalizes location status text for badge display.
 *
 * @param locationStatus - Raw status from API (may be null).
 * @returns `'active' | 'inactive'` for styling.
 */
export function resolveDetailLocationActiveKey(
  locationStatus: string | null | undefined,
): 'active' | 'inactive' {
  const s = coalesceTrimmedWarehouseDetailString(locationStatus).toLowerCase();
  if (s === '') {
    return 'active';
  }
  if (s.includes('inactive') || s.includes('disabled')) {
    return 'inactive';
  }
  return 'active';
}

/** Row used by the Sub-warehouses table after normalizing API records. */
export interface SubWarehouseTableRow {
  id: number;
  locationName: string;
  locationTypeName: string;
  assignedAgentName: string;
  capacity: number;
  stockLevel: number;
  locationStatus: string;
}

function readUnknownString(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const v = record[key];
    if (typeof v === 'string' && v.trim() !== '') {
      return v.trim();
    }
  }
  return '';
}

function readUnknownNumber(record: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    const v = record[key];
    if (typeof v === 'number' && Number.isFinite(v)) {
      return v;
    }
    if (typeof v === 'string') {
      const n = Number(v);
      if (Number.isFinite(n)) {
        return n;
      }
    }
  }
  return 0;
}

/**
 * Maps a loose sub-warehouse API object into a typed table row.
 *
 * @param raw - One element of `GetSubWarehousesResponse.data`.
 * @returns Typed row; missing id yields `id: 0` (caller should filter).
 */
export function mapSubWarehouseApiItemToRow(raw: Record<string, unknown>): SubWarehouseTableRow {
  const id = readUnknownNumber(raw, ['id', 'Id', 'locationId']);
  const locationName = readUnknownString(raw, ['locationName', 'name', 'LocationName']);
  const locationTypeName = readUnknownString(raw, [
    'locationTypeName',
    'type',
    'locationType',
    'LocationTypeName',
  ]);
  const assignedAgentName = readUnknownString(raw, [
    'primaryAgentName',
    'assignedAgentName',
    'agentName',
    'primaryAgent',
  ]);
  const capacity = readUnknownNumber(raw, ['capacity', 'Capacity']);
  const stockLevel = readUnknownNumber(raw, ['stockLevel', 'used', 'currentUsage', 'StockLevel']);
  const locationStatus = readUnknownString(raw, ['locationStatus', 'status', 'LocationStatus']);
  return {
    id,
    locationName: locationName !== '' ? locationName : '—',
    locationTypeName: locationTypeName !== '' ? locationTypeName : '—',
    assignedAgentName: assignedAgentName !== '' ? assignedAgentName : '—',
    capacity,
    stockLevel,
    locationStatus: locationStatus !== '' ? locationStatus : 'Active',
  };
}
