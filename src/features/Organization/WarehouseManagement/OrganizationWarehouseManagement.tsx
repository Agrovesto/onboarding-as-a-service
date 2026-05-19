import { Menu, Transition } from '@headlessui/react';
import { Check, ChevronDown, Filter, Plus } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';

import WarehouseOverviewTab, { type OverviewTimeRange } from './WarehouseOverviewTab';
import WarehouseProductsTab, { type ProductStatusFilter } from './WarehouseProductsTab';
import WarehouseWarehousesTab, { type WarehouseSortOption } from './WarehouseWarehousesTab';

import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import CreateOrganizationLocationDrawer from '@/features/Organization/WarehouseManagement/CreateOrganizationLocationDrawer';
import CreateProductModal from '@/features/Organization/WarehouseManagement/createProductModal/CreateProductModal';
import { useAppSelector } from '@/hooks';
import {
  deleteLocation,
  getLocationTypes,
  getLocations,
  getOrganizationProductCategories,
} from '@/services/organization';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import {
  filterWarehouseLocations,
  coalesceTrimmedLocationString,
  normalizeLocationListRows,
  resolveWarehouseLocationTypeId,
  type LocationListRow,
} from '@/utils/organizationWarehouse';
import { normalizeProductCategoryLovRows } from '@/utils/warehouseProducts';

type MainTab = 'overview' | 'warehouses' | 'products';

const MAIN_TABS: Array<{ key: MainTab; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'products', label: 'Products' },
];

const FALLBACK_PRODUCT_CATEGORIES = ['Seed', 'Fertilizer', 'Chemical', 'Equipment', 'Other'] as const;

function parseMainTab(raw: string | null): MainTab {
  if (raw === 'overview' || raw === 'warehouses' || raw === 'products') {
    return raw;
  }
  return 'overview';
}

const OrganizationWarehouseManagement = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const mainTab = useMemo(() => parseMainTab(searchParams.get('tab')), [searchParams]);

  const setMainTab = useCallback(
    (tab: MainTab): void => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('tab', tab);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState<string | null>(null);
  const [allLocationRows, setAllLocationRows] = useState<LocationListRow[]>([]);
  const [warehouseTypeId, setWarehouseTypeId] = useState<number | null>(null);
  const [typeConfigError, setTypeConfigError] = useState<string | null>(null);

  const [overviewPeriod, setOverviewPeriod] = useState<OverviewTimeRange>('all');
  const [warehouseSort, setWarehouseSort] = useState<WarehouseSortOption>('name_asc');
  const [productCategory, setProductCategory] = useState<string>('all');
  const [productStatus, setProductStatus] = useState<ProductStatusFilter>('all');
  const [productSeason, setProductSeason] = useState<string>('all');
  const [productSeasonOptions, setProductSeasonOptions] = useState<string[]>([]);
  const [productCategoryOptions, setProductCategoryOptions] = useState<string[]>([
    ...FALLBACK_PRODUCT_CATEGORIES,
  ]);
  const [productsRefreshKey, setProductsRefreshKey] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationListRow | null>(null);
  const [deleteTargetLocation, setDeleteTargetLocation] = useState<LocationListRow | null>(null);
  const [isDeletingLocation, setIsDeletingLocation] = useState(false);
  const fetchWarehouses = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLocationsLoading(true);
    setLocationsError(null);
    setTypeConfigError(null);
    try {
      const [locationsResponse, typesResponse] = await Promise.all([
        getLocations({ businessCode }),
        getLocationTypes({ businessCode }),
      ]);

      if (!locationsResponse.succeeded) {
        setLocationsError(locationsResponse.message || 'Unable to load locations.');
        setAllLocationRows([]);
        setWarehouseTypeId(null);
        return;
      }

      setAllLocationRows(normalizeLocationListRows(locationsResponse.data));

      if (!typesResponse.succeeded || !Array.isArray(typesResponse.data)) {
        setTypeConfigError(typesResponse.message || 'Unable to load location types.');
        setWarehouseTypeId(null);
        return;
      }

      const resolvedId = resolveWarehouseLocationTypeId(typesResponse.data);
      if (resolvedId == null) {
        setTypeConfigError('Warehouse location type is not configured for this organization.');
        setWarehouseTypeId(null);
        return;
      }
      setWarehouseTypeId(resolvedId);
    } catch (error) {
      console.error('Failed to fetch warehouses', error);
      setLocationsError('Unable to load warehouses.');
      setAllLocationRows([]);
      setWarehouseTypeId(null);
    } finally {
      setLocationsLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    void fetchWarehouses();
  }, [fetchWarehouses]);

  const loadProductCategoryOptions = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    try {
      const res = await getOrganizationProductCategories({ businessCode });
      const rows = Array.isArray(res.data) ? res.data : [];
      const labels = normalizeProductCategoryLovRows(rows).map((o) => o.label);
      if (labels.length > 0) {
        setProductCategoryOptions(labels);
      }
    } catch (e) {
      console.error('getOrganizationProductCategories failed', e);
    }
  }, [businessCode]);

  useEffect(() => {
    if (mainTab === 'products') {
      void loadProductCategoryOptions();
    }
  }, [mainTab, loadProductCategoryOptions]);

  const handleAvailableSeasonsDiscovered = useCallback((seasons: string[]) => {
    setProductSeasonOptions(seasons);
  }, []);

  const openProductDetail = useCallback(
    (productId: number): void => {
      navigate(`/organization/warehouse/product/${productId}`);
    },
    [navigate],
  );

  const warehouseRows = useMemo(() => {
    if (warehouseTypeId == null) return [];
    return filterWarehouseLocations(allLocationRows, warehouseTypeId);
  }, [allLocationRows, warehouseTypeId]);

  const noBusinessCode = !businessCode;

  const handleOpenCreate = (): void => {
    setEditingLocation(null);
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (row: LocationListRow): void => {
    setEditingLocation(row);
    setIsCreateOpen(true);
  };

  const openDetails = (id: number): void => {
    const row = warehouseRows.find((r) => r.id === id);
    void navigate(`/organization/warehouse/location/${id}?detailTab=overview`, {
      state: row
        ? { locationName: row.locationName, address: row.address }
        : undefined,
    });
  };

  const handleDelete = async (): Promise<void> => {
    if (!businessCode) return;
    if (!deleteTargetLocation) return;
    setIsDeletingLocation(true);
    try {
      const response = await deleteLocation({ businessCode, id: deleteTargetLocation.id });
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to delete location');
        return;
      }
      toast.success(response.message || 'Location deleted successfully.');
      setDeleteTargetLocation(null);
      await fetchWarehouses();
    } catch (error) {
      console.error('Failed to delete location', error);
      toast.error('Failed to delete location');
    } finally {
      setIsDeletingLocation(false);
    }
  };

  const navigateToWarehousesTab = (): void => {
    setMainTab('warehouses');
  };

  return (
    <div className="w-full ">
      {typeConfigError && (
        <div className="mb-4 rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          {typeConfigError}
        </div>
      )}

      <div className=" flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between  lg:flex-1">
        <div className="flex w-full items-center justify-between border-b border-[#e4e4e6] px-4 pt-4">
          <div className="flex flex-wrap items-end gap-6">
            {MAIN_TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMainTab(key)}
                className={`relative pb-4 text-[14px] font-medium ${mainTab === key ? 'text-[#059669]' : 'text-[#686868] hover:text-[#1e1e1e]'
                  }`}
              >
                {label}
                {mainTab === key ? (
                  <span className="absolute bottom-[-5px] left-0 right-0 h-0.5 rounded-full bg-[#059669]" />
                ) : null}
              </button>
            ))}

          </div>
          <div className="flex flex-shrink-0 flex-wrap items-center justify-end gap-3 pb-1">
            {mainTab === 'products' ? (
              <>
                <Menu as="div" className="relative">
                  <Menu.Button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
                  >
                    <Filter className="h-4 w-4" />
                    Filter
                    <ChevronDown className="h-4 w-4 opacity-70" />
                  </Menu.Button>
                  <Transition
                    as={Fragment}
                    enter="transition ease-out duration-100"
                    enterFrom="transform opacity-0 scale-95"
                    enterTo="transform opacity-100 scale-100"
                    leave="transition ease-in duration-75"
                    leaveFrom="transform opacity-100 scale-100"
                    leaveTo="transform opacity-0 scale-95"
                  >
                    <Menu.Items className="absolute right-0 z-20 mt-2 max-h-[min(420px,70vh)] w-[260px] origin-top-right overflow-y-auto rounded-[12px] border border-[#e8e8e8] bg-white p-3 shadow-lg focus:outline-none">
                      <p className="mb-2 px-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">Category</p>
                      <select
                        value={productCategory}
                        onChange={(e) => setProductCategory(e.target.value)}
                        className="mb-3 w-full rounded-[8px] border border-[#e4e4e6] px-2 py-2 text-[13px] text-[#686868] outline-none"
                      >
                        <option value="all">All categories</option>
                        {productCategoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <p className="mb-2 px-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">Status</p>
                      <div className="mb-3 grid grid-cols-3 gap-1">
                        {(['all', 'active', 'inactive'] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setProductStatus(s)}
                            className={`rounded-[8px] px-2 py-1.5 text-[12px] capitalize ${productStatus === s ? 'bg-[#e8f6ed] text-[#059669]' : 'text-[#686868] hover:bg-[#f6f6f6]'
                              }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      <p className="mb-2 px-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">Season tag</p>
                      <select
                        value={productSeason}
                        onChange={(e) => setProductSeason(e.target.value)}
                        className="w-full rounded-[8px] border border-[#e4e4e6] px-2 py-2 text-[13px] text-[#686868] outline-none"
                      >
                        <option value="all">All seasons</option>
                        {productSeasonOptions.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </Menu.Items>
                  </Transition>
                </Menu>
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#059669] px-5 py-2.5 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
                >
                  <Plus className="h-4 w-4" />
                  Add New Product
                </button>
              </>
            ) : (
              <>
                <Menu as="div" className="relative">
                  <Menu.Button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
                  >
                    <Filter className="h-4 w-4" />
                    Filter
                    <ChevronDown className="h-4 w-4 opacity-70" />
                  </Menu.Button>
                  <Transition
                    as={Fragment}
                    enter="transition ease-out duration-100"
                    enterFrom="transform opacity-0 scale-95"
                    enterTo="transform opacity-100 scale-100"
                    leave="transition ease-in duration-75"
                    leaveFrom="transform opacity-100 scale-100"
                    leaveTo="transform opacity-0 scale-95"
                  >
                    <Menu.Items className="absolute right-0 z-20 mt-2 w-[240px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-2 shadow-lg focus:outline-none">
                      {mainTab === 'overview' ? (
                        <>
                          <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">
                            Time range (UI only)
                          </p>
                          <p className="mb-2 px-2 text-[11px] leading-snug text-[#9ca3af]">
                            Backend analytics not wired yet; selection is for future use.
                          </p>
                          {(
                            [
                              ['all', 'All time'],
                              ['month', 'This month'],
                              ['quarter', 'This quarter'],
                            ] as const
                          ).map(([key, label]) => (
                            <Menu.Item key={key}>
                              {({ focus }) => (
                                <button
                                  type="button"
                                  onClick={() => setOverviewPeriod(key)}
                                  className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''
                                    }`}
                                >
                                  {label}
                                  {overviewPeriod === key ? (
                                    <Check className="h-4 w-4 text-[#059669]" />
                                  ) : null}
                                </button>
                              )}
                            </Menu.Item>
                          ))}
                        </>
                      ) : (
                        <>
                          <Menu.Item>
                            {({ focus }) => (
                              <button
                                type="button"
                                onClick={() => setWarehouseSort('name_asc')}
                                className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''
                                  }`}
                              >
                                Name (A–Z)
                                {warehouseSort === 'name_asc' ? (
                                  <Check className="h-4 w-4 text-[#059669]" />
                                ) : null}
                              </button>
                            )}
                          </Menu.Item>
                          <Menu.Item>
                            {({ focus }) => (
                              <button
                                type="button"
                                onClick={() => setWarehouseSort('name_desc')}
                                className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''
                                  }`}
                              >
                                Name (Z–A)
                                {warehouseSort === 'name_desc' ? (
                                  <Check className="h-4 w-4 text-[#059669]" />
                                ) : null}
                              </button>
                            )}
                          </Menu.Item>
                          <Menu.Item>
                            {({ focus }) => (
                              <button
                                type="button"
                                onClick={() => setWarehouseSort('usage_desc')}
                                className={`flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''
                                  }`}
                              >
                                Usage (high first)
                                {warehouseSort === 'usage_desc' ? (
                                  <Check className="h-4 w-4 text-[#059669]" />
                                ) : null}
                              </button>
                            )}
                          </Menu.Item>
                        </>
                      )}
                    </Menu.Items>
                  </Transition>
                </Menu>
                <button
                  type="button"
                  disabled={noBusinessCode || warehouseTypeId == null}
                  onClick={handleOpenCreate}
                  className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#059669] px-5 py-2.5 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  Create Warehouse
                </button>
              </>
            )}
          </div>
        </div>


      </div>

      <div className="p-4">
        {mainTab === 'overview' && (
          <WarehouseOverviewTab
            businessCode={businessCode}
            warehouseRows={warehouseRows}
            warehouseTypeId={warehouseTypeId}
            locationsLoading={locationsLoading}
            overviewPeriod={overviewPeriod}
            onNavigateToWarehouses={navigateToWarehousesTab}
          />
        )}

        {mainTab === 'warehouses' && (
          <WarehouseWarehousesTab
            warehouseRows={warehouseRows}
            warehouseTypeId={warehouseTypeId}
            locationsLoading={locationsLoading}
            locationsError={locationsError}
            sortOption={warehouseSort}
            onViewDetails={openDetails}
            onEdit={handleOpenEdit}
            onDeleteRequest={(row) => setDeleteTargetLocation(row)}
          />
        )}

        {mainTab === 'products' && businessCode && (
          <WarehouseProductsTab
            businessCode={businessCode}
            productCategory={productCategory}
            productStatus={productStatus}
            productSeason={productSeason}
            productsRefreshKey={productsRefreshKey}
            onViewProduct={openProductDetail}
            onAvailableSeasonsDiscovered={handleAvailableSeasonsDiscovered}
          />
        )}
      </div>



      {businessCode && (
        <>
          <CreateOrganizationLocationDrawer
            isOpen={isCreateOpen}
            onClose={() => {
              setIsCreateOpen(false);
              setEditingLocation(null);
            }}
            onSuccess={() => {
              void fetchWarehouses();
            }}
            businessCode={businessCode}
            variant="warehouse"
            mode={editingLocation ? 'edit' : 'create'}
            locationId={editingLocation?.id}
            initialLocation={editingLocation ? {
              locationName: editingLocation.locationName,
              locationTypeId: editingLocation.locationTypeId,
              stateId: 0,
              lgaId: 0,
              address: coalesceTrimmedLocationString(editingLocation.address),
              capacity: editingLocation.capacity,
              capacityType: editingLocation.capacityType,
            } : undefined}
          />
          <ConfirmDeleteModal
            isOpen={Boolean(deleteTargetLocation)}
            title="Remove location"
            description={`Are you sure you want to remove "${deleteTargetLocation?.locationName ?? ''}"? This action cannot be undone.`}
            onCancel={() => {
              if (isDeletingLocation) return;
              setDeleteTargetLocation(null);
            }}
            onConfirm={() => void handleDelete()}
            isSubmitting={isDeletingLocation}
            confirmText="Remove"
          />
          <CreateProductModal
            isOpen={isAddProductOpen}
            onClose={() => setIsAddProductOpen(false)}
            businessCode={businessCode}
            onSuccess={() => {
              setProductsRefreshKey((k) => k + 1);
            }}
          />
        </>
      )}
    </div>
  );
};

export default OrganizationWarehouseManagement;
