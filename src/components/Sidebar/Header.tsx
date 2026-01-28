import { MenuIcon, Search, Bell, ChevronDown } from "lucide-react";
import { useSelector } from "react-redux";
import { selectUser } from "@/states/slices/authReducer";
import { selectRoles } from "@/states/slices/authReducer";
import { getSuperRole, UserType } from "@/utils/functions/Enums";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { organizeAgentLinks, organizeFarmerLinks } from "./SidebarData";

interface HeaderProps {
  onMenu: () => void;
}

const Header = (props: HeaderProps) => {
  const user = useSelector(selectUser);
  const roles = useSelector(selectRoles);
  const superRole = getSuperRole(roles);
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const userName = user?.name || "User";
  const userRole = superRole || "Admin";
  const notificationRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const getSidebarTitle = () => {
    // Get sidebar sections based on user role
    let sections;
    switch (superRole) {
      case UserType.AGENT:
      case UserType.FIELD:
      case UserType.WAREHOUSE:
      case UserType.OPERATION:
        sections = organizeAgentLinks();
        break;
      case UserType.FARMER:
        sections = organizeFarmerLinks();
        break;
      default:
        return "Dashboard";
    }

    // Flatten all links from all sections
    const allLinks = sections.flatMap((section) => section.links);

    // Find the link that matches the current pathname
    const currentLink = allLinks.find((link) => link.path === location.pathname);

    // Return the label of the current link, or "Dashboard" as fallback
    return currentLink?.label || "Dashboard";
  };

  return (
    <div className="h-[58px] flex items-center justify-between px-4 border-b border-[#e4e4e6] sticky top-0 z-10">
      {/* Mobile Menu Button */}
      <div className="flex items-center lg:hidden">
        <button onClick={props.onMenu} className="p-2">
          <MenuIcon className="w-5 h-5 text-[#686868]" />
        </button>
      </div>
      <div className="flex items-center lg:flex">
        <h1 className="leading-[28px] text-[#1E1E1E] font-bold text-[16px]">{getSidebarTitle()}</h1>

      </div>

      {/* Desktop Header Content */}
      <div className="hidden lg:flex lg:flex-1 lg:items-center lg:justify-end lg:gap-2">
        {/* Search Bar */}
        <div className="relative w-full max-w-[252px] hidden xl:block">
          <button className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[10px] py-[9px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
            <div className="flex flex-1 items-center gap-2">
              <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
              <input type="text" placeholder="Search" className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none" />
            </div>
          </button>
        </div>

        {/* Notification Button */}
        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="bg-white rounded-[10px] px-2 py-[10px] flex items-center gap-[6px] hover:bg-[#f1f1f3] transition-colors"
          >
            <Bell className="w-4 h-4 text-[#686868]" />
            <span className="text-[13px] text-[#686868] font-medium hidden lg:inline">Notification</span>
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
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="bg-white rounded-[10px] px-2 py-1 flex items-center gap-[24px] hover:bg-[#f1f1f3] transition-colors"
          >
            <div className="flex items-center gap-[6px]">
              <div className="w-[25px] h-[25px] rounded-full bg-[#f1f1f3] flex items-center justify-center overflow-hidden">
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
              <div className="flex flex-col items-start  lg:flex">
                <span className="text-[13px] text-[#686868] font-medium">
                  {userName}
                </span>
                <span className="text-[10px] text-[#686868] font-regular overflow-hidden text-ellipsis">
                  {userRole}
                </span>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-[#686868]" />
          </button>
          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg p-2 z-50">
              <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f1f1f3] text-[13px] text-[#686868]">
                Profile
              </button>
              <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f1f1f3] text-[13px] text-[#686868]">
                Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Header;
