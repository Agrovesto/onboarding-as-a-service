

import { Dialog, Transition } from "@headlessui/react";
import { Fragment } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  SidebarLinkTypes,
  SidebarSection,
  organizeAgentLinks,
  organizeFarmerLinks,
  organizeMembershipLinks,
  organizeOrganizationLinks,
} from "./SidebarData";

import { Close_Menu_Icon, Dashboard_Logo_Icon, Logout_Icon, Right_Sidebar_Icon } from "@/assets/images";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { logout, selectRoles, selectActiveRole } from "@/states/slices/authReducer";
import {
  selectBusinessName,
  //selectBusinessWebsite,
} from "@/states/slices/businessReducer";
import { getEffectiveRole, UserType } from "@/utils/functions/Enums";




interface SidebarProps {
  open: boolean;
  onClose: () => void;
  setOpen: (open: boolean) => void;
}

// sidebar component
export const Sidebar = (props: SidebarProps) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const roles = useSelector(selectRoles);
  const activeRole = useSelector(selectActiveRole);
  //const businessLogo = useSelector(selectBusinessLogo);

  const businessName = useSelector(selectBusinessName);
  // const businessWebsite = useSelector(selectBusinessWebsite);

  // Desktop uses a plain collapsible panel; the Headless UI Dialog (drawer)
  // must only be active below lg so its focus-trap/outside-click handling
  // does not interfere with the desktop expand/collapse toggle.
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const getSidebarSections = (): SidebarSection[] => {
    const effectiveRole = getEffectiveRole(roles, activeRole);
    switch (effectiveRole) {
      case UserType.AGENT:
      case UserType.FIELD:
      case UserType.WAREHOUSE:
      case UserType.OPERATION:
        return organizeAgentLinks();
      case UserType.FARMER:
        return organizeFarmerLinks();
      case UserType.MEMBERSHIP:
        return organizeMembershipLinks();
      case UserType.ORGANIZATION:
        return organizeOrganizationLinks();
      default:
        // Return empty sections for other roles
        return [];
    }
  };

  const sidebarSections = getSidebarSections();

  const sidebarContent = (
    <div className="h-full w-[218px]  flex flex-col">
      {/* Logo/Brand Section */}
      <div className="px-3 py-6 flex items-center justify-between mt-6">
        <div className="flex items-center gap-2">
          <img src={Dashboard_Logo_Icon} alt="Right Sidebar Icon" className="" />
          <h1 className="text-[#1e1e1e] font-medium text-[13px] leading-tight tracking-wide">
            {businessName ?? "NomaOS"}
          </h1>
        </div>

        <button className="lg:flex items-center gap-2 hidden desktop-sidebar-close-icon " onClick={props.onClose}>
          <img src={Right_Sidebar_Icon} alt="Right Sidebar Icon" className="" />
        </button>

        <button className="lg:hidden flex items-center gap-2" onClick={props.onClose}>
          <img src={Close_Menu_Icon} alt="Close Menu Icon" className="" />
        </button>


      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 pt-6">
        {sidebarSections.map((section, sectionIndex) => (
          <div key={sectionIndex} className="mb-6">
            <p className="text-[#aaaab6] text-[10px] font-medium mb-[13px] uppercase">
              {section.title}
            </p>
            <div className="flex flex-col gap-[9px]">
              {section.links.map((link) => (
                <SidebarLink
                  key={link.path}
                  link={link}
                  isActive={isLinkActive(location.pathname, link.path)}
                  onClose={props.onClose}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Logout Button */}
      <div className="px-3 pb-6">
        <button
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#f1f1f3] transition-colors"
          onClick={() => {
            dispatch(logout());
            navigate("/login");
          }}
        >
          <img src={Logout_Icon} alt="Logout Icon" className="w-4 h-4 text-[#686868]" />
          <span className="text-[#686868] text-[14px] font-medium">Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile/Tablet Drawer — only mount below lg so Dialog onClose cannot
          fire during desktop hydration and collapse the sidebar on refresh. */}
      {!isDesktop ? (
        <Transition show={props.open} as={Fragment}>
          <Dialog as="div" className="relative z-40" onClose={props.onClose}>
            <Transition.Child
              as={Fragment}
              enter="transition-opacity ease-linear duration-300"
              enterFrom="opacity-0"
              enterTo="opacity-100"
              leave="transition-opacity ease-linear duration-300"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <div className="fixed inset-0 bg-black bg-opacity-30" />
            </Transition.Child>

            <div className="fixed inset-0 flex z-50">
              <Transition.Child
                as={Fragment}
                enter="transition ease-in-out duration-300 transform"
                enterFrom="-translate-x-full"
                enterTo="translate-x-0"
                leave="transition ease-in-out duration-300 transform"
                leaveFrom="translate-x-0"
                leaveTo="-translate-x-full"
              >
                <Dialog.Panel className="relative w-64 bg-[#F1F1F3] h-full shadow-xl">
                  {sidebarContent}
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </Dialog>
        </Transition>
      ) : null}

      {/* Desktop Sidebar */}
      <div className={`hidden ${props.open ? 'lg:block' : 'lg:hidden'}`}>{sidebarContent}</div>
    </>
  );
};

interface SidebarLinkProps {
  link: SidebarLinkTypes;
  isActive: boolean;
  onClose?: () => void;
}

const SidebarLink = ({ link, isActive, onClose }: SidebarLinkProps) => {
  const isMobile = useMediaQuery("(max-width: 640px)");
  const isTablet = useMediaQuery("(max-width: 840px)");

  return (
    <Link
      to={link.path}
      onClick={isMobile || isTablet ? onClose : undefined}
      className="block"
    >
      <button
        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${isActive
          ? "bg-white text-[#059669] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.13)]"
          : "text-[#686868] hover:bg-[#f1f1f3]"
          }`}
      >
        <div className={isActive ? "text-[#059669]" : "text-[#686868]"}>
          {isActive ? link.icon : link.iconInActive}
        </div>
        <span className={`text-[14px] font-medium ${isActive ? "text-[#059669]" : "text-[#686868]"}`}>
          {link.label.length > 15 ? `${link.label.slice(0, 15)}...` : link.label}
        </span>
      </button>
    </Link>
  );
};

const isLinkActive = (pathname: string, linkPath: string): boolean => {
  if (pathname === linkPath) return true;
  if (linkPath === '/organization') return pathname === '/organization';
  if (linkPath === '/membership') return pathname === '/membership';
  if (linkPath === '/agent') return pathname === '/agent';
  if (linkPath === '/farmer') return pathname === '/farmer';

  return pathname.startsWith(`${linkPath}/`);
};
