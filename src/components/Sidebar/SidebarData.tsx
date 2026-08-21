
import {
  FileQuestion,
  HomeIcon,
  LocateIcon,
  SettingsIcon,
  UserIcon,
  Wallet2Icon,
  WarehouseIcon,
} from 'lucide-react';

import {
  Activity_Active_Icon,
  Activity_Inactive_Icon,
  Coop_Active_Icon,
  Coop_Inactive_Icon,
  Dashboard_Active_Icon,
  Dashboard_Inactive_Icon,
  Farmer_Active_Icon,
  Farmer_Inactive_Icon,
  Profile_Active_Icon,
  Profile_Inactive_Icon,
  Report_Active_Icon,
  Report_Inactive_Icon,
  Settings_Active_Icon,
  Settings_Inactive_Icon,
  User_Group_Active_Icon,
  User_Group_Inactive_Icon,
  Warehouse_Active_Icon,
  Warehouse_Inactive_Icon,
} from '@/assets/images';
import { InputFinancingIcon } from '@/components/iconSvgs';



export const agentSidebarLinks = [
  {
    label: "Overview",
    path: "/agent",
    icon: <img src={Dashboard_Active_Icon} alt="Dashboard Home Icon" />,
    iconInActive: <img src={Dashboard_Active_Icon} alt="Dashboard Home Icon" />,
    alt: "Overview",
  },
  {
    label: "How it works",
    path: "/agent/how-it-works",
    icon: <FileQuestion />,
    iconInActive: <FileQuestion />,
    alt: "How it works",
  },
  {
    label: "Credit Score",
    path: "/agent/credit-score",
    icon: <Wallet2Icon />,
    iconInActive: <Wallet2Icon />,
    alt: "Credit Score",
  },
  {
    label: "Warehouse Management",
    path: "/agent/warehouse-management",
    icon: <WarehouseIcon />,
    iconInActive: <WarehouseIcon />,
    alt: "Warhouse Management",
  },
  {
    label: "Cooperative Management",
    path: "/agent/cooperative-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Cooperative Management",
  },
  {
    label: "Monitoring and Evaluation",
    path: "/agent/m-and-e",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Monitoring and Evaluation",
  },
  {
    label: "Farmer Market Record",
    path: "/agent/transaction-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Farmer Market Record",
  },
  {
    label: "Visitation Log",
    path: "/agent/farm-visitation",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Visitation Log",
  },
  {
    label: "Input Subscription",
    path: "/agent/input-subscription",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Input Subscription",
  },
  {
    label: "Input Distribution",
    path: "/agent/input-distribution",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Input Distribution",
  },

  {
    label: "Settings",
    path: "/agent/settings",
    icon: <SettingsIcon />,
    iconInActive: <SettingsIcon />,
    alt: "Settings",
  },
];

export const farmerSidebarLinks = [
  {
    label: "Dashboard",
    path: "/farmer",
    icon: <img src={Dashboard_Active_Icon} alt="Dashboard Home Icon" />,
    iconInActive: <img src={Dashboard_Active_Icon} alt="Dashboard Home Icon" />,
    alt: "Overview",
  },
  {
    label: "Credit Score",
    path: "/farmer/credit-score",
    icon: <Wallet2Icon />,
    iconInActive: <Wallet2Icon />,
    alt: "Credit Score",
  },
  {
    label: "Farm Record",
    path: "/farmer/farm-visitation",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Visitation Log",
  },
  {
    label: "Transactions",
    path: "/farmer/market-record",
    icon: <WarehouseIcon />,
    iconInActive: <WarehouseIcon />,
    alt: "Transactions",
  },
  {
    label: "Input Requests",
    path: "/farmer/input-request",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Input Requests",
  },

  {
    label: "Sell On Agrovesto",
    path: "/farmer/sell",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Sell On Agrovesto",
  },
  {
    label: "Settings",
    path: "/farmer/settings",
    icon: <SettingsIcon />,
    iconInActive: <SettingsIcon />,
    alt: "Settings",
  },
  {
    label: "Notification",
    path: "/farmer/notification",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Notification",
  },

];
export const cooperativeSidebarLinks = [
  {
    label: "Overview",
    path: "/cooperative",
    icon: <HomeIcon />,
    iconInActive: <HomeIcon />,
    alt: "Overview",
  },
  {
    label: "How it works",
    path: "/cooperative/how-it-works",
    icon: <FileQuestion />,
    iconInActive: <FileQuestion />,
    alt: "How it works",
  },
  {
    label: "Credit Score",
    path: "/cooperative/credit-score",
    icon: <Wallet2Icon />,
    iconInActive: <Wallet2Icon />,
    alt: "Credit Score",
  },
  {
    label: "Farm Coordinates Management",
    path: "/cooperative/farmer-coordinate-management",
    icon: <LocateIcon />,
    iconInActive: <LocateIcon />,
    alt: "Farm Coordinate",
  },
  {
    label: "Farmer Management",
    path: "/cooperative/cooperative-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Cooperative Management",
  },
  {
    label: "Monitoring and Evaluation",
    path: "/cooperative/m-and-e",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Monitoring and Evaluation",
  },
  {
    label: "Farmer Market Record",
    path: "/cooperative/transaction-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Farmer Market Record",
  },
  {
    label: "Visitation Log",
    path: "/cooperative/farm-visitation",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Visitation Log",
  },
  {
    label: "Input Subscription",
    path: "/cooperative/input-subscription",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Input Subscription",
  },
  {
    label: "Input Distribution",
    path: "/cooperative/input-distribution",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Input Distribution",
  },

  // {
  //   label: "Settings",
  //   path: "/cooperative/settings",
  //   icon: <SettingsIcon />,
  //   iconInActive: <SettingsIcon />,
  //   alt: "Settings",
  // },
];

