import { FARMER_GENDER_OPTIONS } from './addFarmerDrawerOptions';

import {
  PHONE_NUMBER_DIGIT_LENGTH,
  sanitizePhoneNumber,
} from '@/helperFunction/utils';
import {
  NIN_BVN_DIGIT_LENGTH,
  sanitizeNinBvnDigits,
} from '@/utils/ninBvn';

const fieldClassName =
  'w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669] bg-white';

export interface AddFarmerIdentityStepProps {
  nin: string;
  bvn: string;
  firstName: string;
  lastName: string;
  middleName: string;
  gender: string;
  dateOfBirth: string;
  email: string;
  phoneNumber: string;
  showExtendedIdentityFields: boolean;
  onNinChange: (value: string) => void;
  onBvnChange: (value: string) => void;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onMiddleNameChange: (value: string) => void;
  onGenderChange: (value: string) => void;
  onDateOfBirthChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneNumberChange: (value: string) => void;
}

/**
 * Step 1 — farmer identity, optional NIN/BVN, and contact fields.
 */
export function AddFarmerIdentityStep({
  nin,
  bvn,
  firstName,
  lastName,
  middleName,
  gender,
  dateOfBirth,
  email,
  phoneNumber,
  showExtendedIdentityFields,
  onNinChange,
  onBvnChange,
  onFirstNameChange,
  onLastNameChange,
  onMiddleNameChange,
  onGenderChange,
  onDateOfBirthChange,
  onEmailChange,
  onPhoneNumberChange,
}: AddFarmerIdentityStepProps) {
  return (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
          Farmer identity details
        </h2>
        <p className="text-[#686868] text-[13px]">
          Provide the farmer&apos;s personal and identification information. This is
          required for verification and eligibility.
        </p>
      </div>

      <div className="space-y-4">
        <div className="border-b border-[#e4e4e6] pb-4">
          <h3 className="text-[#1e1e1e] text-[14px] font-medium mb-3">
            Identity Verification
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">NIN (optional)</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={NIN_BVN_DIGIT_LENGTH}
                value={nin}
                onChange={(e) => onNinChange(sanitizeNinBvnDigits(e.target.value))}
                className={fieldClassName}
                placeholder="Enter NIN number"
              />
            </div>
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">BVN (optional)</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={NIN_BVN_DIGIT_LENGTH}
                value={bvn}
                onChange={(e) => onBvnChange(sanitizeNinBvnDigits(e.target.value))}
                className={fieldClassName}
                placeholder="Enter BVN number"
              />
            </div>
          </div>
        </div>

        <div className="border-b border-[#e4e4e6] pb-4 space-y-4">
          <h3 className="text-[#1e1e1e] text-[14px] font-medium">Personal Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">First name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => onFirstNameChange(e.target.value)}
                className={fieldClassName}
                placeholder="Enter first name"
                required
              />
            </div>
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">Last name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => onLastNameChange(e.target.value)}
                className={fieldClassName}
                placeholder="Enter last name"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Middle name</label>
            <input
              type="text"
              value={middleName}
              onChange={(e) => onMiddleNameChange(e.target.value)}
              className={fieldClassName}
              placeholder="Enter middle name"
            />
          </div>
          {showExtendedIdentityFields ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[13px] text-[#686868] mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => onGenderChange(e.target.value)}
                  className={fieldClassName}
                >
                  <option value="">Select</option>
                  {FARMER_GENDER_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] text-[#686868] mb-1">
                  Date of birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => onDateOfBirthChange(e.target.value)}
                  className={fieldClassName}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <h3 className="text-[#1e1e1e] text-[14px] font-medium">Contact Information</h3>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className={fieldClassName}
              placeholder="Enter email address"
            />
          </div>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Phone number</label>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={PHONE_NUMBER_DIGIT_LENGTH}
              value={phoneNumber}
              onChange={(e) => onPhoneNumberChange(sanitizePhoneNumber(e.target.value))}
              className={fieldClassName}
              placeholder="Enter 11-digit phone number"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
