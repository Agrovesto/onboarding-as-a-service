import { Search, Bell, Building2, ChevronDown, ChevronRight, Users } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';

import { Menu_Icon, Right_Sidebar_Icon } from '@/assets/images';
import {
  selectUser,
  selectRoles,
  selectActiveRole,
  selectOrganizations,
  selectActiveOrganization,
  setActiveRole,
  setActiveOrganization,
  type OrganizationDto,
} from '@/states/slices/authReducer';
import { getSidebarTitle } from '@/utils/functions';
import {
  getEffectiveRole,
  getSwitchableRoles,
  roleDisplayLabel,
  userTypeRoutes,
  UserType,
} from '@/utils/functions/Enums';

interface HeaderProps {
  onMenu: () => void;
  isSidebarOpen?: boolean;
}

const Header = (props: HeaderProps) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const roles = useSelector(selectRoles);
  const activeRole = useSelector(selectActiveRole);
  const organizations = useSelector(selectOrganizations);
  const activeOrganization = useSelector(selectActiveOrganization);
  const effectiveRole = getEffectiveRole(roles, activeRole);
  const switchableRoles = getSwitchableRoles(roles, activeRole);
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showOrganizationMenu, setShowOrganizationMenu] = useState(false);

  const userName = user?.name ?? 'User';
  const userRole = roleDisplayLabel[effectiveRole] ?? effectiveRole ?? 'Admin';
  const notificationRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const organizationMenuRef = useRef<HTMLDivElement>(null);
  const canSwitchOrganization = organizations.length > 1;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
        setShowRoleMenu(false);
      }
      if (
        organizationMenuRef.current &&
        !organizationMenuRef.current.contains(event.target as Node)
      ) {
        setShowOrganizationMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleRoleSwitch = (role: UserType): void => {
    dispatch(setActiveRole(role));
    void navigate(userTypeRoutes[role]);
    setShowRoleMenu(false);
  };

  /**
   * Updates the active organization used for API scoping.
   * Dashboard content remounts via organizationCode key so pages refetch.
   *
   * @param organization - Organization to switch into
   */
  const handleOrganizationSwitch = (organization: OrganizationDto): void => {
    if (organization.organizationCode === activeOrganization?.organizationCode) {
      setShowOrganizationMenu(false);
      return;
    }
    dispatch(setActiveOrganization(organization));
    setShowOrganizationMenu(false);
  };

  const handleGotoProfile = () => {
    void navigate(`/${effectiveRole.toLocaleLowerCase()}/profile`) ;
  };

  return (
    <div className="h-[58px] flex items-center justify-between px-4 border-b border-[#e4e4e6] sticky top-0 z-10">
      {/* Mobile Menu Button */}
      <div className="flex items-center lg:hidden">
        <button onClick={props.onMenu} type="button" className="p-2">
          <img src={Menu_Icon} alt="Menu Icon" className="" />
        </button>
      </div>
      <div className="items-center gap-3 lg:flex hidden">
        {!props.isSidebarOpen ? (
          <button
            type="button"
            onClick={props.onMenu}
            className="flex items-center justify-center rounded-[10px] p-2 hover:bg-[#f1f1f3] transition-colors"
            aria-label="Open sidebar"
          >
            <img src={Right_Sidebar_Icon} alt="Open sidebar" />
          </button>
        ) : null}
        <h1 className="leading-[28px] text-[#1E1E1E] font-bold text-[16px]">
          {getSidebarTitle(effectiveRole, location.pathname)}
        </h1>
      </div>

      {/* Desktop Header Content */}
      <div className=" lg:flex lg:flex-1 lg:items-center lg:justify-end lg:gap-2">
        {/* Search Bar */}
        <div className="relative w-full max-w-[252px] hidden xl:block">
          <button type="button" className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[10px] py-[9px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
            <div className="flex flex-1 items-center gap-2">
              <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
              <input
                type="text"
                placeholder="Search"
                className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none"
              />
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Switch Organization */}
          {canSwitchOrganization ? (
            <div className="relative" ref={organizationMenuRef}>
              <button
                type="button"
                onClick={() => setShowOrganizationMenu(!showOrganizationMenu)}
                className="bg-white rounded-[10px] px-2 py-[10px] flex items-center gap-[6px] hover:bg-[#f1f1f3] transition-colors"
              >
                <Building2 className="w-4 h-4 text-[#686868]" />
                <span className="text-[13px] text-[#686868] font-medium hidden lg:inline max-w-[140px] truncate">
                  {activeOrganization?.organizationName ?? 'Switch Organization'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </button>
              {showOrganizationMenu ? (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg z-50 overflow-hidden">
                  <div className="border-b border-[#e4e4e6] bg-[#fafafa] px-4 py-2">
                    <p className="text-[12px] text-[#9ca3af] font-medium">Organizations</p>
                  </div>
                  <div className="p-1">
                    {organizations.map((organization) => {
                      const isActive =
                        activeOrganization?.organizationCode ===
                        organization.organizationCode;
                      return (
                        <button
                          key={organization.organizationCode}
                          type="button"
                          onClick={() => handleOrganizationSwitch(organization)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#f1f1f3] text-[13px] ${
                            isActive ? 'text-[#059669] font-medium' : 'text-[#686868]'
                          }`}
                        >
                          <span className="truncate text-left">
                            {organization.organizationName}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#b9b9b9] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Switch Role */}
          {switchableRoles.length > 0 ? (
            <div className="relative" ref={roleMenuRef}>
              <button
                type="button"
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="bg-white rounded-[10px] px-2 py-[10px] flex items-center gap-[6px] hover:bg-[#f1f1f3] transition-colors"
              >
                <Users className="w-4 h-4 text-[#686868]" />
                <span className="text-[13px] text-[#686868] font-medium hidden lg:inline">
                  Switch Role
                </span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </button>
              {showRoleMenu ? (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg z-50 overflow-hidden">
                  <div className="border-b border-[#e4e4e6] bg-[#fafafa] px-4 py-2">
                    <p className="text-[12px] text-[#9ca3af] font-medium">User Roles</p>
                  </div>
                  <div className="p-1">
                    {switchableRoles.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleRoleSwitch(role)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#f1f1f3] text-[13px] text-[#686868]"
                      >
                        <span>{roleDisplayLabel[role]}</span>
                        <ChevronRight className="w-4 h-4 text-[#b9b9b9]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Notification Button */}
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="bg-white rounded-[10px] px-2 py-[10px] flex items-center gap-[6px] hover:bg-[#f1f1f3] transition-colors"
            >
              <Bell className="w-4 h-4 text-[#686868]" />
              <span className="text-[13px] text-[#686868] font-medium hidden lg:inline">
                Notification
              </span>
              <ChevronDown className="w-4 h-4 text-[#686868]" />
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg p-4 z-50">
                <p className="text-[13px] text-[#686868]">No notifications</p>
              </div>
            )}
          </div>

          {/* User Profile Dropdown */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="bg-white rounded-[10px] px-2 py-1 flex items-center lg:gap-[24px] gap-2 hover:bg-[#f1f1f3] transition-colors"
            >
              <div className="flex items-center gap-[6px]">
                <div className="w-[25px]  h-[25px] rounded-full bg-[#f1f1f3] flex items-center justify-center overflow-hidden">
                  {user?.name ? (
                    <span className="text-[10px] text-[#686868] font-medium">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  ) : (
                    <div className="w-full h-full bg-[#059669] flex items-center justify-center">
                      <span className="text-[10px] text-white font-medium">U</span>
                    </div>
                  )}
                </div>
                <div className=" flex-col items-start hidden lg:flex">
                  <span className="text-[13px] text-[#686868] font-medium">{userName}</span>
                  <span className="text-[10px] text-[#686868] font-regular overflow-hidden text-ellipsis">
                    {userRole}
                  </span>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-[#686868]" />
            </button>
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg p-2 z-50">
                <button onClick={handleGotoProfile} type="button" className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f1f1f3] text-[13px] text-[#686868]">
                  Profile
                </button>
                <button type="button" className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f1f1f3] text-[13px] text-[#686868]">
                  Settings
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Header;
