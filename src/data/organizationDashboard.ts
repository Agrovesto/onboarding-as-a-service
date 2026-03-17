import OrganizationActivities from "@/features/Organization/Activities/OrganizationActivities";
import OrganizationAgentsManagement from "@/features/Organization/AgentsManagement/OrganizationAgentsManagement";
import OrganizationFarmerManagement from "@/features/Organization/FarmersManagement/OrganizationFarmerManagement";
import OrganizationFarmLandMeasurementView from "@/features/Organization/FarmersManagement/OrganizationFarmLandMeasurementView";
import ViewOrganizationFarmDetails from "@/features/Organization/FarmersManagement/ViewOrganizationFarmDetails";
import ViewOrganizationFarmer from "@/features/Organization/FarmersManagement/ViewOrganizationFarmer";
import OrganizationInputFinancing from "@/features/Organization/Financing/OrganizationInputFinancing";
import OrganizationMembershipManagement from "@/features/Organization/MembershipManagement/OrganizationMembershipManagement";
import OrganizationDashboard from "@/features/Organization/overview/OrganizationDashboard";
import OrganizationReports from "@/features/Organization/Reports/OrganizationReports";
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
    name: 'Farmer Management',
    path: 'organization/farmers',
    element: OrganizationFarmerManagement,
  },
  {
    id: 4,
    name: 'View Farmer',
    path: 'organization/farmers/view-farmer/:farmerUserId',
    element: ViewOrganizationFarmer,
  },
  {
    id: 5,
    name: 'Farm Details',
    path: 'organization/farmers/view-farmer/:farmerUserId/farm/:farmId/farmerId/:farmerId',
    element: ViewOrganizationFarmDetails,
  },
  {
    id: 6,
    name: 'View Farm',
    path: 'organization/farmers/farm/:farmId',
    element: ViewOrganizationFarmDetails,
  },
  {
    id: 7,
    name: 'Land Measurement',
    path: 'organization/farmers/farm/:farmId/land-measurement',
    element: OrganizationFarmLandMeasurementView,
  },
  {
    id: 8,
    name: 'Membership Management',
    path: 'organization/membership',
    element: OrganizationMembershipManagement,
  },
  {
    id: 9,
    name: 'Warehouse',
    path: 'organization/warehouse',
    element: OrganizationWarehouseManagement,
  },
  {
    id: 10,
    name: 'Input Financing',
    path: 'organization/input-financing',
    element: OrganizationInputFinancing,
  },
  {
    id: 11,
    name: 'Activities',
    path: 'organization/activities',
    element: OrganizationActivities,
  },
  {
    id: 12,
    name: 'Reports',
    path: 'organization/reports',
    element: OrganizationReports,
  },
];
