import {
  CirclePlus,
  SquarePen,
  UserRound,
  Map,
} from 'lucide-react';

import { Warehouse_Detail_Icon } from '@/components/iconSvgs';
import type { LocationDetailsData } from '@/utils/warehouseLocationDetail';
import {
  coalesceTrimmedWarehouseDetailString,
  computeDetailUsagePercent,
  formatWarehouseDetailDate,
  formatWarehouseDisplayCode,
  resolveDetailLocationActiveKey,
} from '@/utils/warehouseLocationDetail';

export interface LocationDetailOverviewTabProps {
  locationId: number;
  data: LocationDetailsData;
  breadcrumbLocationName: string;
  onEditDetails: () => void;
  onAddSubWarehouse: () => void;
  onAssignAgent: () => void;
  onEditCapacity: () => void;
  onEditModules: () => void;
  onViewMap: () => void;
  onEditLocation: () => void;
  /** When false, hides Add Subwarehouse (sub-warehouse detail page). */
  showAddSubWarehouse?: boolean;
  /** Label for the location id field in the detail grid. */
  locationIdLabel?: string;
}

const outlineBtn =
  'inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]';

const DetailGrid = ({
  items,
}: {
  items: Array<{ label: string; value: string }>;
}) => (
  <div className="grid gap-2 sm:grid-cols-1 lg:grid-cols-5">
    {items.map(({ label, value }) => (
      <div key={label}>
        <p className="mb-1 text-[12px] text-[#9ca3af]">{label}</p>
        <p className="text-[14px] font-medium text-[#1e1e1e]">{value}</p>
      </div>
    ))}
  </div>
);

