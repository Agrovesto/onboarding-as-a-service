import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Switch from '@/components/common/Switch';

interface NotificationsTabProps {
  role?: string;
}

interface NotificationCardProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

const NotificationCard: React.FC<NotificationCardProps> = ({
  label,
  checked,
  onChange,
  disabled = false,
}) => (
  <div className="flex items-center justify-between rounded-[12px] border border-[#e8e8ec] bg-white p-4">
    <span className="text-[13px] font-medium text-[#1e1e1e]">{label}</span>
    <Switch checked={checked} onChange={onChange} disabled={disabled} aria-label={label} />
  </div>
);

export const NotificationsTab: React.FC<NotificationsTabProps> = ({ role }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Common preferences (Organization & Membership)
  const [pushNotifications, setPushNotifications] = useState(false);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(false);

  // Agent preferences
  const [newFarmerAssigned, setNewFarmerAssigned] = useState(false);
  const [newFarmCreated, setNewFarmCreated] = useState(false);
  const [walletRepaymentDue, setWalletRepaymentDue] = useState(false);
  const [bulkUploadCompleted, setBulkUploadCompleted] = useState(false);

  // Farmer preferences
  const [mappingStatusUpdates, setMappingStatusUpdates] = useState(false);
  const [membershipAnnouncements, setMembershipAnnouncements] = useState(false);
  const [agentVisitReminders, setAgentVisitReminders] = useState(false);
  const [documentApprovalOrRejection, setDocumentApprovalOrRejection] = useState(false);
  const [generalPlatformUpdates, setGeneralPlatformUpdates] = useState(false);
  const [farmerSms, setFarmerSms] = useState(false);
  const [farmerEmail, setFarmerEmail] = useState(false);
  const [farmerInApp, setFarmerInApp] = useState(false);

  // TODO: Fetch user notification preferences from backend on mount or role change
  useEffect(() => {
    const fetchNotificationSettings = async () => {
      setIsLoading(true);
      try {
        // TODO: Replace with actual API call (e.g., await userApis.getNotificationPreferences({ role }))
        // TODO: Hydrate response data into state based on active role
      } catch (error) {
        // TODO: Handle error using getApiErrorMessage utility
        toast.error('Failed to load notification settings.');
      } finally {
        setIsLoading(false);
      }
    };

    void fetchNotificationSettings();
  }, [role]);

  // TODO: Implement save handler (either via debounced auto-save or manual save button)
  const handleToggleChange = async (
    settingKey: string,
    newValue: boolean,
    setter: React.Dispatch<React.SetStateAction<boolean>>,
  ) => {
    // Optimistic UI update
    setter(newValue);

    setIsSaving(true);
    try {
      // TODO: Replace with actual API call (e.g., await userApis.updateNotificationPreferences({ [settingKey]: newValue }))
      // TODO: Dispatch updated settings to global Redux state if applicable
    } catch (error) {
      // Revert state on failure
      setter(!newValue);
      // TODO: Handle API error message formatting
      toast.error(`Failed to update ${settingKey}.`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-[#fefefe] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
      <div className="flex items-center justify-between border-b border-[#e8e8ec] bg-[#f8f8f8] px-6 py-3.5">
        <p className="text-[13px] font-medium leading-[1.2] text-[#989898]">Notifications</p>
        {/* TODO: Remove status text once auto-save / API integration is active */}
        {isSaving && <span className="text-[12px] text-[#059669]">Saving changes...</span>}
      </div>

      <div className="flex flex-col gap-6 p-6">
        {/* Organization & Membership Layout */}
        {(role === 'organization' || role === 'membership') && (
          <div className="flex flex-col gap-4">
            <p className="text-[13px] leading-[1.2] text-[#686868]">
              Choose how you want to receive updates.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NotificationCard
                label="Push Notifications"
                checked={pushNotifications}
                disabled={isLoading || isSaving}
                onChange={(val) =>
                  void handleToggleChange('pushNotifications', val, setPushNotifications)
                }
              />
              <NotificationCard
                label="SMS Alerts"
                checked={smsAlerts}
                disabled={isLoading || isSaving}
                onChange={(val) => void handleToggleChange('smsAlerts', val, setSmsAlerts)}
              />
              <NotificationCard
                label="Email Notifications"
                checked={emailNotifications}
                disabled={isLoading || isSaving}
                onChange={(val) =>
                  void handleToggleChange('emailNotifications', val, setEmailNotifications)
                }
              />
            </div>
          </div>
        )}

        {/* Agent Layout */}
        {role === 'agent' && (
          <div className="flex flex-col gap-4">
            <p className="text-[13px] leading-[1.2] text-[#686868]">
              Choose which notifications you want to receive.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NotificationCard
                label="New farmer assigned"
                checked={newFarmerAssigned}
                disabled={isLoading || isSaving}
                onChange={(val) =>
                  void handleToggleChange('newFarmerAssigned', val, setNewFarmerAssigned)
                }
              />
              <NotificationCard
                label="New farm created"
                checked={newFarmCreated}
                disabled={isLoading || isSaving}
                onChange={(val) =>
                  void handleToggleChange('newFarmCreated', val, setNewFarmCreated)
                }
              />
              <NotificationCard
                label="Wallet repayment due"
                checked={walletRepaymentDue}
                disabled={isLoading || isSaving}
                onChange={(val) =>
                  void handleToggleChange('walletRepaymentDue', val, setWalletRepaymentDue)
                }
              />
              <NotificationCard
                label="Bulk upload completed"
                checked={bulkUploadCompleted}
                disabled={isLoading || isSaving}
                onChange={(val) =>
                  void handleToggleChange('bulkUploadCompleted', val, setBulkUploadCompleted)
                }
              />
            </div>
          </div>
        )}

        {/* Farmer Layout */}
        {role === 'farmer' && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <p className="text-[13px] leading-[1.2] text-[#686868]">
                Choose how and when you receive updates.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NotificationCard
                  label="Mapping status updates"
                  checked={mappingStatusUpdates}
                  disabled={isLoading || isSaving}
                  onChange={(val) =>
                    void handleToggleChange('mappingStatusUpdates', val, setMappingStatusUpdates)
                  }
                />
                <NotificationCard
                  label="Membership announcements"
                  checked={membershipAnnouncements}
                  disabled={isLoading || isSaving}
                  onChange={(val) =>
                    void handleToggleChange(
                      'membershipAnnouncements',
                      val,
                      setMembershipAnnouncements,
                    )
                  }
                />
                <NotificationCard
                  label="Agent visit reminders"
                  checked={agentVisitReminders}
                  disabled={isLoading || isSaving}
                  onChange={(val) =>
                    void handleToggleChange('agentVisitReminders', val, setAgentVisitReminders)
                  }
                />
                <NotificationCard
                  label="Document approval or rejection"
                  checked={documentApprovalOrRejection}
                  disabled={isLoading || isSaving}
                  onChange={(val) =>
                    void handleToggleChange(
                      'documentApprovalOrRejection',
                      val,
                      setDocumentApprovalOrRejection,
                    )
                  }
                />
              </div>
              <div className="w-full">
                <NotificationCard
                  label="General platform updates"
                  checked={generalPlatformUpdates}
                  disabled={isLoading || isSaving}
                  onChange={(val) =>
                    void handleToggleChange(
                      'generalPlatformUpdates',
                      val,
                      setGeneralPlatformUpdates,
                    )
                  }
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <p className="text-[13px] font-medium leading-[1.2] text-[#1e1e1e]">Channels</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <NotificationCard
                  label="SMS"
                  checked={farmerSms}
                  disabled={isLoading || isSaving}
                  onChange={(val) => void handleToggleChange('farmerSms', val, setFarmerSms)}
                />
                <NotificationCard
                  label="Email"
                  checked={farmerEmail}
                  disabled={isLoading || isSaving}
                  onChange={(val) => void handleToggleChange('farmerEmail', val, setFarmerEmail)}
                />
                <NotificationCard
                  label="In app notifications"
                  checked={farmerInApp}
                  disabled={isLoading || isSaving}
                  onChange={(val) => void handleToggleChange('farmerInApp', val, setFarmerInApp)}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsTab;