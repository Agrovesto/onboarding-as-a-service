import OrganizationActivities from "@/features/Organization/Activities/OrganizationActivities";
import OrganizationAgentsManagement from "@/features/Organization/AgentsManagement/OrganizationAgentsManagement";
import ViewOrganizationAgent from "@/features/Organization/AgentsManagement/ViewOrganizationAgent";
import OrganizationFarmerManagement from "@/features/Organization/FarmersManagement/OrganizationFarmerManagement";
import OrganizationFarmLandMeasurementView from "@/features/Organization/FarmersManagement/OrganizationFarmLandMeasurementView";
import ViewOrganizationFarmer from "@/features/Organization/FarmersManagement/ViewOrganizationFarmer";
import OrganizationInputFinancing from "@/features/Organization/Financing/OrganizationInputFinancing";
import InputFinancingPackageDetailPage from "@/features/Organization/Financing/PackageDetail/InputFinancingPackageDetailPage";
import InputFinancingSubscriberDetailPage from "@/features/Organization/Financing/SubscriberDetail/InputFinancingSubscriberDetailPage";
import OrganizationMembershipManagement from "@/features/Organization/MembershipManagement/OrganizationMembershipManagement";
import OrganizationMembershipProfilePage from "@/features/Organization/MembershipManagement/OrganizationMembershipProfilePage";
import ViewOrganizationMembershipFarmer from "@/features/Organization/MembershipManagement/ViewOrganizationMembershipFarmer";
import OrganizationReports from "@/features/Organization/Reports/OrganizationReports";
import OrganizationSettings from "@/features/Organization/Settings/OrganizationSettings";
import OrganizationWalletPage from "@/features/Organization/Wallet/OrganizationWalletPage";
import AllWarehouseAgentsPage from "@/features/Organization/WarehouseManagement/agentsList/AllWarehouseAgentsPage";
import AllInventoryPage from "@/features/Organization/WarehouseManagement/inventoryList/AllInventoryPage";
import SubWarehouseLocationDetailPage from "@/features/Organization/WarehouseManagement/locationDetail/SubWarehouseLocationDetailPage";
import WarehouseLocationDetailPage from "@/features/Organization/WarehouseManagement/locationDetail/WarehouseLocationDetailPage";
import OrganizationWarehouseManagement from "@/features/Organization/WarehouseManagement/OrganizationWarehouseManagement";
import WarehouseProductDetailPage from "@/features/Organization/WarehouseManagement/productDetail/WarehouseProductDetailPage";
import AllSubWarehousesPage from "@/features/Organization/WarehouseManagement/subWarehousesList/AllSubWarehousesPage";
import ProfilePage from "@/features/shared/Profile/ProfilePage";
import UserSettingsPage from "@/features/shared/Settings/UserSettingsPage";
import WalletOverviewPage from "@/features/shared/Wallet/WalletOverviewPage";


export const organizationDashboardRoutes = [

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
    name: 'View Membership',
    path: 'organization/membership/:membershipUserId',
    element: OrganizationMembershipProfilePage,
  },
  {
    id: 11,
    name: 'View Membership Farmer',
    path: 'organization/membership/:membershipUserId/farmers/:farmerUserId',
    element: ViewOrganizationMembershipFarmer,
  },
  {
    id: 19,
    name: 'Warehouse Location',
    path: 'organization/warehouse/location/:locationId',
    element: WarehouseLocationDetailPage,
  },
  {
    id: 21,
    name: 'Sub-warehouse Location',
    path: 'organization/warehouse/sub-location/:locationId',
    element: SubWarehouseLocationDetailPage,
  },
  {
    id: 20,
    name: 'Warehouse Product',
    path: 'organization/warehouse/product/:productId',
    element: WarehouseProductDetailPage,
  },
  {
    id: 22,
    name: 'All Sub-warehouses',
    path: 'organization/warehouse/sub-warehouses',
    element: AllSubWarehousesPage,
  },
  {
    id: 23,
    name: 'Warehouse Agents',
    path: 'organization/warehouse/agents',
    element: AllWarehouseAgentsPage,
  },
  {
    id: 24,
    name: 'Warehouse Inventory',
    path: 'organization/warehouse/inventory',
    element: AllInventoryPage,
  },
  {
    id: 12,
    name: 'Warehouse',
    path: 'organization/warehouse',
    element: OrganizationWarehouseManagement,
  },
  {
    id: 13,
    name: 'Wallet',
    path: 'organization/wallet',
    element: OrganizationWalletPage,
  },
  {
    id: 14,
    name: 'Input Financing',
    path: 'organization/input-financing',
    element: OrganizationInputFinancing,
  },
  {
    id: 25,
    name: 'Input Financing Package',
    path: 'organization/input-financing/package/:packageId',
    element: InputFinancingPackageDetailPage,
  },
  {
    id: 26,
    name: 'Input Financing Subscriber',
    path: 'organization/input-financing/subscriber/:subscriptionId',
    element: InputFinancingSubscriberDetailPage,
  },
  {
    id: 15,
    name: 'Activities',
    path: 'organization/activities',
    element: OrganizationActivities,
  },
  {
    id: 16,
    name: 'Reports',
    path: 'organization/reports',
    element: OrganizationReports,
  },
  {
    id: 17,
    name: 'Profile',
    path: 'organization/profile',
    element: ProfilePage,
  },
  {
    id: 18,
    name: 'Settings',
    path: 'organization/settings',
    element: UserSettingsPage,
  },
  {
    id: 19,
    name: 'Wallet Overview',
    path: 'organization/wallet/:walletId',
    element: WalletOverviewPage,
  },
];
