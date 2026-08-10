import { ChevronDown, Search } from 'lucide-react';

import {
  FARMER_EDUCATION_LEVELS,
  FARMER_YEARS_IN_AGRIC_OPTIONS,
} from './addFarmerDrawerOptions';

import { Cities, States, Wards } from '@/services/admin/agents/types';
import { valueChainData } from '@/services/shared/type';

const fieldClassName =
  'w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669] bg-white';

export interface AddFarmerLocationStepProps {
  selectedState: States | null;
  selectedLga: Cities | null;
  selectedWard: Wards | null;
  farmerCategory: string;
  highestLevelOfEducation: string;
  yearsInAgric: number;
  showFarmingProfileExtras: boolean;
  stateSearchTerm: string;
  lgaSearchTerm: string;
  wardSearchTerm: string;
  isStateDropdownOpen: boolean;
  isLgaDropdownOpen: boolean;
  isWardDropdownOpen: boolean;
  filteredStates: States[];
  filteredLgas: Cities[];
  filteredWards: Wards[];
  onStateSearchTermChange: (value: string) => void;
  onLgaSearchTermChange: (value: string) => void;
  onWardSearchTermChange: (value: string) => void;
  onToggleStateDropdown: () => void;
  onToggleLgaDropdown: () => void;
  onToggleWardDropdown: () => void;
  onSelectState: (state: States) => void;
  onSelectLga: (lga: Cities) => void;
  onSelectWard: (ward: Wards) => void;
  onFarmerCategoryChange: (value: string) => void;
  onEducationChange: (value: string) => void;
  onYearsInAgricChange: (value: number) => void;
}

/**
 * Step 2 — location selectors and farming profile fields.
 */
export function AddFarmerLocationStep({
  selectedState,
  selectedLga,
  selectedWard,
  farmerCategory,
  highestLevelOfEducation,
  yearsInAgric,
  showFarmingProfileExtras,
  stateSearchTerm,
  lgaSearchTerm,
  wardSearchTerm,
  isStateDropdownOpen,
  isLgaDropdownOpen,
  isWardDropdownOpen,
  filteredStates,
  filteredLgas,
  filteredWards,
  onStateSearchTermChange,
  onLgaSearchTermChange,
  onWardSearchTermChange,
  onToggleStateDropdown,
  onToggleLgaDropdown,
  onToggleWardDropdown,
  onSelectState,
  onSelectLga,
  onSelectWard,
  onFarmerCategoryChange,
  onEducationChange,
  onYearsInAgricChange,
}: AddFarmerLocationStepProps) {
  return (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
          Location and farming details
        </h2>
        <p className="text-[#686868] text-[13px]">
          Tell us where the farmer operates and their farming background.
        </p>
      </div>

      <div className="space-y-6">
        <div className="border-b border-[#e4e4e6] pb-4 space-y-4">
          <h3 className="text-[#1e1e1e] text-[14px] font-medium">Location</h3>
          <div className="relative">
            <label className="block text-[13px] text-[#686868] mb-1">State</label>
            <div
              className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
              onClick={onToggleStateDropdown}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleStateDropdown();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Select state"
            >
              <span
                className={`text-[13px] ${selectedState ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}
              >
                {selectedState?.state ?? 'Select'}
              </span>
              <ChevronDown className="w-4 h-4 text-[#686868]" />
            </div>
            {isStateDropdownOpen ? (
              <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                  <div className="relative">
                    <input
                      type="text"
                      value={stateSearchTerm}
                      onChange={(e) => onStateSearchTermChange(e.target.value)}
                      className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                      placeholder="Search states..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                  </div>
                </div>
                {filteredStates.map((state) => (
                  <div
                    key={state.stateId}
                    className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                    onClick={() => onSelectState(state)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectState(state);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${state.state}`}
                  >
                    {state.state}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-[13px] text-[#686868] mb-1">LGA</label>
              <div
                className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
                onClick={() => {
                  if (selectedState) onToggleLgaDropdown();
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && selectedState) {
                    e.preventDefault();
                    onToggleLgaDropdown();
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Select LGA"
                aria-disabled={!selectedState}
              >
                <span
                  className={`text-[13px] ${selectedLga ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}
                >
                  {selectedLga?.name ?? 'Select'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </div>
              {isLgaDropdownOpen && selectedState ? (
                <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                  <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                    <div className="relative">
                      <input
                        type="text"
                        value={lgaSearchTerm}
                        onChange={(e) => onLgaSearchTermChange(e.target.value)}
                        className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                        placeholder="Search LGAs..."
                      />
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                    </div>
                  </div>
                  {filteredLgas.map((lga) => (
                    <div
                      key={lga.lgaId}
                      className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                      onClick={() => onSelectLga(lga)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectLga(lga);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${lga.name}`}
                    >
                      {lga.name}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="relative">
              <label className="block text-[13px] text-[#686868] mb-1">Ward</label>
              <div
                className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
                onClick={() => {
                  if (selectedLga) onToggleWardDropdown();
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && selectedLga) {
                    e.preventDefault();
                    onToggleWardDropdown();
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Select ward"
                aria-disabled={!selectedLga}
              >
                <span
                  className={`text-[13px] ${selectedWard ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}
                >
                  {selectedWard?.name ?? 'Select'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </div>
              {isWardDropdownOpen && selectedLga ? (
                <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                  <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                    <div className="relative">
                      <input
                        type="text"
                        value={wardSearchTerm}
                        onChange={(e) => onWardSearchTermChange(e.target.value)}
                        className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                        placeholder="Search wards..."
                      />
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                    </div>
                  </div>
                  {filteredWards.map((ward) => (
                    <div
                      key={ward.wardId}
                      className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                      onClick={() => onSelectWard(ward)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectWard(ward);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${ward.name}`}
                    >
                      {ward.name}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-[#1e1e1e] text-[14px] font-medium">Farming Profile</h3>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">
              Farmer category
            </label>
            <select
              value={farmerCategory}
              onChange={(e) => onFarmerCategoryChange(e.target.value)}
              className={fieldClassName}
            >
              <option value="">Select</option>
              {valueChainData.map((cat) => (
                <option key={cat.FarmerCategory} value={cat.FarmerCategory}>
                  {cat.FarmerCategory}
                </option>
              ))}
            </select>
          </div>
          {showFarmingProfileExtras ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[13px] text-[#686868] mb-1">
                  Highest level of education
                </label>
                <select
                  value={highestLevelOfEducation}
                  onChange={(e) => onEducationChange(e.target.value)}
                  className={fieldClassName}
                >
                  <option value="">Select</option>
                  {FARMER_EDUCATION_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] text-[#686868] mb-1">
                  Years in agribusiness
                </label>
                <select
                  value={yearsInAgric ? String(yearsInAgric) : ''}
                  onChange={(e) =>
                    onYearsInAgricChange(
                      e.target.value ? Number(e.target.value) : 0,
                    )
                  }
                  className={fieldClassName}
                >
                  <option value="">Select</option>
                  {FARMER_YEARS_IN_AGRIC_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
