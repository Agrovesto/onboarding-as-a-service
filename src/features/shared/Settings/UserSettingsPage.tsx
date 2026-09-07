import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';

import FarmInfoTab from './FarmInfoTab';
import MembershipInfoTab from './MembershipInfoTab';
import NotificationsTab from './NotificationsTab';
import PaymentTab from './PaymentTab';
import ProfileTab from './ProfileTab';

import { Eye_Off_Icon, Eye_Open_Icon, Password_Icon } from '@/assets/images';
import CredentialUpdatedModal, {
  type CredentialUpdatedVariant,
} from '@/features/shared/Settings/CredentialUpdatedModal';
import { useAppDispatch } from '@/hooks';
import { authApis } from '@/services/auth/authApis';
import { patchUser, selectActiveRole } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type SettingsTabId =
  | 'profile'
  | 'personal_info'
  | 'membership_info'
  | 'farm_info'
  | 'notifications'
  | 'security'
  | 'payment';

type SecurityMode = 'pin' | 'password';

interface TabOption {
  id: SettingsTabId;
  label: string;
}

const PLACEHOLDER_COPY: Record<Exclude<SettingsTabId, 'security' | 'profile' | 'personal_info' | 'notifications'>, string> = {
  membership_info: 'Membership information settings are coming soon.',
  farm_info: 'Farm information preferences are coming soon.',
  payment: 'Payment settings are coming soon.',
};

type SecretFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: 'text' | 'numeric';
  autoComplete?: string;
};

/**
 * Password/PIN field with lock icon and show/hide toggle (Login-style).
 */
const SecretField = ({
  id,
  label,
  placeholder,
  value,
  onChange,
  inputMode = 'text',
  autoComplete,
}: SecretFieldProps) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex w-full flex-col gap-2">
      <label htmlFor={id} className="text-[13px] leading-[1.2] text-[#686868]">
        {label}
      </label>
      <div className="relative">
        <img
          src={Password_Icon}
          alt=""
          className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2"
        />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-[12px] border border-[#e4e4e6] bg-white p-4 pl-10 pr-10 text-[13px] text-[#1e1e1e] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] placeholder:text-[#b9b9b9] focus:border-[#059669] focus:outline-none"
        />
        <button
          type="button"
          className="absolute right-4 top-1/2 -translate-y-1/2"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide value' : 'Show value'}
        >
          <img
            src={visible ? Eye_Off_Icon : Eye_Open_Icon}
            alt=""
            className="size-3.5"
          />
        </button>
      </div>
    </div>
  );
};

/**
 * Shared Settings page for farmer / agent / membership.
 * Security tab supports changing PIN (phone) or password (email) via separate APIs.
 */
