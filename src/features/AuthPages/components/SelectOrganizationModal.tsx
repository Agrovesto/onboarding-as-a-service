import { Building2, Check } from 'lucide-react';
import { useState } from 'react';

import type { OrganizationDto } from '@/states/slices/authReducer';

type SelectOrganizationModalProps = {
  /** Whether the modal is visible. */
  isOpen: boolean;
  /** Organizations available to the authenticated user. */
  organizations: OrganizationDto[];
  /**
   * Called when the user confirms a selection.
   *
   * @param organization - Chosen organization
   */
  onSelect: (organization: OrganizationDto) => void;
  /**
   * Currently selected organization code, if any (for switch flows).
   * When omitted, nothing is pre-selected.
   */
  selectedOrganizationCode?: string | null;
  /**
   * When true, selection is required and the modal cannot be dismissed.
   * Defaults to true for post-login / session-guard flows.
   */
  required?: boolean;
  /**
   * Optional dismiss handler for non-required (header switch) usage.
   */
  onClose?: () => void;
};

/**
 * Modal for choosing which organization to operate under.
 * Used after login (and as a session guard) when the user belongs to multiple orgs.
 *
 * @param props - Modal visibility, org list, and selection handlers
 * @returns Organization selection modal, or null when closed
 */
const SelectOrganizationModal = ({
  isOpen,
  organizations,
  onSelect,
  selectedOrganizationCode = null,
  required = true,
  onClose,
}: SelectOrganizationModalProps) => {
  const [pendingCode, setPendingCode] = useState<string | null>(
    selectedOrganizationCode,
  );

  if (!isOpen) return null;

  const pendingOrganization =
    organizations.find((org) => org.organizationCode === pendingCode) ?? null;

  const handleConfirm = (): void => {
    if (!pendingOrganization) return;
    onSelect(pendingOrganization);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 px-4">
      <div
        className="relative w-full max-w-[420px] rounded-[16px] bg-white shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="select-organization-title"
      >
        {!required && onClose ? (
          <button
            type="button"
            className="absolute right-3 top-3 text-[13px] text-[#686868] hover:text-[#1e1e1e]"
            onClick={onClose}
            aria-label="Close"
          >
            Cancel
          </button>
        ) : null}

        <div className="px-6 pb-2 pt-8">
          <div className="mb-4 flex items-center justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f1f3]">
              <Building2 className="h-6 w-6 text-[#059669]" />
            </div>
          </div>
          <h2
            id="select-organization-title"
            className="text-center text-[16px] font-medium leading-[1.2] text-[#1e1e1e]"
          >
            Select organization
          </h2>
          <p className="mx-auto mt-3 max-w-[340px] text-center text-[14px] leading-relaxed text-[#686868]">
            Choose which organization you want to join as for this session.
          </p>

          <ul className="mt-6 max-h-[280px] space-y-2 overflow-y-auto">
            {organizations.map((organization) => {
              const isSelected =
                pendingCode === organization.organizationCode;
              return (
                <li key={organization.organizationCode}>
                  <button
                    type="button"
                    onClick={() => setPendingCode(organization.organizationCode)}
                    className={`flex w-full items-center justify-between rounded-[12px] border px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'border-[#059669] bg-[#ecfdf5]'
                        : 'border-[#e4e4e6] bg-white hover:bg-[#fafafa]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[#1e1e1e]">
                        {organization.organizationName}
                      </p>
                      <p className="truncate text-[12px] text-[#9ca3af]">
                        {organization.organizationCode}
                      </p>
                    </div>
                    {isSelected ? (
                      <Check className="h-4 w-4 shrink-0 text-[#059669]" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-6 border-t border-[#efeff3] px-6 py-5">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!pendingOrganization}
            className="w-full rounded-[16px] bg-[#059669] px-4 py-3.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
};

export default SelectOrganizationModal;
