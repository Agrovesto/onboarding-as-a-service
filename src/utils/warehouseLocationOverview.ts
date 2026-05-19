import type { GetLocationDashboardResponse } from '@/services/organization/type';

export type LocationDashboardData = GetLocationDashboardResponse['data'];

export type OverviewChartSlice = {
  name: string;
  value: number;
  color: string;
};

const INBOUND_COLOR = '#059669';
const OUTBOUND_COLOR = '#989898';
const AGENT_ACTIVE_COLOR = '#059669';
const AGENT_INACTIVE_COLOR = '#9ca3af';

/**
 * Renders `occupancyRate` from the location dashboard API. Values from 0–100 are shown as a
 * percentage; larger values are formatted as plain counts.
 *
 * @param rate - Raw `occupancyRate` from the location overview endpoint.
 */
export function formatOccupancyRateDisplay(rate: number): string {
  if (!Number.isFinite(rate)) {
    return '—';
  }
  if (rate >= 0 && rate <= 100) {
    return `${new Intl.NumberFormat('en-NG').format(rate)}%`;
  }
  return new Intl.NumberFormat('en-NG').format(Math.round(rate));
}

/**
 * Pie slices for inbound vs outbound movement from dashboard totals.
 *
 * @param dashboard - Location overview payload; when null, returns an empty array.
 */
/**
 * Legend value for inbound/outbound rows: item count plus share of total movement.
 *
 * @param count - Incoming or outgoing item count.
 * @param total - Sum of incoming and outgoing counts.
 */
export function formatInboundOutboundLegendValue(count: number, total: number): string {
  const safeCount = Number.isFinite(count) && count >= 0 ? count : 0;
  const itemsLabel = `${new Intl.NumberFormat('en-NG').format(safeCount)} Items`;
  if (!Number.isFinite(total) || total <= 0) {
    return itemsLabel;
  }
  const percent = Math.round((safeCount / total) * 100);
  return `${itemsLabel} (${percent}%)`;
}

export function buildInboundOutboundChartSlices(
  dashboard: LocationDashboardData | null,
): OverviewChartSlice[] {
  if (dashboard == null) {
    return [];
  }
  return [
    { name: 'Inbound', value: dashboard.totalIncomingInventory, color: INBOUND_COLOR },
    { name: 'Outbound', value: dashboard.totalOutgoingInventory, color: OUTBOUND_COLOR },
  ].filter((slice) => slice.value > 0);
}

/**
 * Pie slices for active vs inactive agents from dashboard totals.
 *
 * @param dashboard - Location overview payload; when null, returns an empty array.
 */
export function buildDashboardAgentChartSlices(
  dashboard: LocationDashboardData | null,
): OverviewChartSlice[] {
  if (dashboard == null) {
    return [];
  }
  return [
    { name: 'Active', value: dashboard.activeAgents, color: AGENT_ACTIVE_COLOR },
    { name: 'Inactive', value: dashboard.inactiveAgents, color: AGENT_INACTIVE_COLOR },
  ].filter((slice) => slice.value > 0);
}

/**
 * Subtitle for the inventory-by-category card when dashboard data is available.
 *
 * @param dashboard - Location overview payload.
 */
export function formatInventoryOverviewSubtitle(dashboard: LocationDashboardData): string {
  const records = dashboard.totalInventoryRecords;
  const quantity = dashboard.totalInventoryQuantity;
  if (quantity > 0 && records > 0) {
    return `${new Intl.NumberFormat('en-NG').format(quantity)} units · ${new Intl.NumberFormat('en-NG').format(records)} records`;
  }
  if (quantity > 0) {
    return `${new Intl.NumberFormat('en-NG').format(quantity)} total units`;
  }
  if (records > 0) {
    return `${new Intl.NumberFormat('en-NG').format(records)} inventory records`;
  }
  if (dashboard.totalStockLevel > 0) {
    return `Stock level ${new Intl.NumberFormat('en-NG').format(dashboard.totalStockLevel)}`;
  }
  return 'Across all warehouse locations';
}

/**
 * Subtitle for occupancy when dashboard includes available capacity.
 *
 * @param dashboard - Location overview payload.
 */
export function formatOccupancyOverviewSubtitle(dashboard: LocationDashboardData): string {
  if (!Number.isFinite(dashboard.availableCapacity) || dashboard.availableCapacity < 0) {
    return 'Across all warehouses';
  }
  return `${new Intl.NumberFormat('en-NG').format(dashboard.availableCapacity)} available capacity`;
}
