import FarmLandMeasurementView from '@/features/Agent/FarmersManagement/FarmLandMeasurementView';
import ViewFarmDetails from '@/features/Agent/FarmersManagement/ViewFarmDetails';
import ViewFarmer from '@/features/Agent/FarmersManagement/ViewFarmer';
import MembershipAgentsList from '@/features/Membership/AgentsManagement/MembershipAgentsList';
import MembershipFarmersList from '@/features/Membership/FarmersManagement/MembershipFarmersList';
import MembershipDashboard from '@/features/Membership/overview/MembershipDashboard';
import MembershipWarehouseManagement from '@/features/Membership/WarehouseManagement/MembershipWarehouseManagement';

export const membershipDashboardRoutes = [
  {
    id: 1,
    name: 'Overview',
    path: 'membership',
    element: MembershipDashboard,
  },
  {
    id: 2,
    name: 'Farmers',
    path: 'membership/farmers',
    element: MembershipFarmersList,
  },
  {
    id: 3,
    name: 'Agents',
    path: 'membership/agents',
    element: MembershipAgentsList,
  },
  {
    id: 4,
    name: 'Warehouse Management',
    path: 'membership/warehouse-management',
    element: MembershipWarehouseManagement,
  },
  {
    id: 5,
    name: 'View Farmer',
    path: 'membership/farmers/view-farmer/:farmerUserId',
    element: ViewFarmer,
  },
  {
    id: 6,
    name: 'Farm Details',
    path: 'membership/farmers/view-farmer/:farmerUserId/farm/:farmId/farmerId/:farmerId',
    element: ViewFarmDetails,
  },
  {
    id: 7,
    name: 'Farm Details (from list)',
    path: 'membership/farmers/farm/:farmId',
    element: ViewFarmDetails,
  },
  {
    id: 8,
    name: 'Land Measurement',
    path: 'membership/farmers/farm/:farmId/land-measurement',
    element: FarmLandMeasurementView,
  },
];
