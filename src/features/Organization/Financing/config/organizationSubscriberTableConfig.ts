import {
  getSubscriberExportHeaders,
  getSubscriberTableColumns,
  type SubscriberTableColumn,
  type SubscriberTableColumnId,
} from '@/features/shared/InputFinancing/config/subscriberTableConfig';
import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';

export type { SubscriberTableColumn, SubscriberTableColumnId };

/**
 * Returns Organization POV subscriber table columns for the active status tab.
 *
 * @param activeStatusTab - Active subscriber status sub-tab.
 * @returns Ordered column configuration for the Organization subscribers table.
 */
export const getOrganizationSubscriberTableColumns = (
  activeStatusTab?: SubscriberStatusTab,
): SubscriberTableColumn[] => getSubscriberTableColumns('organization', activeStatusTab);

/**
 * Returns Organization POV PDF/export header labels for the subscribers table.
 *
 * @param activeStatusTab - Active subscriber status sub-tab.
 * @returns Ordered export column headers (excludes Action).
 */
export const getOrganizationSubscriberExportHeaders = (
  activeStatusTab?: SubscriberStatusTab,
): string[] => getSubscriberExportHeaders('organization', activeStatusTab);
