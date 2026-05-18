export type WizardStep = 1 | 2 | 3 | 4 | 5 | 6;

export const DEFAULT_LOCATION_STATUS = 'Active';

/** Allowed `locationStatus` values for warehouse/location create & edit */
export const WAREHOUSE_LOCATION_STATUS_OPTIONS = [
  'Active',
  'Inactive',
  'Under Inspection',
  'Suspended',
] as const;

export type WarehouseLocationStatusOption = (typeof WAREHOUSE_LOCATION_STATUS_OPTIONS)[number];

/**
 * Maps API `locationStatus` strings onto the fixed UI options; falls back to {@link DEFAULT_LOCATION_STATUS}.
 */
export function resolveWarehouseLocationStatusForForm(apiValue: string): WarehouseLocationStatusOption {
  const trimmed = apiValue.trim();
  if (trimmed === '') {
    return DEFAULT_LOCATION_STATUS;
  }
  const hit = WAREHOUSE_LOCATION_STATUS_OPTIONS.find(
    (opt) => opt.toLowerCase() === trimmed.toLowerCase(),
  );
  return hit ?? DEFAULT_LOCATION_STATUS;
}

export const WAREHOUSE_OWNERSHIP_OPTIONS = [
  'Central',
  'Cooperative',
  'Private',
  'Government',
] as const;

export type WarehouseOwnershipOption = (typeof WAREHOUSE_OWNERSHIP_OPTIONS)[number];

export const CAPACITY_TYPE_OPTIONS = ['MT', 'Bags', 'Kg', 'Tonnes', 'Units', 'Litre', 'Piece'] as const;

export type CapacityTypeOption = (typeof CAPACITY_TYPE_OPTIONS)[number];
