import OrganizationActivities from "@/features/Organization/Activities/OrganizationActivities";
import OrganizationAgentsManagement from "@/features/Organization/AgentsManagement/OrganizationAgentsManagement";
import OrganizationFarmerManagement from "@/features/Organization/FarmersManagement/OrganizationFarmerManagement";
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
    name: 'Membership Management',
    path: 'organization/membership',
    element: OrganizationMembershipManagement,
  },
  {
    id: 5,
    name: 'Warehouse',
    path: 'organization/warehouse',
    element: OrganizationWarehouseManagement,
  },
  {
    id: 6,
    name: 'Input Financing',
    path: 'organization/input-financing',
    element: OrganizationInputFinancing,
  },
  {
    id: 7,
    name: 'Activities',
    path: 'organization/activities',
    element: OrganizationActivities,
  },
  {
    id: 8,
    name: 'Reports',
    path: 'organization/reports',
    element: OrganizationReports,
  },
];