export const operationSidebarLinks = [
  {
    label: "Overview",
    path: "/operation",
    icon: <HomeIcon />,
    iconInActive: <HomeIcon />,
    alt: "Overview",
  },
  {
    label: "Credit Score",
    path: "/operation/credit-score",
    icon: <Wallet2Icon />,
    iconInActive: <Wallet2Icon />,
    alt: "Credit Score",
  },
  // {
  //   label: "Warhouse Management",
  //   path: "/operation/warehouse-management",
  //   icon: <WarehouseIcon />,
  //   iconInActive: <WarehouseIcon />,
  //   alt: "Warhouse Management",
  // },
  {
    label: "Agent Management",
    path: "/operation/agent-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Cooperative Management",
  },
  // {
  //   label: "Farmer Transaction",
  //   path: "/operation/transaction-management",
  //   icon: <UserIcon />,
  //   iconInActive: <UserIcon />,
  //   alt: "Farmer Transaction",
  // },
  // {
  //   label: "Farm Visitation",
  //   path: "/operation/farm-visitation",
  //   icon: <UserIcon />,
  //   iconInActive: <UserIcon />,
  //   alt: "Farm Visitation",
  // },
  // {
  //   label: "Input Subscription",
  //   path: "/operation/input-subscription",
  //   icon: <UserIcon />,
  //   iconInActive: <UserIcon />,
  //   alt: "Input Subscription",
  // },
  // {
  //   label: "Input Distribution",
  //   path: "/operation/input-distribution",
  //   icon: <UserIcon />,
  //   iconInActive: <UserIcon />,
  //   alt: "Input Distribution",
  // },
  // {
  //   label: "Payment Management",
  //   path: "/operation/payment-management",
  //   icon: <UserIcon />,
  //   iconInActive: <UserIcon />,
  //   alt: "Payment Management",
  // },
  {
    label: "Settings",
    path: "/operation/settings",
    icon: <SettingsIcon />,
    iconInActive: <SettingsIcon />,
    alt: "Settings",
  },
  {
    label: "Notification",
    path: "/operation/notification",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Notification",
  },
];

export const financeSidebarLinks = [
  {
    label: "Overview",
    path: "/finance",
    icon: <HomeIcon />,
    iconInActive: <HomeIcon />,
    alt: "Overview",
  },
  {
    label: "Credit Score",
    path: "/finance/credit-score",
    icon: <Wallet2Icon />,
    iconInActive: <Wallet2Icon />,
    alt: "Credit Score",
  },
  {
    label: "Warehouse Management",
    path: "/finance/warehouse-management",
    icon: <WarehouseIcon />,
    iconInActive: <WarehouseIcon />,
    alt: "Warhouse Management",
  },
  {
    label: "Agent Management",
    path: "/finance/agent-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Agent Management",
  },
  {
    label: "Cooperative and Farmer Management",
    path: "/finance/cooperative-and-farmer-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Cooperative and Farmer Management",
  },

  {
    label: "Bundle Management",
    path: "/finance/input-bundle-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Input Bundle Management",
  },
  {
    label: "Input Disbursement Management",
    path: "/finance/bundle-distribution",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Bundle Distribution",
  },
  {
    label: "Input Subscription Management",
    path: "/finance/subscription-management",
    icon: <UserIcon />,
    iconInActive: <UserIcon />,
    alt: "Subscription Management",
  },

  {
    label: "Settings",
    path: "/finance/settings",
    icon: <SettingsIcon />,
    iconInActive: <SettingsIcon />,
    alt: "Settings",
  },
];
export interface SidebarLinkTypes {
  label: string;
  path: string;
  icon: React.ReactNode;
  iconInActive: React.ReactNode;
  alt: string;
}

