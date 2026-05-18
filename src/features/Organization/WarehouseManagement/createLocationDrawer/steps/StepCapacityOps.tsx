import { Calendar, ChevronDown } from 'lucide-react';

import { CAPACITY_TYPE_OPTIONS, WAREHOUSE_LOCATION_STATUS_OPTIONS } from '../createLocationWizardTypes';
import type { NormalizedLovOption } from '../locationLovNormalize';

export interface StepCapacityOpsProps {
  locationStatus: string;
  onLocationStatusChange: (value: string) => void;
  isLocationStatusOpen: boolean;
  setLocationStatusOpen: (open: boolean) => void;
  capacityInput: string;
  onCapacityInputChange: (value: string) => void;
  capacityType: string;
  onCapacityTypeChange: (value: string) => void;
  hasTemperatureControl: boolean;
  onHasTemperatureControlChange: (value: boolean) => void;
  temperatureOptions: NormalizedLovOption[];
  temperatureControlTypeId: number;
  onTemperatureControlTypeIdChange: (id: number) => void;
  isTemperatureTypeOpen: boolean;
  setTemperatureTypeOpen: (open: boolean) => void;
  dateOfCommissioning: string;
  onDateOfCommissioningChange: (value: string) => void;
}

const StepCapacityOps = ({
  locationStatus,
  onLocationStatusChange,
  isLocationStatusOpen,
  setLocationStatusOpen,
  capacityInput,
  onCapacityInputChange,
  capacityType,
  onCapacityTypeChange,
  hasTemperatureControl,
  onHasTemperatureControlChange,
  temperatureOptions,
  temperatureControlTypeId,
  onTemperatureControlTypeIdChange,
  isTemperatureTypeOpen,
  setTemperatureTypeOpen,
  dateOfCommissioning,
  onDateOfCommissioningChange,
}: StepCapacityOpsProps) => {
  const selectedTempLabel =
    temperatureOptions.find((o) => o.id === temperatureControlTypeId)?.label ?? '';

  const capacityTypeOptionValues = CAPACITY_TYPE_OPTIONS as readonly string[];
  const showLegacyCapacityTypeOption =
    capacityType.trim() !== '' && !capacityTypeOptionValues.includes(capacityType);

  return (
    <div className="space-y-5">
      <div>
        <div className="px-[12px] py-[6px] mb-2 border border-[#E4E4E6] rounded-[48px] bg-white text-[11px] font-medium uppercase tracking-wide text-[#9ca3af] w-fit">Step 5 of 5</div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Capacity & Operational Details</h3>
      </div>

      <div className="relative">
        <label className="mb-1 block text-[13px] text-[#686868]">Warehouse Status</label>
        <button
          type="button"
          onClick={() => setLocationStatusOpen(!isLocationStatusOpen)}
          className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
        >
          <span className={locationStatus.trim() !== '' ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
            {locationStatus.trim() !== '' ? locationStatus : 'Select status'}
          </span>
          <ChevronDown className="h-4 w-4 text-[#686868]" />
        </button>
        {isLocationStatusOpen ? (
          <div className="absolute z-20 mt-1 max-h-48 w-full divide-y divide-[#efeff3] overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
            {WAREHOUSE_LOCATION_STATUS_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onLocationStatusChange(opt);
                  setLocationStatusOpen(false);
                }}
                className="block w-full px-4 py-2.5 text-left text-[14px] text-[#1e1e1e] hover:bg-[#f7f7f7]"
              >
                {opt}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]">Storage Capacity</label>
        <div className="flex overflow-hidden rounded-[12px] border border-[#E4E4E6]">
          <input
            type="text"
            inputMode="decimal"
            value={capacityInput}
            onChange={(e) => onCapacityInputChange(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder="0"
            className="min-w-0 flex-1 border-0 px-3 py-2.5 text-[14px] outline-none focus:ring-0"
          />
          <select
            aria-label="Storage capacity unit"
            value={capacityType}
            onChange={(e) => onCapacityTypeChange(e.target.value)}
            className="min-h-[42px] min-w-[88px] shrink-0 cursor-pointer border-0 border-l border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:ring-0"
          >
            {CAPACITY_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
            {showLegacyCapacityTypeOption ? (
              <option value={capacityType}>{capacityType}</option>
            ) : null}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-[13px] text-[#686868]">Temperature Control</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onHasTemperatureControlChange(true)}
            className={`rounded-[12px] border-2 px-4 py-4 text-left text-[14px] font-medium ${hasTemperatureControl
              ? 'border-[#059669] bg-[#ecfdf5] text-[#059669]'
              : 'border-[#e4e4e6] bg-white text-[#1e1e1e]'
              }`}
          >
            <span className="mb-1 flex items-center gap-2">
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${hasTemperatureControl ? 'border-[#059669] bg-[#059669]' : 'border-[#d1d5db]'
                  }`}
              >
                {hasTemperatureControl ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
              </span>
              Yes
            </span>
          </button>
          <button
            type="button"
            onClick={() => onHasTemperatureControlChange(false)}
            className={`rounded-[12px] border-2 px-4 py-4 text-left text-[14px] font-medium ${!hasTemperatureControl
              ? 'border-[#059669] bg-[#ecfdf5] text-[#059669]'
              : 'border-[#e4e4e6] bg-white text-[#1e1e1e]'
              }`}
          >
            <span className="mb-1 flex items-center gap-2">
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${!hasTemperatureControl ? 'border-[#059669] bg-[#059669]' : 'border-[#d1d5db]'
                  }`}
              >
                {!hasTemperatureControl ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
              </span>
              No
            </span>
          </button>
        </div>
      </div>

      {hasTemperatureControl ? (
        <div className="relative">
          <label className="mb-1 block text-[13px] text-[#686868]">Temperature Type</label>
          <button
            type="button"
            onClick={() => setTemperatureTypeOpen(!isTemperatureTypeOpen)}
            className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
          >
            <span className={selectedTempLabel ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
              {selectedTempLabel || 'Select'}
            </span>
            <ChevronDown className="h-4 w-4 text-[#686868]" />
          </button>
          {isTemperatureTypeOpen && (
            <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
              {temperatureOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onTemperatureControlTypeIdChange(opt.id);
                    setTemperatureTypeOpen(false);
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

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]">Date of Commissioning</label>
        <div className="relative flex items-center">
          <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-[#9ca3af]" />
          <input
            type="date"
            value={dateOfCommissioning}
            onChange={(e) => onDateOfCommissioningChange(e.target.value)}
            className="w-full rounded-[12px] border border-[#E4E4E6] py-2.5 pl-10 pr-10 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
          />
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#9ca3af]" />
        </div>
      </div>
    </div>
  );
};

export default StepCapacityOps;