const UserSettingsPage = () => {
  const dispatch = useAppDispatch();
  const businessCode = useSelector(selectBusinessCode);
  const activeRole = useSelector(selectActiveRole);
  const [searchParams, setSearchParams] = useSearchParams();

  const settingsTabs = useMemo<ReadonlyArray<TabOption>>(() => {
    switch (activeRole) {
      case 'Organization':
        return [
          { id: 'notifications', label: 'Notification Preferences' },
          { id: 'security', label: 'Security' },
        ];
      case 'Membership':
        return [
          { id: 'personal_info', label: 'Personal Information' },
          { id: 'membership_info', label: 'Membership Information' },
          { id: 'notifications', label: 'Notification Preferences' },
          { id: 'security', label: 'Security' },
        ];
      case 'Farmer':
        return [
          { id: 'profile', label: 'Profile' },
          { id: 'farm_info', label: 'Farm Information Preferences' },
          { id: 'notifications', label: 'Notifications' },
          { id: 'security', label: 'Security' },
          { id: 'payment', label: 'Payment Settings' },
        ];
      case 'Agent':
      default:
        return [
          { id: 'profile', label: 'Profile' },
          { id: 'security', label: 'Security' },
          { id: 'notifications', label: 'Notifications' },
        ];
    }
  }, [activeRole]);

  const tabFromQuery = searchParams.get('tab') as SettingsTabId | null;
  const activeTab: SettingsTabId = useMemo(() => {
    const isValidTab = settingsTabs.some((tab) => tab.id === tabFromQuery);
    if (isValidTab && tabFromQuery) {
      return tabFromQuery;
    }
    return settingsTabs[0]?.id ?? 'security';
  }, [tabFromQuery, settingsTabs]);

  const [securityMode, setSecurityMode] = useState<SecurityMode>('pin');
  const [currentValue, setCurrentValue] = useState('');
  const [newValue, setNewValue] = useState('');
  const [confirmValue, setConfirmValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successVariant, setSuccessVariant] = useState<CredentialUpdatedVariant | null>(null);

  const resetForm = useCallback((): void => {
    setCurrentValue('');
    setNewValue('');
    setConfirmValue('');
  }, []);

  useEffect(() => {
    resetForm();
  }, [securityMode, resetForm]);

  const handleTabChange = (tab: SettingsTabId): void => {
    setSearchParams({ tab });
  };

  const handleSubmit = async (): Promise<void> => {
    if (!businessCode) {
      toast.error('Business code is missing. Please refresh and try again.');
      return;
    }

    const trimmedCurrent = currentValue.trim();
    const trimmedNew = newValue.trim();
    const trimmedConfirm = confirmValue.trim();

    if (!trimmedCurrent || !trimmedNew || !trimmedConfirm) {
      toast.error(
        securityMode === 'pin'
          ? 'Please fill in all PIN fields.'
          : 'Please fill in all password fields.',
      );
      return;
    }

    if (trimmedNew !== trimmedConfirm) {
      toast.error(
        securityMode === 'pin'
          ? 'New PIN and confirmation do not match.'
          : 'New password and confirmation do not match.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      if (securityMode === 'pin') {
        const response = await authApis.changePin(
          { businessCode },
          {
            oldPin: trimmedCurrent,
            newPin: trimmedNew,
            confirmPin: trimmedConfirm,
          },
        );
        if (response.succeeded === false) {
          toast.error(response.message || 'Failed to update PIN.');
          return;
        }
      } else {
        const response = await authApis.changePassword(
          { businessCode },
          {
            oldPassword: trimmedCurrent,
            newPassword: trimmedNew,
            confirmPassword: trimmedConfirm,
          },
        );
        if (response.succeeded === false) {
          toast.error(response.message || 'Failed to update password.');
          return;
        }
      }

      dispatch(patchUser({ requiresCredentialChange: false }));
      resetForm();
      setSuccessVariant(securityMode);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          securityMode === 'pin' ? 'Failed to update PIN.' : 'Failed to update password.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  let securitySubmitLabel = 'Update password';
  if (isSubmitting) {
    securitySubmitLabel = 'Updating...';
  } else if (securityMode === 'pin') {
    securitySubmitLabel = 'Update PIN';
  }

  return (
    <div className="w-full p-4">
      <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-white">
        <div className="flex gap-0 overflow-x-auto border-b border-[#e4e4e6] px-2">
          {settingsTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`h-14 shrink-0 px-4 text-[13px] font-medium leading-[1.2] ${
                  isActive
                    ? 'border-b border-[#059669] text-[#059669]'
                    : 'text-[#989898] hover:text-[#686868]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4">
          {(() => {
            switch (activeTab) {
              case 'profile':
                return (
                  <ProfileTab
                    role={activeRole?.toLowerCase() === 'agent' ? 'agent' : 'farmer'}
                  />
                );

              case 'personal_info':
                return <ProfileTab role="membership" />;

              case 'membership_info':
                return <MembershipInfoTab />;

              case 'farm_info':
                return <FarmInfoTab />;

              case 'payment':
                return <PaymentTab />;

              case 'notifications':
                return <NotificationsTab role={activeRole?.toLowerCase() ?? 'farmer'} />;

              case 'security':
                return (
                  <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-[#fefefe] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                    <div className="border-b border-[#e8e8ec] bg-[#f8f8f8] px-6 py-3.5">
                      <p className="text-[13px] font-medium leading-[1.2] text-[#989898]">Security</p>
                    </div>

                    <div className="flex flex-col gap-4 px-4 pt-4">
                      <p className="text-[13px] leading-[1.2] text-[#686868]">
                        Protect your account and personal information
                      </p>

                      <div className="flex gap-2 rounded-[12px] border border-[#e9e9e9] bg-[#f7f7f7] p-1">
                        <button
                          type="button"
                          onClick={() => setSecurityMode('pin')}
                          className={`flex flex-1 items-center justify-center rounded-[10px] p-2 text-[13px] ${
                            securityMode === 'pin'
                              ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
                              : 'text-[#686868]'
                          }`}
                        >
                          Phone number
                        </button>
                        <button
                          type="button"
                          onClick={() => setSecurityMode('password')}
                          className={`flex flex-1 items-center justify-center rounded-[10px] p-2 text-[13px] ${
                            securityMode === 'password'
                              ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
                              : 'text-[#686868]'
                          }`}
                        >
                          Email address
                        </button>
                      </div>

                      {securityMode === 'pin' ? (
                        <>
                          <SecretField
                            id="current-pin"
                            label="Current PIN"
                            placeholder="Enter PIN"
                            value={currentValue}
                            onChange={setCurrentValue}
                            inputMode="numeric"
                            autoComplete="current-password"
                          />
                          <SecretField
                            id="new-pin"
                            label="New PIN"
                            placeholder="Enter PIN"
                            value={newValue}
                            onChange={setNewValue}
                            inputMode="numeric"
                            autoComplete="new-password"
                          />
                          <SecretField
                            id="confirm-pin"
                            label="Confirm new PIN"
                            placeholder="Enter PIN"
                            value={confirmValue}
                            onChange={setConfirmValue}
                            inputMode="numeric"
                            autoComplete="new-password"
                          />
                        </>
                      ) : (
                        <>
                          <SecretField
                            id="current-password"
                            label="Current password"
                            placeholder="Enter password"
                            value={currentValue}
                            onChange={setCurrentValue}
                            autoComplete="current-password"
                          />
                          <SecretField
                            id="new-password"
                            label="New password"
                            placeholder="Enter password"
                            value={newValue}
                            onChange={setNewValue}
                            autoComplete="new-password"
                          />
                          <SecretField
                            id="confirm-password"
                            label="Confirm new password"
                            placeholder="Enter password"
                            value={confirmValue}
                            onChange={setConfirmValue}
                            autoComplete="new-password"
                          />
                        </>
                      )}
                    </div>

                    <div className="flex items-center px-6 pb-6 pt-2">
                      <button
                        type="button"
                        onClick={() => void handleSubmit()}
                        disabled={isSubmitting}
                        className="rounded-[16px] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {securitySubmitLabel}
                      </button>
                    </div>
                  </div>
                );
              default:
                return (
                  <div className="rounded-[16px] border border-[#e4e4e6] bg-[#fefefe] p-6 text-[13px] text-[#686868]">
                    {PLACEHOLDER_COPY[activeTab] ?? 'Settings coming soon.'}
                  </div>
                );
            }
          })()}
        </div>
      </div>

      <CredentialUpdatedModal
        isOpen={successVariant != null}
        variant={successVariant ?? 'password'}
        onClose={() => setSuccessVariant(null)}
      />
    </div>
  );
};

export default UserSettingsPage;