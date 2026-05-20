/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { ChevronDown, Search } from 'lucide-react';

import type { Cities, States, Wards } from '@/services/admin/agents/types';

const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;

export interface AgentDrawerAddressFieldsProps {
  gender: string;
  onGenderChange: (value: string) => void;
  isGenderOpen: boolean;
  onGenderOpenChange: (open: boolean) => void;
  states: States[];
  cities: Cities[];
  wards: Wards[];
  selectedState: States | null;
  selectedLga: Cities | null;
  selectedWard: Wards | null;
  onSelectState: (state: States) => void;
  onSelectLga: (lga: Cities) => void;
  onSelectWard: (ward: Wards) => void;
  stateSearchTerm: string;
  lgaSearchTerm: string;
  wardSearchTerm: string;
  onStateSearchTermChange: (value: string) => void;
  onLgaSearchTermChange: (value: string) => void;
  onWardSearchTermChange: (value: string) => void;
  isStateOpen: boolean;
  isLgaOpen: boolean;
  isWardOpen: boolean;
  onStateOpenChange: (open: boolean) => void;
  onLgaOpenChange: (open: boolean) => void;
  onWardOpenChange: (open: boolean) => void;
}

/**
 * Gender plus State / LGA / Ward searchable dropdowns for organization agent drawers.
 */
const AgentDrawerAddressFields = ({
  gender,
  onGenderChange,
  isGenderOpen,
  onGenderOpenChange,
  states,
  cities,
  wards,
  selectedState,
  selectedLga,
  selectedWard,
  onSelectState,
  onSelectLga,
  onSelectWard,
  stateSearchTerm,
  lgaSearchTerm,
  wardSearchTerm,
  onStateSearchTermChange,
  onLgaSearchTermChange,
  onWardSearchTermChange,
  isStateOpen,
  isLgaOpen,
  isWardOpen,
  onStateOpenChange,
  onLgaOpenChange,
  onWardOpenChange,
}: AgentDrawerAddressFieldsProps) => {
  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase()),
  );
  const filteredLgas = cities.filter((c) =>
    c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase()),
  );
  const filteredWards = wards.filter((w) =>
    w.name.toLowerCase().includes(wardSearchTerm.toLowerCase()),
  );

  return (
    <>
      <div className="relative">
        <label className="mb-1 block text-[13px] text-[#686868]">Gender</label>
        <button
          type="button"
          onClick={() => onGenderOpenChange(!isGenderOpen)}
          className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
        >
          <span className={gender ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
            {gender || 'Select'}
          </span>
          <ChevronDown className="h-4 w-4 text-[#686868]" />
        </button>
        {isGenderOpen && (
          <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
            {GENDER_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onGenderChange(opt);
                  onGenderOpenChange(false);
                }}
                className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative">
        <label className="mb-1 block text-[13px] text-[#686868]">State</label>
        <div
          className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
          onClick={() => onStateOpenChange(!isStateOpen)}
        >
          <Search className="h-4 w-4 shrink-0 text-[#686868]" />
          <input
            type="text"
            placeholder="Search states..."
            value={stateSearchTerm || (selectedState?.state ?? '')}
            onChange={(e) => onStateSearchTermChange(e.target.value)}
            onFocus={() => onStateOpenChange(true)}
            className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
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

      <div className="relative">
        <label className="mb-1 block text-[13px] text-[#686868]">LGA</label>
        <div
          className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
          onClick={() => onLgaOpenChange(!isLgaOpen)}
        >
          <Search className="h-4 w-4 shrink-0 text-[#686868]" />
          <input
            type="text"
            placeholder="Search LGA..."
            value={lgaSearchTerm || (selectedLga?.name ?? '')}
            onChange={(e) => onLgaSearchTermChange(e.target.value)}
            onFocus={() => onLgaOpenChange(true)}
            className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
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
          onClick={() => onWardOpenChange(!isWardOpen)}
        >
          <Search className="h-4 w-4 shrink-0 text-[#686868]" />
          <input
            type="text"
            placeholder="Search ward..."
            value={wardSearchTerm || (selectedWard?.name ?? '')}
            onChange={(e) => onWardSearchTermChange(e.target.value)}
            onFocus={() => onWardOpenChange(true)}
            className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
          />
          <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
        </div>
        {isWardOpen && (
          <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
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
    </>
  );
};

export default AgentDrawerAddressFields;
