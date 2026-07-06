import { ChevronDown } from 'lucide-react';

import type { NormalizedLovOption } from '../locationLovNormalize';

export interface StepBasicInfoProps {
  isWarehouseVariant: boolean;
  isSubWarehouse: boolean;
  parentWarehouseName?: string;
  requireOwnership: boolean;
  locationName: string;
  onLocationNameChange: (value: string) => void;
  locationTypeId: number;
  onLocationTypeIdChange: (id: number) => void;
  locationTypeOptions: NormalizedLovOption[];
  typesLoading: boolean;
  isLocationTypeOpen: boolean;
  setLocationTypeOpen: (open: boolean) => void;
  ownerShip: string;
  onOwnerShipChange: (value: string) => void;
  ownershipOptions: readonly string[];
}

const StepBasicInfo = ({
  isWarehouseVariant,
  isSubWarehouse,
  parentWarehouseName = '',
  requireOwnership,
  locationName,
  onLocationNameChange,
  locationTypeId,
  onLocationTypeIdChange,
  locationTypeOptions,
  typesLoading,
  isLocationTypeOpen,
  setLocationTypeOpen,
  ownerShip,
  onOwnerShipChange,
  ownershipOptions,
}: StepBasicInfoProps) => {
  const selectedLabel =
    locationTypeOptions.find((o) => o.id === locationTypeId)?.label ?? '';

  const trimmedParentName = parentWarehouseName.trim();
  const showParentWarehouse = isSubWarehouse && trimmedParentName !== '';

  const locationNameLabel = isSubWarehouse
    ? 'Sub-warehouse Name'
    : isWarehouseVariant
      ? 'Warehouse Name'
      : 'Location Name';

  const locationNamePlaceholder = isSubWarehouse
    ? 'Enter Sub-warehouse Name'
    : isWarehouseVariant
      ? 'Enter Warehouse Name'
      : 'Enter location name';

  return (
    <div className="space-y-5">
      <div>
        <div className="px-[12px] py-[6px] mb-2 border border-[#E4E4E6] rounded-[48px] bg-white text-[11px] font-medium uppercase tracking-wide text-[#9ca3af] w-fit">Step 1 of 5</div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Basic Information</h3>
        <p className="mt-1 text-[13px] text-[#686868]">
          {isWarehouseVariant
            ? 'Provide the core identification and ownership details of the warehouse.'
            : 'Provide the core identification details of the location.'}
        </p>
      </div>

      {showParentWarehouse ? (
        <div>
          <label className="mb-1 block text-[13px] text-[#686868]">Parent Warehouse</label>
          <input
            type="text"
            readOnly
            value={trimmedParentName}
            className="w-full rounded-[12px] border border-[#E4E4E6] bg-[#fafafa] px-3 py-2.5 text-[14px] text-[#686868] outline-none"
          />
        </div>
      ) : null}

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]">{locationNameLabel}</label>
        <input
          type="text"
          value={locationName}
          onChange={(e) => onLocationNameChange(e.target.value)}
          placeholder={locationNamePlaceholder}
          className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
        />
      </div>

      {!isWarehouseVariant ? (
        <div className="relative">
          <label className="mb-1 block text-[13px] text-[#686868]">Location Type</label>
          <button
            type="button"
            disabled={typesLoading}
            onClick={() => setLocationTypeOpen(!isLocationTypeOpen)}
            className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px] disabled:opacity-60"
          >
            <span className={selectedLabel ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
              {typesLoading ? 'Loading…' : selectedLabel || 'Select Type'}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
          </button>
          {isLocationTypeOpen && !typesLoading && (
            <div className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
              {locationTypeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onLocationTypeIdChange(opt.id);
                    setLocationTypeOpen(false);
                  }}
                  className="block w-full px-4 py-2.5 text-left text-[14px] hover:bg-[#f7f7f7]"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {requireOwnership ? (
        <div>
          <label className="mb-1 block text-[13px] text-[#686868]">Warehouse Ownership Type</label>
          <select
            value={ownerShip}
            onChange={(e) => onOwnerShipChange(e.target.value)}
            className="w-full appearance-none rounded-[12px] border border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
          >
            <option value="">Select Warehouse Ownership Type</option>
            {ownershipOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
};

export default StepBasicInfo;
