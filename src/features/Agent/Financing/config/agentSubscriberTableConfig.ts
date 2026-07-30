import {
  getSubscriberExportHeaders,
  getSubscriberTableColumns,
  type SubscriberTableColumn,
  type SubscriberTableColumnId,
} from '@/features/shared/InputFinancing/config/subscriberTableConfig';
import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';

export type { SubscriberTableColumn, SubscriberTableColumnId };

/**
 * Returns Agent POV subscriber table columns for the active status tab.
 *
 * @param activeStatusTab - Active subscriber status sub-tab.
 * @returns Ordered column configuration for the Agent subscribers table.
 */
export const getAgentSubscriberTableColumns = (
  activeStatusTab?: SubscriberStatusTab,
): SubscriberTableColumn[] => getSubscriberTableColumns('agent', activeStatusTab);

/**
 * Returns Agent POV PDF/export header labels for the subscribers table.
 *
 * @param activeStatusTab - Active subscriber status sub-tab.
 * @returns Ordered export column headers (excludes Action).
 */
export const getAgentSubscriberExportHeaders = (
  activeStatusTab?: SubscriberStatusTab,
): string[] => getSubscriberExportHeaders('agent', activeStatusTab);
