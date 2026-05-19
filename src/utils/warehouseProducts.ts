import type {
  CreateProductPayload,
  GetProductDetailsResponse,
  GetProductsResponse,
  OrganizationProductCategoryLovRow,
} from '@/services/organization/type';
import { formatWarehouseDetailDate } from '@/utils/warehouseLocationDetail';

export type ProductCatalogStatus = 'active' | 'inactive';

export type ProductCatalogTableRow = {
  id: number;
  productName: string;
  sku: string;
  category: string;
  unitType: string;
  seasonTag: string;
  dateCreated: string;
  status: ProductCatalogStatus;
};

export type ProductCatalogApiRow = GetProductsResponse['data'][number];
export type ProductCatalogDetail = GetProductDetailsResponse['data'];

export const PRODUCT_UNIT_TYPE_OPTIONS = [
  'KG',
  'Bag',
  'Litre',
  'Piece',
  'Ton',
  'Custom',
] as const;

export type ProductUnitTypeOption = (typeof PRODUCT_UNIT_TYPE_OPTIONS)[number];

export interface NormalizedProductCategoryOption {
  id: number;
  label: string;
}

export interface CreateProductWizardFormState {
  productName: string;
  productCode: string;
  productCategoryId: number;
  season: string;
  unitType: string;
  minimumOrderQuantity: string;
  maximumOrderQuantity: string;
  description: string;
}

/**
 * Derives a display label from a product category LOV row.
 *
 * @param row - Raw LOV row from the API.
 * @returns Non-empty label or fallback with id.
 */
export function labelFromProductCategoryLovRow(row: OrganizationProductCategoryLovRow): string {
  const trimmed = row.categoryName.trim();
  return trimmed !== '' ? trimmed : `Category ${row.id}`;
}

/**
 * @param rows - Raw category LOV rows.
 * @returns Normalized options for selects.
 */
export function normalizeProductCategoryLovRows(
  rows: OrganizationProductCategoryLovRow[],
): NormalizedProductCategoryOption[] {
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows.map((row) => ({
    id: row.id,
    label: labelFromProductCategoryLovRow(row),
  }));
}

/**
 * Resolves category id by label (case-insensitive).
 *
 * @param label - Category display name.
 * @param options - Normalized category options.
 */
export function resolveProductCategoryId(
  label: string,
  options: NormalizedProductCategoryOption[],
): number | null {
  const target = label.trim().toLowerCase();
  if (!target) {
    return null;
  }
  const hit = options.find((o) => o.label.trim().toLowerCase() === target);
  return hit?.id ?? null;
}

/**
 * Maps a list API product row to the warehouse products table shape.
 *
 * @param row - Product from `getProducts`.
 */
export function mapApiProductToTableRow(row: ProductCatalogApiRow): ProductCatalogTableRow {
  return {
    id: row.id,
    productName: row.productName.trim() !== '' ? row.productName : '—',
    sku: row.productCode.trim() !== '' ? row.productCode : '—',
    category: row.productCategory.trim() !== '' ? row.productCategory : '—',
    unitType: row.unitType.trim() !== '' ? row.unitType : '—',
    seasonTag: row.season.trim() !== '' ? row.season : '—',
    dateCreated: formatProductCreatedDate(row.createdOn),
    status: row.isActive ? 'active' : 'inactive',
  };
}

/**
 * @param raw - ISO or API date string.
 * @returns Short display date or em dash.
 */
export function formatProductCreatedDate(raw: string | undefined): string {
  return formatWarehouseDetailDate(raw);
}

/**
 * Parses optional quantity input to a non-negative number for the API.
 *
 * @param raw - User input; may be empty.
 */
export function parseOptionalProductQuantity(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return 0;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

/**
 * Builds the create/update product payload from wizard form state.
 *
 * @param form - Wizard form fields.
 * @param productCategoryId - Resolved category id (must be > 0).
 */
export function buildCreateProductPayload(
  form: CreateProductWizardFormState,
  productCategoryId: number,
): CreateProductPayload {
  return {
    productCategoryId,
    productName: form.productName.trim(),
    productCode: form.productCode.trim(),
    season: form.season.trim(),
    unitType: form.unitType.trim(),
    description: form.description.trim(),
    minimumOrderQuantity: parseOptionalProductQuantity(form.minimumOrderQuantity),
    maximumOrderQuantity: parseOptionalProductQuantity(form.maximumOrderQuantity),
  };
}

/**
 * Hydrates wizard form from product detail for edit mode.
 *
 * @param detail - Product detail from `getProductDetails`.
 */
export function mapProductDetailToWizardForm(
  detail: ProductCatalogDetail,
): CreateProductWizardFormState {
  return {
    productName: detail.productName,
    productCode: detail.productCode,
    productCategoryId: detail.productCategoryId,
    season: detail.season,
    unitType: detail.unitType,
    minimumOrderQuantity:
      detail.minimumOrderQuantity > 0 ? String(detail.minimumOrderQuantity) : '',
    maximumOrderQuantity:
      detail.maximumOrderQuantity > 0 ? String(detail.maximumOrderQuantity) : '',
    description: detail.description ?? '',
  };
}

/**
 * Formats min/max quantity with unit suffix for detail display.
 *
 * @param quantity - Numeric quantity from API.
 * @param unitType - Unit type label.
 */
export function formatProductQuantityWithUnit(quantity: number, unitType: string): string {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return '—';
  }
  const unit = unitType.trim();
  return unit !== '' ? `${quantity} ${unit}` : String(quantity);
}