export interface SidebarSection {
  title: string;
  links: SidebarLinkTypes[];
}

// Helper function to organize links into sections
export const organizeAgentLinks = (): SidebarSection[] => {
  return [
    {
      title: "OVERVIEW",
      links: [
        {
          label: "Dashboard",
          path: "/agent",
          icon: <img src={Dashboard_Active_Icon} alt="Dashboard Home Icon" />,
          iconInActive: <img src={Dashboard_Inactive_Icon} alt="Dashboard Inactive Icon" />,
          alt: "Overview",
        },
      ],
    },
    {
      title: "OPERATIONS",
      links: [
        {
          label: "Farmers",
          path: "/agent/farmers",
          icon: <img src={Farmer_Active_Icon} alt="Farmer Active Icon" />,
          iconInActive: <img src={Farmer_Inactive_Icon} alt="Farmer Inactive Icon" />,
          alt: "Farmers",
        },
        {
          label: "Membership",
          path: "/agent/membership",
          icon: <img src={Coop_Active_Icon} alt="Coop Active Icon" />,
          iconInActive: <img src={Coop_Inactive_Icon} alt="Coop Inactive Icon" />,
          alt: "Cooperatives",
        },
        {
          label: "Wallet",
          path: "/agent/wallet",
          icon: <Wallet2Icon className="w-4 h-4" />,
          iconInActive: <Wallet2Icon className="w-4 h-4" />,
          alt: "Wallet",
        },
      ],
    },
    {
      title: "FINANCING",
      links: [
        {
          label: "Input Financing",
          path: "/agent/input-financing",
          icon: <InputFinancingIcon color="#059669" />,
          iconInActive: <InputFinancingIcon color="#686868" />,
          alt: "Input Financing",
        },
      ],
    },
    {
      title: "REPORTING & INSIGHTS",
      links: [
        {
          label: "Activities",
          path: "/agent/report-and-insights",
          icon: <img src={Activity_Active_Icon} alt="Activity Active Icon" />,
          iconInActive: <img src={Activity_Inactive_Icon} alt="Activity Inactive Icon" />,
          alt: "Activities",
        },
        {
          label: "Reports",
          path: "/agent/reports",
          icon: <img src={Report_Active_Icon} alt="Report Active Icon" />,
          iconInActive: <img src={Report_Inactive_Icon} alt="Report Inactive Icon" />,
          alt: "Reports",
        },
      ],
    },
    {
      title: "ACCOUNT & PREFERENCES",
      links: [
        {
          label: "Profile",
          path: "/agent/profile",
          icon: <img src={Profile_Active_Icon} alt="Profile Active Icon" />,
          iconInActive: <img src={Profile_Inactive_Icon} alt="Profile Inactive Icon" />,
          alt: "Profile",
        },
        {
          label: "Settings",
          path: "/agent/settings",
          icon: <img src={Settings_Active_Icon} alt="Settings Active Icon" />,
          iconInActive: <img src={Settings_Inactive_Icon} alt="Settings Inactive Icon" />,
          alt: "Settings",
        },
      ],
    },
  ];
};

