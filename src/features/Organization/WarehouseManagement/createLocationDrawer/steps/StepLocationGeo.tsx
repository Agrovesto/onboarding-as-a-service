import { ChevronDown, Search } from 'lucide-react';

import type { Cities, States, Wards } from '@/services/admin/agents/types';

export interface StepLocationGeoProps {
  states: States[];
  cities: Cities[];
  wards: Wards[];
  selectedState: States | null;
  selectedLga: Cities | null;
  selectedWard: Wards | null;
  stateSearchTerm: string;
  lgaSearchTerm: string;
  wardSearchTerm: string;
  onStateSearchTermChange: (value: string) => void;
  onLgaSearchTermChange: (value: string) => void;
  onWardSearchTermChange: (value: string) => void;
  onSelectState: (state: States) => void;
  onSelectLga: (lga: Cities) => void;
  onSelectWard: (ward: Wards | null) => void;
  isStateOpen: boolean;
  isLgaOpen: boolean;
  isWardOpen: boolean;
  onToggleStateOpen: () => void;
  onToggleLgaOpen: () => void;
  onToggleWardOpen: () => void;
  addressLine: string;
  onAddressLineChange: (value: string) => void;
  latitude: string;
  longitude: string;
  onLatitudeChange: (value: string) => void;
  onLongitudeChange: (value: string) => void;
  filteredStates: States[];
  filteredLgas: Cities[];
  filteredWards: Wards[];
}

const StepLocationGeo = ({
  selectedState,
  selectedLga,
  selectedWard,
  stateSearchTerm,
  lgaSearchTerm,
  wardSearchTerm,
  onStateSearchTermChange,
  onLgaSearchTermChange,
  onWardSearchTermChange,
  onSelectState,
  onSelectLga,
  onSelectWard,
  isStateOpen,
  isLgaOpen,
  isWardOpen,
  onToggleStateOpen,
  onToggleLgaOpen,
  onToggleWardOpen,
  addressLine,
  onAddressLineChange,
  latitude,
  longitude,
  onLatitudeChange,
  onLongitudeChange,
  filteredStates,
  filteredLgas,
  filteredWards,
}: StepLocationGeoProps) => {
  return (
    <div className="space-y-6">
      <div>
        <div className="px-[12px] py-[6px] mb-2 border border-[#E4E4E6] rounded-[48px] bg-white text-[11px] font-medium uppercase tracking-wide text-[#9ca3af] w-fit">Step 3 of 5</div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Location Information</h3>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <label className="mb-1 block text-[13px] text-[#686868]">State</label>
          <div
            className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
            onClick={onToggleStateOpen}
          >
            <Search className="h-4 w-4 shrink-0 text-[#686868]" />
            <input
              type="text"
              placeholder="Select"
              value={stateSearchTerm || (selectedState?.state ?? '')}
              onChange={(e) => {
                onStateSearchTermChange(e.target.value);
              }}
              onFocus={() => onToggleStateOpen()}
              className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#989898]"
            />
            <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
          </div>
          {isStateOpen && (
            <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
              {filteredStates.map((s) => (
                <button
                  key={s.stateId}
                  type="button"
                  onClick={() => onSelectState(s)}
                  className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                >
                  {s.state}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">LGA</label>
            <div
              className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
              onClick={onToggleLgaOpen}
            >
              <Search className="h-4 w-4 shrink-0 text-[#686868]" />
              <input
                type="text"
                placeholder="Select"
                value={lgaSearchTerm || (selectedLga?.name ?? '')}
                onChange={(e) => onLgaSearchTermChange(e.target.value)}
                onFocus={() => onToggleLgaOpen()}
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#989898]"
              />
              <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
            </div>
            {isLgaOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                {filteredLgas.map((c) => (
                  <button
                    key={c.lgaId}
                    type="button"
                    onClick={() => onSelectLga(c)}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">Ward</label>
            <div
              className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
              onClick={onToggleWardOpen}
            >
              <Search className="h-4 w-4 shrink-0 text-[#686868]" />
              <input
                type="text"
                placeholder="Select"
                value={wardSearchTerm || (selectedWard?.name ?? '')}
                onChange={(e) => onWardSearchTermChange(e.target.value)}
                onFocus={() => onToggleWardOpen()}
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#989898]"
              />
              <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
            </div>
            {isWardOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                <button
                  type="button"
                  onClick={() => onSelectWard(null)}
                  className="block w-full px-4 py-2 text-left text-[14px] text-[#686868] hover:bg-[#f7f7f7]"
                >
                  Clear
                </button>
                {filteredWards.map((w) => (
                  <button
                    key={w.wardId}
                    type="button"
                    onClick={() => onSelectWard(w)}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[13px] text-[#686868]">Full Address</label>
          <input
            type="text"
            value={addressLine}
            onChange={(e) => onAddressLineChange(e.target.value)}
            placeholder="Enter Full Address"
            className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
          />
        </div>
      </div>

      <div className="border-t border-[#efeff3] pt-4">
        <h4 className="mb-3 text-[15px] font-semibold text-[#1e1e1e]">Geolocation</h4>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Latitude</label>
            <input
              type="text"
              inputMode="decimal"
              value={latitude}
              onChange={(e) => onLatitudeChange(e.target.value)}
              placeholder="0"
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Longitude</label>
            <input
              type="text"
              inputMode="decimal"
              value={longitude}
              onChange={(e) => onLongitudeChange(e.target.value)}
              placeholder="0"
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default StepLocationGeo;
