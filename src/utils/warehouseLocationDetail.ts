import type { GetLocationDetailsResponse } from '@/services/organization/type';

export type WarehouseLocationDetailTab = 'overview' | 'inventory' | 'subwarehouses' | 'agents';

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
 * Normalizes location status text for badge display.
 *
 * @param locationStatus - Raw status from API.
 * @returns `'active' | 'inactive'` for styling.
 */
export function resolveDetailLocationActiveKey(locationStatus: string): 'active' | 'inactive' {
  const s = locationStatus.trim().toLowerCase();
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