export const organizeMembershipLinks = (): SidebarSection[] => {
  return [
    {
      title: 'MAIN',
      links: [
        {
          label: 'Dashboard',
          path: '/membership',
          icon: <img src={Dashboard_Active_Icon} alt="Dashboard Home Icon" />,
          iconInActive: <img src={Dashboard_Inactive_Icon} alt="Dashboard Inactive Icon" />,
          alt: 'Overview',
        },
        {
          label: 'Farmers',
          path: '/membership/farmers',
          icon: <img src={Farmer_Active_Icon} alt="Farmer Active Icon" />,
          iconInActive: <img src={Farmer_Inactive_Icon} alt="Farmer Inactive Icon" />,
          alt: 'Farmers',
        },
        {
          label: 'Agents',
          path: '/membership/agents',
          icon: <img src={User_Group_Active_Icon} alt="Agents Icon" />,
          iconInActive: <img src={User_Group_Inactive_Icon} alt="Agents Icon" />,
          alt: 'Agents',
        },
        {
          label: 'Warehouse Management',
          path: '/membership/warehouse-management',
          icon: <img src={Warehouse_Active_Icon} alt="Warehouse Management Icon" />,
          iconInActive: <img src={Warehouse_Inactive_Icon} alt="Warehouse Management Icon" />,
          alt: 'Warehouse Management',
        },
        {
          label: "Wallet",
          path: "/membership/wallet",
          icon: <Wallet2Icon className="w-4 h-4" />,
          iconInActive: <Wallet2Icon className="w-4 h-4" />,
          alt: "Wallet",
        },
      ],
    },
    {
      title: "OPERATIONS",
      links: [
        {
          label: "Input Financing",
          path: "/membership/input-financing",
          icon: <InputFinancingIcon color="#059669" />,
          iconInActive: <InputFinancingIcon color="#686868" />,
          alt: "Input Financing",
        },
      ],
    },
    {
      title: "REPORTING & INSIGHTS",
      links: [
        {
          label: "Activities",
          path: "/membership/activities",
          icon: <img src={Activity_Active_Icon} alt="Activity Active Icon" />,
          iconInActive: <img src={Activity_Inactive_Icon} alt="Activity Inactive Icon" />,
          alt: "Activities",
        },
        {
          label: "Reports",
          path: "/membership/reports",
          icon: <img src={Report_Active_Icon} alt="Report Active Icon" />,
          iconInActive: <img src={Report_Inactive_Icon} alt="Report Inactive Icon" />,
          alt: "Reports",
        },
      ],
    },
    {
      title: "ACCOUNT & PREFERENCES",
      links: [
        {
          label: "Profile",
          path: "/membership/profile",
          icon: <img src={Profile_Active_Icon} alt="Profile Active Icon" />,
          iconInActive: <img src={Profile_Inactive_Icon} alt="Profile Inactive Icon" />,
          alt: "Profile",
        },
        {
          label: "Settings",
          path: "/membership/settings",
          icon: <img src={Settings_Active_Icon} alt="Settings Active Icon" />,
          iconInActive: <img src={Settings_Inactive_Icon} alt="Settings Inactive Icon" />,
          alt: "Settings",
        },
      ],
    },
  ];
};

export const organizeFarmerLinks = (): SidebarSection[] => {
  return [
    {
      title: "OVERVIEW",
      links: [
        {
          label: "Dashboard",
          path: "/farmer",
          icon: <img src={Dashboard_Active_Icon} alt="Dashboard Home Icon" />,
          iconInActive: <img src={Dashboard_Inactive_Icon} alt="Dashboard Inactive Icon" />,
          alt: "Overview",
        },
        {
          label: "Farms",
          path: "/farmer/farms",
          icon: <img src={Farmer_Active_Icon} alt="Farmer Active Icon" />,
          iconInActive: <img src={Farmer_Inactive_Icon} alt="Farmer Inactive Icon" />,
          alt: "Farms",
        },
      ],
    },
    {
      title: "OPERATIONS",
      links: [
        {
          label: "Wallet",
          path: "/farmer/wallet",
          icon: <Wallet2Icon className="w-4 h-4" />,
          iconInActive: <Wallet2Icon className="w-4 h-4" />,
          alt: "Wallet",
        },
        {
          label: "Membership",
          path: "/farmer/memberships",
          icon: <img src={User_Group_Active_Icon} alt="Membership" />,
          iconInActive: <img src={User_Group_Inactive_Icon} alt="Membership" />,
          alt: "Membership",
        },
        {
          label: "Agents",
          path: "/farmer/agents",
          icon: <img src={User_Group_Active_Icon} alt="Agents" />,
          iconInActive: <img src={User_Group_Inactive_Icon} alt="Agents" />,
          alt: "Agents",
        },
        {
          label: "Warehouse",
          path: "/farmer/warehouse",
          icon: <img src={Warehouse_Active_Icon} alt="Warehouse" />,
          iconInActive: <img src={Warehouse_Inactive_Icon} alt="Warehouse" />,
          alt: "Warehouse",
        },
        {
          label: "Input Financing",
          path: "/farmer/input-financing",
          icon: <InputFinancingIcon color="#059669" />,
          iconInActive: <InputFinancingIcon color="#686868" />,
          alt: "Input Financing",
        },
      ],
    },
    {
      title: "MONITORING & INTELLIGENCE",
      links: [
        {
          label: "Activities",
          path: "/farmer/activities",
          icon: <img src={Activity_Active_Icon} alt="Activities" />,
          iconInActive: <img src={Activity_Inactive_Icon} alt="Activities" />,
          alt: "Activities",
        },
        {
          label: "Reports",
          path: "/farmer/reports",
          icon: <img src={Report_Active_Icon} alt="Reports" />,
          iconInActive: <img src={Report_Inactive_Icon} alt="Reports" />,
          alt: "Reports",
        },
      ],
    },
    {
      title: "ACCOUNT & SYSTEM",
      links: [
        {
          label: "Profile",
          path: "/farmer/profile",
          icon: <img src={Profile_Active_Icon} alt="Profile" />,
          iconInActive: <img src={Profile_Inactive_Icon} alt="Profile" />,
          alt: "Profile",
        },
        {
          label: "Settings",
          path: "/farmer/settings",
          icon: <img src={Settings_Active_Icon} alt="Settings" />,
          iconInActive: <img src={Settings_Inactive_Icon} alt="Settings" />,
          alt: "Settings",
        },
      ],
    },
  ];
};

