import { formatWarehouseDetailDate } from '@/utils/warehouseLocationDetail';

/** Owner values shown in the inventory form and sent as `inventoryOwner` on create/update. */
export const INVENTORY_OWNER_OPTIONS = [
  { value: 'Organization', label: 'Organization' },
  { value: 'Farmer', label: 'Farmer' },
  { value: 'Membership', label: 'Membership' },
] as const;

/** Quantity unit labels aligned with warehouse inventory UI. */
export const INVENTORY_QUANTITY_TYPE_OPTIONS = [
  { value: 'MT', label: 'MT' },
  { value: 'Units', label: 'Units' },
] as const;

/** Default quality grades for the inventory form select. */
export const INVENTORY_QUALITY_GRADES = ['A', 'B', 'C', 'D', 'E'] as const;

export type InventoryOwnerSelectValue = (typeof INVENTORY_OWNER_OPTIONS)[number]['value'];

export type InventoryQuantityTypeValue = (typeof INVENTORY_QUANTITY_TYPE_OPTIONS)[number]['value'];

/** Shared Tailwind classes for native selects in the inventory drawer. */
export const INVENTORY_FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/** Shared Tailwind classes for text inputs. */
export const INVENTORY_FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/**
 * Maps a stored API owner string to one of the fixed select values when possible.
 *
 * @param raw - Raw `inventoryOwner` from API or user history.
 * @returns A value from `INVENTORY_OWNER_OPTIONS`; defaults to `Organization` when unknown.
 */
export function mapInventoryOwnerToSelectValue(raw: string | null | undefined): InventoryOwnerSelectValue {
  const o = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (o.includes('org')) return 'Organization';
  if (o.includes('farm')) return 'Farmer';
  if (o.includes('member')) return 'Membership';
  return 'Organization';
}

/**
 * Formats a date string for the inventory review step (short locale display).
 *
 * @param raw - ISO or API date string; may be empty.
 * @returns Human-readable date or em dash.
 */
export function formatInventoryReviewDate(raw: string): string {
  return formatWarehouseDetailDate(raw);
}
