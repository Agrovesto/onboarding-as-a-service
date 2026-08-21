import {
  getSubscriberExportHeaders,
  getSubscriberTableColumns,
  type SubscriberTableColumn,
  type SubscriberTableColumnId,
} from '@/features/shared/InputFinancing/config/subscriberTableConfig';
import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';

export type { SubscriberTableColumn, SubscriberTableColumnId };

/**
 * Returns Farmer POV subscriber table columns for the active status tab.
 *
 * @param activeStatusTab - Active subscriber status sub-tab.
 * @returns Ordered column configuration for the Farmer subscribers table.
 */
export const getFarmerSubscriberTableColumns = (
  activeStatusTab?: SubscriberStatusTab,
): SubscriberTableColumn[] => getSubscriberTableColumns('farmer', activeStatusTab);

/**
 * Returns Farmer POV PDF/export header labels for the subscribers table.
 *
 * @param activeStatusTab - Active subscriber status sub-tab.
 * @returns Ordered export column headers (excludes Action).
 */
export const getFarmerSubscriberExportHeaders = (
  activeStatusTab?: SubscriberStatusTab,
): string[] => getSubscriberExportHeaders('farmer', activeStatusTab);
