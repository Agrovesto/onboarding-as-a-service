import { type JSX, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';

import Header from '@/components/Sidebar/Header';
import { Sidebar } from '@/components/Sidebar/Sidebar';
import CredentialChangePromptModal from '@/features/shared/Settings/CredentialChangePromptModal';
import {
  getSettingsRolePathSegment,
  isCredentialChangePromptRole,
} from '@/features/shared/Settings/settingsRolePath';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  selectActiveOrganizationCode,
  selectActiveRole,
  selectRoles,
  selectUser,
} from '@/states/slices/authReducer';
import { getSidebarTitle } from '@/utils/functions';
import { getEffectiveRole } from '@/utils/functions/Enums';

interface LayoutProps {
  children: JSX.Element;
}

const DashboardLayout = (props: LayoutProps) => {
  const isMobileView = useMediaQuery('(max-width: 640px)');
  const isTabletView = useMediaQuery('(max-width: 840px)');
  const [isSideNavVisible, setSideNavVisible] = useState(true);
  const roles = useSelector(selectRoles);
  const activeRole = useSelector(selectActiveRole);
  const organizationCode = useSelector(selectActiveOrganizationCode);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useSelector(selectUser);

  const effectiveRole = getEffectiveRole(roles, activeRole);
  const settingsSegment = getSettingsRolePathSegment(effectiveRole);
  const shouldPromptCredentialChange =
    isCredentialChangePromptRole(effectiveRole) && Boolean(user?.requiresCredentialChange);

  const [credentialPromptDismissed, setCredentialPromptDismissed] = useState(false);

  useEffect(() => {
    // Re-show prompt on a new login session when the flag is still true.
    setCredentialPromptDismissed(false);
  }, [user?.requiresCredentialChange, user?.id]);

  const showCredentialPrompt = shouldPromptCredentialChange && !credentialPromptDismissed;

  const handleCredentialPromptConfirm = (): void => {
    setCredentialPromptDismissed(true);
    if (settingsSegment) {
      void navigate(`/${settingsSegment}/settings?tab=security`);
    }
  };

  return (
    <div className="lg:flex h-[100vh]  bg-[#F1F1F3]">
      {isMobileView || isTabletView ? (
        <div
          className={`fixed top-0 left-0 bottom-0 w-full bg-gray-800/60 z-20 ${isSideNavVisible ? '' : 'hidden'}`}
          onClick={() => setSideNavVisible(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSideNavVisible(false);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Close sidebar"
        />
      ) : null}

      <Sidebar
        {...{
          open: isSideNavVisible,
          onClose: () => setSideNavVisible(false),
          setOpen: (open: boolean) => setSideNavVisible(open),
        }}
      />

      <div className=" lg:flex-1 lg:h-[calc(100vh-40px)] h-full overflow-hidden bg-white lg:m-5 border border-[#E4E4E6] lg:rounded-[16px] pb-32 lg:pb-0">
        <Header onMenu={() => setSideNavVisible(true)} isSidebarOpen={isSideNavVisible} />
        <div className="lg:hidden">
          <div className="flex items-center lg:flex p-4 border-b border-[#E4E4E6]">
            <h1 className="leading-[28px] text-[#1E1E1E] font-bold text-[16px]">
              {getSidebarTitle(getEffectiveRole(roles, activeRole), location.pathname)}
            </h1>
          </div>
        </div>

        <div className="w-full  overflow-y-auto lg:h-[calc(100vh-100px)] h-full lg:pb-0 pb-10">
          {/* Remount page content when org changes so effects refetch scoped data. */}
          <div className="p-0" key={organizationCode || 'no-org'}>
            {props.children}
          </div>
        </div>
      </div>

      <CredentialChangePromptModal
        isOpen={showCredentialPrompt}
        onCancel={() => setCredentialPromptDismissed(true)}
        onConfirm={handleCredentialPromptConfirm}
      />
    </div>
  );
};

export default DashboardLayout;
