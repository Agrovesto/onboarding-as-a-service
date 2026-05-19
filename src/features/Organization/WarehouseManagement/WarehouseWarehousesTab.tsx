import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import WarehouseLocationCard from './WarehouseLocationCard';

import {
  computeUsagePercent,
  formatWarehouseLocationLine,
  resolveLocationActiveStatus,
  resolveLocationUsageStock,
  type LocationListRow,
} from '@/utils/organizationWarehouse';

export type WarehouseStatusTab = 'all' | 'active' | 'inactive';

export type WarehouseSortOption = 'name_asc' | 'name_desc' | 'usage_desc';

export interface WarehouseWarehousesTabProps {
  warehouseRows: LocationListRow[];
  warehouseTypeId: number | null;
  locationsLoading: boolean;
  locationsError: string | null;
  sortOption: WarehouseSortOption;
  onViewDetails: (locationId: number) => void;
  onEdit: (row: LocationListRow) => void;
  onDeleteRequest: (row: LocationListRow) => void;
}

const WarehouseWarehousesTab = ({
  warehouseRows,
  warehouseTypeId,
  locationsLoading,
  locationsError,
  sortOption,
  onViewDetails,
  onEdit,
  onDeleteRequest,
}: WarehouseWarehousesTabProps) => {
  const [searchText, setSearchText] = useState('');
  const [statusTab, setStatusTab] = useState<WarehouseStatusTab>('all');

  const searchFiltered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return warehouseRows;
    return warehouseRows.filter((row) => {
      const haystack = [
        row.locationName,
        row.address ?? '',
        row.locationTypeName ?? '',
        row.locationStatus ?? '',
        row.primaryAgent?.name ?? '',
      ]
        .map((part) => (typeof part === 'string' ? part.trim() : ''))
        .filter((part) => part !== '')
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [warehouseRows, searchText]);

  const tabCounts = useMemo(() => {
    const all = searchFiltered.length;
    const active = searchFiltered.filter((r) => resolveLocationActiveStatus(r)).length;
    const inactive = searchFiltered.filter((r) => !resolveLocationActiveStatus(r)).length;
    return { all, active, inactive };
  }, [searchFiltered]);

  const displayedRows = useMemo(() => {
    let rows: LocationListRow[];
    if (statusTab === 'active') {
      rows = searchFiltered.filter((r) => resolveLocationActiveStatus(r));
    } else if (statusTab === 'inactive') {
      rows = searchFiltered.filter((r) => !resolveLocationActiveStatus(r));
    } else {
      rows = [...searchFiltered];
    }

    const sorted = [...rows];
    if (sortOption === 'name_asc') {
      sorted.sort((a, b) => a.locationName.localeCompare(b.locationName, 'en'));
    } else if (sortOption === 'name_desc') {
      sorted.sort((a, b) => b.locationName.localeCompare(a.locationName, 'en'));
    } else {
      sorted.sort(
        (a, b) =>
          computeUsagePercent(b.capacity, resolveLocationUsageStock(b)) -
          computeUsagePercent(a.capacity, resolveLocationUsageStock(a)),
      );
    }
    return sorted;
  }, [searchFiltered, statusTab, sortOption]);

  const capacityLabel = (row: LocationListRow): string => {
    const unit = typeof row.capacityType === 'string' ? row.capacityType.trim() : '';
    const cap = Number.isFinite(row.capacity) ? row.capacity.toLocaleString('en-NG') : '0';
    return unit ? `${cap} ${unit}` : cap;
  };

  return (
    <>
      <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <p className="max-w-xl text-[14px] leading-relaxed text-[#686868]">
          Monitor your storage, financed inventory, and warehouse performance.
        </p>
        <div className="flex w-full min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-3 py-2 sm:max-w-[320px]">
          <Search className="h-4 w-4 shrink-0 text-[#b0b0b0]" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search warehouses"
            className="min-w-0 flex-1 text-[13px] text-[#686868] outline-none placeholder:text-[#b0b0b0]"
          />
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-6 border-b border-[#e4e4e6]">
        {(
          [
            ['all', 'All', tabCounts.all],
            ['active', 'Active', tabCounts.active],
            ['inactive', 'Inactive', tabCounts.inactive],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusTab(key)}
            className={`relative pb-3 text-[14px] font-medium ${statusTab === key ? 'text-[#059669]' : 'text-[#686868] hover:text-[#1e1e1e]'
              }`}
          >
            {label} ({count})
            {statusTab === key ? (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#059669]" />
            ) : null}
          </button>
        ))}
      </div>

      {locationsLoading && (
        <div className="py-16 text-center text-[14px] text-[#686868]">Loading warehouses…</div>
      )}

      {!locationsLoading && locationsError && (
        <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[14px] text-[#b91c1c]">
          {locationsError}
        </div>
      )}

      {!locationsLoading && !locationsError && displayedRows.length === 0 && (
        <div className="rounded-[14px] border border-dashed border-[#e4e4e6] bg-[#fafafa] py-16 text-center text-[14px] text-[#686868]">
          {warehouseTypeId == null
            ? 'No warehouses to show until the warehouse location type is configured.'
            : 'No warehouses match your filters.'}
        </div>
      )}

      {!locationsLoading && !locationsError && displayedRows.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayedRows.map((row) => (
            <WarehouseLocationCard
              key={row.id}
              row={row}
              locationLine={formatWarehouseLocationLine(row)}
              capacityLabel={capacityLabel(row)}
              usagePercent={computeUsagePercent(row.capacity, resolveLocationUsageStock(row))}
              onViewDetails={() => onViewDetails(row.id)}
              onEdit={() => onEdit(row)}
              onDelete={() => onDeleteRequest(row)}
            />
          ))}
        </div>
      )}
    </>
  );
};

export default WarehouseWarehousesTab;
