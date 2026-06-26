import type { InputFinancingPov } from './inputFinancingPov';

/** Column identifiers for the subscribers table. */
export type SubscriberTableColumnId =
  | 'sn'
  | 'subscriberName'
  | 'type'
  | 'createdBy'
  | 'location'
  | 'package'
  | 'commitment'
  | 'totalFinancing'
  | 'dateSubmitted'
  | 'status'
  | 'action';

export interface SubscriberTableColumn {
  /** Unique column key used for rendering. */
  id: SubscriberTableColumnId;
  /** Table header label. */
  label: string;
}

const ORGANIZATION_SUBSCRIBER_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'createdBy', label: 'Created By' },
  { id: 'location', label: 'Location' },
  { id: 'package', label: 'Package' },
  { id: 'commitment', label: 'Commitment' },
  { id: 'totalFinancing', label: 'EOP' },
  { id: 'dateSubmitted', label: 'Date submitted' },
  { id: 'status', label: 'Status' },
  { id: 'action', label: 'Action' },
];

/** Agent POV columns — simplified table per Figma node 1672:66451. */
const AGENT_SUBSCRIBER_COLUMNS: SubscriberTableColumn[] = [
  { id: 'sn', label: 'S/n' },
  { id: 'subscriberName', label: 'Subscriber Name' },
  { id: 'type', label: 'Type' },
  { id: 'package', label: 'Package' },
  { id: 'commitment', label: 'Commitment (₦)' },
  { id: 'action', label: 'Action' },
];

/**
 * Returns subscriber table column definitions for the given POV.
 *
 * @param pov - Organization or agent point of view.
 * @returns Ordered column configuration for the subscribers table.
 */
export const getSubscriberTableColumns = (pov: InputFinancingPov): SubscriberTableColumn[] =>
  pov === 'agent' ? AGENT_SUBSCRIBER_COLUMNS : ORGANIZATION_SUBSCRIBER_COLUMNS;

/**
 * Returns PDF/export header labels for the subscribers table.
 *
 * @param pov - Organization or agent point of view.
 * @returns Ordered export column headers (excludes Action).
 */
export const getSubscriberExportHeaders = (pov: InputFinancingPov): string[] =>
  getSubscriberTableColumns(pov)
    .filter((column) => column.id !== 'action')
    .map((column) => column.label);
