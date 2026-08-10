import { Pencil } from 'lucide-react';

import { getYearsInAgricLabel } from './addFarmerDrawerOptions';

import { Cities, States, Wards } from '@/services/admin/agents/types';

export interface AddFarmerReviewStepProps {
  email: string;
  phoneNumber: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  bvn: string;
  nin: string;
  selectedState: States | null;
  selectedLga: Cities | null;
  selectedWard: Wards | null;
  farmerCategory: string;
  highestLevelOfEducation: string;
  yearsInAgric: number;
  showExtendedReviewFields: boolean;
  membershipId?: string;
  assignedMembershipName?: string;
  cooperativeName?: string;
  onEditSection: (sectionStep: number) => void;
}

/**
 * Final review card list before submitting Add Farmer.
 */
export function AddFarmerReviewStep({
  email,
  phoneNumber,
  firstName,
  middleName,
  lastName,
  gender,
  dateOfBirth,
  bvn,
  nin,
  selectedState,
  selectedLga,
  selectedWard,
  farmerCategory,
  highestLevelOfEducation,
  yearsInAgric,
  showExtendedReviewFields,
  membershipId,
  assignedMembershipName,
  cooperativeName,
  onEditSection,
}: AddFarmerReviewStepProps) {
  const fullName =
    [firstName, middleName, lastName].filter(Boolean).join(' ') || 'N/A';

  return (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
          Review & Confirmation
        </h2>
        <p className="text-[#686868] text-[13px]">
          Please review the farmer&apos;s information carefully before saving.
        </p>
      </div>

      <div className="border border-[#efeff3] rounded-[16px] p-4 space-y-4 bg-white">
        <div className="border-b border-[#efeff3] pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[#686868] text-[13px] font-semibold">
              Contact Information
            </h3>
            <button
              type="button"
              onClick={() => onEditSection(1)}
              className="text-[#059669] hover:text-[#047857] transition-colors"
              aria-label="Edit contact information"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
          <div className="flex justify-between text-[13px] text-[#686868]">
            <span>Email address</span>
            <span>{email || 'N/A'}</span>
          </div>
        </div>

        <div className="border-b border-[#efeff3] pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[#686868] text-[13px] font-semibold">
              Personal & Identity
            </h3>
            <button
              type="button"
              onClick={() => onEditSection(1)}
              className="text-[#059669] hover:text-[#047857] transition-colors"
              aria-label="Edit personal information"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 text-[13px] text-[#686868]">
            <div className="flex justify-between">
              <span>Full name</span>
              <span>{fullName}</span>
            </div>
            <div className="flex justify-between">
              <span>Phone number</span>
              <span>{phoneNumber || 'N/A'}</span>
            </div>
            {showExtendedReviewFields ? (
              <>
                <div className="flex justify-between">
                  <span>Gender</span>
                  <span>{gender || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date of birth</span>
                  <span>{dateOfBirth || 'N/A'}</span>
                </div>
              </>
            ) : null}
            <div className="flex justify-between">
              <span>BVN</span>
              <span>{bvn || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span>NIN</span>
              <span>{nin || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="border-b border-[#efeff3] pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[#686868] text-[13px] font-semibold">Location</h3>
            <button
              type="button"
              onClick={() => onEditSection(2)}
              className="text-[#059669] hover:text-[#047857] transition-colors"
              aria-label="Edit location"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 text-[13px] text-[#686868]">
            <div className="flex justify-between">
              <span>State</span>
              <span>{selectedState?.state ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span>LGA</span>
              <span>{selectedLga?.name ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span>Location</span>
              <span>{selectedWard?.name ?? 'N/A'}</span>
            </div>
          </div>
        </div>

        <div
          className={
            membershipId || assignedMembershipName || cooperativeName
              ? 'border-b border-[#efeff3] pb-4'
              : ''
          }
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[#686868] text-[13px] font-semibold">
              Farming Profile
            </h3>
            <button
              type="button"
              onClick={() => onEditSection(2)}
              className="text-[#059669] hover:text-[#047857] transition-colors"
              aria-label="Edit farming profile"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 text-[13px] text-[#686868]">
            <div className="flex justify-between">
              <span>Farmer category</span>
              <span>{farmerCategory || 'N/A'}</span>
            </div>
            {showExtendedReviewFields ? (
              <>
                <div className="flex justify-between">
                  <span>Education level</span>
                  <span>{highestLevelOfEducation || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Years in agribusiness</span>
                  <span>{getYearsInAgricLabel(yearsInAgric)}</span>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {assignedMembershipName ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[#686868] text-[13px] font-semibold">
                Membership
              </h3>
            </div>
            <div className="flex justify-between text-[13px] text-[#686868]">
              <span>Assigned Membership</span>
              <span>{assignedMembershipName}</span>
            </div>
          </div>
        ) : null}

        {membershipId && !assignedMembershipName ? (
          <div>
            <h3 className="text-[#686868] text-[13px] font-semibold mb-2">
              Membership
            </h3>
            <p className="text-[#686868] text-[13px]">
              This farmer will be linked to your membership.
            </p>
          </div>
        ) : null}

        {!membershipId && !assignedMembershipName && cooperativeName ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[#686868] text-[13px] font-semibold">
                Cooperative
              </h3>
              <button
                type="button"
                onClick={() => onEditSection(3)}
                className="text-[#059669] hover:text-[#047857] transition-colors"
                aria-label="Edit cooperative"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-between text-[13px] text-[#686868]">
              <span>Cooperative</span>
              <span>{cooperativeName}</span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