export const organizeOrganizationLinks = (): SidebarSection[] => {
  return [

    {
      title: 'OPERATIONS',
      links: [
        {
          label: 'Agent Management',
          path: '/organization/agents',
          icon: <img src={User_Group_Active_Icon} alt="Agent Management Icon" />,
          iconInActive: <img src={User_Group_Inactive_Icon} alt="Agent Management Icon" />,
          alt: 'Agent Management',
        },
        {
          label: 'Farmer Management',
          path: '/organization/farmers',
          icon: <img src={Farmer_Active_Icon} alt="Farmer Management Icon" />,
          iconInActive: <img src={Farmer_Inactive_Icon} alt="Farmer Management Icon" />,
          alt: 'Farmer Management',
        },
        {
          label: 'Membership Management',
          path: '/organization/membership',
          icon: <img src={Coop_Active_Icon} alt="Membership Management Icon" />,
          iconInActive: <img src={Coop_Inactive_Icon} alt="Membership Management Icon" />,
          alt: 'Membership Management',
        },
        {
          label: 'Warehouse',
          path: '/organization/warehouse',
          icon: <img src={Warehouse_Active_Icon} alt="Warehouse Icon" />,
          iconInActive: <img src={Warehouse_Inactive_Icon} alt="Warehouse Icon" />,
          alt: 'Warehouse',
        },
        {
          label: 'Wallet',
          path: '/organization/wallet',
          icon: <Wallet2Icon className="w-4 h-4" />,
          iconInActive: <Wallet2Icon className="w-4 h-4" />,
          alt: 'Wallet',
        },
      ],
    },
    {
      title: 'FINANCING',
      links: [
        {
          label: 'Input Financing',
          path: '/organization/input-financing',
          icon: <InputFinancingIcon color="#059669" />,
          iconInActive: <InputFinancingIcon color="#686868" />,
          alt: 'Input Financing',
        },
      ],
    },
    {
      title: 'MONITORING & INTELLIGENCE',
      links: [
        {
          label: 'Activities',
          path: '/organization/activities',
          icon: <img src={Activity_Active_Icon} alt="Activities Icon" />,
          iconInActive: <img src={Activity_Inactive_Icon} alt="Activities Icon" />,
          alt: 'Activities',
        },
        {
          label: 'Reports',
          path: '/organization/reports',
          icon: <img src={Report_Active_Icon} alt="Reports Icon" />,
          iconInActive: <img src={Report_Inactive_Icon} alt="Reports Icon" />,
          alt: 'Reports',
        },
      ],
    },
    {
      title: 'ACCOUNT & SYSTEM',
      links: [
        {
          label: 'Profile',
          path: '/organization/profile',
          icon: <img src={Profile_Active_Icon} alt="Profile Icon" />,
          iconInActive: <img src={Profile_Inactive_Icon} alt="Profile Icon" />,
          alt: 'Profile',
        },
        {
          label: 'Settings',
          path: '/organization/settings',
          icon: <img src={Settings_Active_Icon} alt="Settings Icon" />,
          iconInActive: <img src={Settings_Inactive_Icon} alt="Settings Icon" />,
          alt: 'Settings',
        },
      ],
    },
  ];
};