const LocationDetailOverviewTab = ({
  locationId,
  data,
  breadcrumbLocationName,
  onEditDetails,
  onAddSubWarehouse,
  onAssignAgent,
  onEditCapacity,
  onEditModules,
  onViewMap,
  onEditLocation,
  showAddSubWarehouse = true,
  locationIdLabel = 'Warehouse ID',
}: LocationDetailOverviewTabProps) => {
  const activeKey = resolveDetailLocationActiveKey(data.locationStatus);
  const usagePercent = computeDetailUsagePercent(data.capacity, data.stockLevel);
  const capacityTypeLabel = coalesceTrimmedWarehouseDetailString(data.capacityType);
  const capacityLabel =
    capacityTypeLabel !== ''
      ? `${data.capacity.toLocaleString('en-NG')} ${capacityTypeLabel}`
      : `${data.capacity.toLocaleString('en-NG')} MT`;

  const primaryAgentName =
    data.primaryAgent != null &&
    coalesceTrimmedWarehouseDetailString(data.primaryAgent.name) !== ''
      ? coalesceTrimmedWarehouseDetailString(data.primaryAgent.name)
      : '—';

  const temperatureControlLabel = coalesceTrimmedWarehouseDetailString(data.temperatureControlType);
  const ownershipLabel = coalesceTrimmedWarehouseDetailString(data.ownerShip);
  const addressLabel = coalesceTrimmedWarehouseDetailString(data.address);
  let tempLabel: string;
  if (!data.hasTemperatureControl) {
    tempLabel = 'Disabled';
  } else if (temperatureControlLabel !== '') {
    tempLabel = temperatureControlLabel;
  } else {
    tempLabel = 'Enabled';
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[16px] border border-[#efeff3] bg-white p-5 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start  flex-col gap-2">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#efeff3]">
              <Warehouse_Detail_Icon />

            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-semibold text-[#1e1e1e]">{breadcrumbLocationName}</h2>
                <div
                  className={`flex items-center justify-center border border-[#efeff3] gap-1 rounded-[40px] px-2 py-0.5 text-[12px] font-medium ${activeKey === 'active'
                    ? 'bg-[#FBFBFB] text-[#059669]'
                    : 'bg-[#FBFBFB] text-[#6A6A6A]'
                    }`}
                >
                  <svg width="4" height="4" viewBox="0 0 4 4" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="2" cy="2" r="2" fill={activeKey === 'active' ? '#16A34A' : '#6A6A6A'} />
                  </svg>

                  {activeKey === 'active' ? 'Active' : 'Inactive'}
                </div>
              </div>

            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={outlineBtn} onClick={onEditDetails}>
              <SquarePen className="h-4 w-4" />
              Edit details
            </button>
            {showAddSubWarehouse ? (
              <button type="button" className={outlineBtn} onClick={onAddSubWarehouse}>
                <CirclePlus className="h-4 w-4" />
                Add Subwarehouse
              </button>
            ) : null}
            <button type="button" className={outlineBtn} onClick={onAssignAgent}>
              <UserRound className="h-4 w-4" />
              Assign Agent
            </button>
          </div>
        </div>
        <DetailGrid
          items={[
            { label: locationIdLabel, value: formatWarehouseDisplayCode(locationId) },
            { label: 'Date Created', value: formatWarehouseDetailDate(data.dateOfCommissioning) },
            { label: 'Location Type', value: data.locationTypeName || '—' },
            { label: 'Ownership', value: ownershipLabel !== '' ? ownershipLabel : '—' },
            { label: 'Primary Agent', value: primaryAgentName },
          ]}
        />
      </section>

      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-[#F8F8F8] px-[24px] py-[14px] rounded-t-[16px]">
          <h3 className="text-[14px] font-medium text-[#989898]">Capacity & Operational Details</h3>
          <button type="button" className={outlineBtn} onClick={onEditCapacity}>
            <SquarePen className="h-4 w-4" />
            Edit details
          </button>
        </div>
        <div className="mb-4 px-[24px] py-[14px] w-full lg:w-1/3">
          <div className="mb-1 flex items-center justify-between text-[12px] text-[#686868]">
            <span>Capacity: {capacityLabel}</span>
            <span className="font-medium text-[#1e1e1e]">{usagePercent}% Used</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#efeff3]">
            <div
              className="h-full rounded-full bg-[#059669] transition-[width] duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-8 px-[24px] py-[14px]">
          <div>
            <p className="mb-1 text-[12px] text-[#9ca3af]">Temp Control</p>
            <p className="text-[14px] font-medium text-[#1e1e1e]">{tempLabel}</p>
          </div>
          <div>
            <p className="mb-1 text-[12px] text-[#9ca3af]">Date of Commissioning</p>
            <p className="text-[14px] font-medium text-[#1e1e1e]">
              {formatWarehouseDetailDate(data.dateOfCommissioning)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-[#F8F8F8] px-[24px] py-[14px] rounded-t-[16px]">
          <h3 className="text-[14px] font-medium text-[#989898]">Module Access Configuration</h3>
          <button type="button" className={outlineBtn} onClick={onEditModules}>
            <SquarePen className="h-4 w-4" />
            Edit details
          </button>
        </div>
        <p className="m text-[12px] text-[#9ca3af] px-[24px]">Enabled Modules</p>
        <div className="flex flex-wrap gap-2 px-[24px] py-[14px]">
          {data.modules.length === 0 ? (
            <span className="text-[14px] text-[#686868]">—</span>
          ) : (
            data.modules.map((m) => (
              <span
                key={m}
                className="rounded-full border border-[#e4e4e6] bg-white px-3 py-1.5 text-[13px] text-[#1e1e1e]"
              >
                {m}
              </span>
            ))
          )}
        </div>
      </section>

      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-[#F8F8F8] px-[24px] py-[14px] rounded-t-[16px]">
          <h3 className="text-[14px] font-medium text-[#989898]">Location Information</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={outlineBtn} onClick={onViewMap}>
              <Map className="h-4 w-4" />
              View Map
            </button>
            <button type="button" className={outlineBtn} onClick={onEditLocation}>
              <SquarePen className="h-4 w-4" />
              Edit details
            </button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 px-[24px] py-[14px]">
          <div className="sm:col-span-2">
            <p className="mb-1 text-[12px] text-[#9ca3af]">Address</p>
            <p className="text-[14px] font-medium text-[#1e1e1e]">
              {addressLabel !== '' ? addressLabel : '—'}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[12px] text-[#9ca3af]">Coordinates</p>
            <p className="text-[14px] font-medium text-[#1e1e1e]">
              {Number.isFinite(data.latitude) && Number.isFinite(data.longitude)
                ? `${data.latitude.toFixed(5)}, ${data.longitude.toFixed(5)}`
                : '—'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LocationDetailOverviewTab;
