/* eslint-disable react/react-in-jsx-scope */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Link, useNavigate } from "react-router-dom";
import {
  SidebarLinkTypes,
  businessSidebarLinks,
  agentSidebarLinks,
  farmerSidebarLinks,
  cooperativeSidebarLinks,
  operationSidebarLinks,
  financeSidebarLinks,
  organizationSidebarLinks
} from "./SidebarData";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { logout, selectRoles } from "@/states/slices/authReducer";
import { useDispatch, useSelector } from "react-redux";
import { getSuperRole, UserType } from "@/utils/functions/Enums";
import { LogOut, X } from "lucide-react";
import { Dialog, Transition } from "@headlessui/react";

import {
  selectBusinessLogo,
  selectBusinessName,
  //selectBusinessWebsite,
} from "@/states/slices/businessReducer";
import { Fragment } from "react";
interface SidebarProps {
  open: boolean;
  onClose: () => void;
  setOpen: (open: boolean) => void;
}

// sidebar component
export const Sidebar = (props: SidebarProps) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const roles = useSelector(selectRoles);
  const businessLogo = useSelector(selectBusinessLogo);
  
  const businessName = useSelector(selectBusinessName);
 // const businessWebsite = useSelector(selectBusinessWebsite);

  const getSidebarLinks = () => {
    const superRole = getSuperRole(roles);
    switch (superRole) {
      case UserType.BUSINESS:
      case UserType.ADMIN:
        return businessSidebarLinks;
      case UserType.ORGANIZATION:
        return organizationSidebarLinks;
      case UserType.AGENT:
      case UserType.FIELD:
      case UserType.WAREHOUSE:
      case UserType.OPERATION:
        return agentSidebarLinks;
      case UserType.COOPERATIVE:
        return cooperativeSidebarLinks;
      case UserType.FARMER:
        return farmerSidebarLinks;
      
      case UserType.SUPERVISOR:
      case UserType.SALES:
        return operationSidebarLinks;
        
      case UserType.FINANCE:
        return financeSidebarLinks;
      default:
        return [];
    }
  };

  const sidebarContent = (
    <div className="h-full w-60 lg:w-[20vw] bg-[#08AC5C] flex flex-col justify-between">
   <div className="py-6 px-6 flex items-center gap-3">
  <div className="w-[50px] h-[50px] rounded-full bg-white flex items-center justify-center overflow-hidden shadow-md">
    <img
      alt="LOGO"
      className="object-contain w-full h-full"
      src={businessLogo}
      onError={(e) => (e.currentTarget.style.display = "none")}
    />
  </div>
  <h1 className="text-white font-extrabold text-lg leading-tight tracking-wide">
    {businessName}
  </h1>
</div>


      <div className="flex-1 overflow-y-auto pb-10 pr-5 pt-6">
        <ul>
        <Tabs
  active={(item: SidebarLinkTypes) => window.location.pathname === item.path}
  className="hover:font-medium"
            tabs={getSidebarLinks()}
            onClose={props.onClose}
          />
        </ul>
      </div>

      <div className="flex flex-col pl-6 pb-6">
        <button
          className="text-[16px] text-black bg-[#ABCE52] flex items-center gap-2 w-fit px-3 py-2 rounded-lg"
          onClick={() => {
            dispatch(logout());
            // if (businessWebsite) {
            //   window.open(businessWebsite, "_blank");
            // }
            navigate("/login");
          }}
        >
          <h1 className="text-black">Logout</h1>
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile/Tablet Drawer */}
      <Transition show={props.open} as={Fragment}>
        <Dialog as="div" className="lg:hidden relative z-40" onClose={props.onClose}>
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
              <Dialog.Panel className="relative w-64 bg-[#08AC5C] h-full shadow-xl">
                {/* Close button */}
                <div className="absolute top-4 right-4">
                  <button onClick={props.onClose}>
                    <X className="h-6 w-6 text-white" />
                  </button>
                </div>
                {sidebarContent}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block">{sidebarContent}</div>
    </>
  );
};

interface TabsProps {
  tabs: SidebarLinkTypes[] | undefined;
  active: any;
  className?: string;
  containerClassName?: string;
  onClose?: () => void;
}

const Tabs = ({
  tabs,
  active,
  className,
  containerClassName,
  onClose,
}: TabsProps) => {
  const isMobile = useMediaQuery("(max-width: 640px)");
  const isTablet = useMediaQuery("(max-width: 840px)");
  return (
    <>
      {tabs?.map((tab) => (
        <button
          className={`${containerClassName} mb-2 flex flex-col items-start`}
          key={tab.label}
          onClick={isMobile || isTablet ? onClose : () => {}}
          type="button"
        >
          <Link className="" to={tab.path}>
            <button
              className={` flex  w-full items-center gap-2 py-2 px-3 ${className} ${
                active(tab)
                  ? "border border-[#ABCE52] text-[#ffffff] rounded-lg bg-[#ABCE52] w-[240px] font-bold"
                  : "font-medium text-[#ffffff]"
              }text-[#000] ml-[10px]`}
            >
              {active(tab) ? tab.icon : tab.iconInActive}
              <h1 className="text-left text-[16px] leading-[21.12px]">
                {tab.label}
              </h1>
            </button>
          </Link>
        </button>
      ))}
    </>
  );
};
