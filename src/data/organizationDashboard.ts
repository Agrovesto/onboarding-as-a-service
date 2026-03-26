import OrganizationActivities from "@/features/Organization/Activities/OrganizationActivities";
import OrganizationAgentsManagement from "@/features/Organization/AgentsManagement/OrganizationAgentsManagement";
import ViewOrganizationAgent from "@/features/Organization/AgentsManagement/ViewOrganizationAgent";
import OrganizationFarmerManagement from "@/features/Organization/FarmersManagement/OrganizationFarmerManagement";
import OrganizationFarmLandMeasurementView from "@/features/Organization/FarmersManagement/OrganizationFarmLandMeasurementView";
import ViewOrganizationFarmDetails from "@/features/Organization/FarmersManagement/ViewOrganizationFarmDetails";
import ViewOrganizationFarmer from "@/features/Organization/FarmersManagement/ViewOrganizationFarmer";
import OrganizationInputFinancing from "@/features/Organization/Financing/OrganizationInputFinancing";
import OrganizationMembershipManagement from "@/features/Organization/MembershipManagement/OrganizationMembershipManagement";
import OrganizationDashboard from "@/features/Organization/overview/OrganizationDashboard";
import OrganizationProfile from "@/features/Organization/Profile/OrganizationProfile";
import OrganizationReports from "@/features/Organization/Reports/OrganizationReports";
import OrganizationSettings from "@/features/Organization/Settings/OrganizationSettings";
import OrganizationWallet from "@/features/Organization/Wallet/OrganizationWallet";
import OrganizationWarehouseManagement from "@/features/Organization/WarehouseManagement/OrganizationWarehouseManagement";


export const organizationDashboardRoutes = [
  {
    id: 1,
    name: 'Overview',
    path: 'organization',
    element: OrganizationDashboard,
  },
  {
    id: 2,
    name: 'Agent Management',
    path: 'organization/agents',
    element: OrganizationAgentsManagement,
  },
  {
    id: 3,
    name: 'View Agent',
    path: 'organization/agents/view-agent/:agentUserId',
    element: ViewOrganizationAgent,
  },
  {
    id: 4,
    name: 'Farmer Management',
    path: 'organization/farmers',
    element: OrganizationFarmerManagement,
  },
  {
    id: 5,
    name: 'View Farmer',
    path: 'organization/farmers/view-farmer/:farmerUserId',
    element: ViewOrganizationFarmer,
  },
  {
    id: 6,
    name: 'Farm Details',
    path: 'organization/farmers/view-farmer/:farmerUserId/farm/:farmId/farmerId/:farmerId',
    element: ViewOrganizationFarmDetails,
  },
  {
    id: 7,
    name: 'View Farm',
    path: 'organization/farmers/farm/:farmId',
    element: ViewOrganizationFarmDetails,
  },
  {
    id: 8,
    name: 'Land Measurement',
    path: 'organization/farmers/farm/:farmId/land-measurement',
    element: OrganizationFarmLandMeasurementView,
  },
  {
    id: 9,
    name: 'Membership Management',
    path: 'organization/membership',
    element: OrganizationMembershipManagement,
  },
  {
    id: 10,
    name: 'Warehouse',
    path: 'organization/warehouse',
    element: OrganizationWarehouseManagement,
  },
  {
    id: 11,
    name: 'Wallet',
    path: 'organization/wallet',
    element: OrganizationWallet,
  },
  {
    id: 12,
    name: 'Input Financing',
    path: 'organization/input-financing',
    element: OrganizationInputFinancing,
  },
  {
    id: 13,
    name: 'Activities',
    path: 'organization/activities',
    element: OrganizationActivities,
  },
  {
    id: 14,
    name: 'Reports',
    path: 'organization/reports',
    element: OrganizationReports,
  },
  {
    id: 15,
    name: 'Profile',
    path: 'organization/profile',
    element: OrganizationProfile,
  },
  {
    id: 16,
    name: 'Settings',
    path: 'organization/settings',
    element: OrganizationSettings,
  },
];
