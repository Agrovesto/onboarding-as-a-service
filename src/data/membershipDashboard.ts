import type { ComponentType } from 'react';

import MembershipAgentsList from '@/features/Membership/AgentsManagement/MembershipAgentsList';
import ViewMembershipAgent from '@/features/Membership/AgentsManagement/ViewMembershipAgent';
import MembershipFarmersList from '@/features/Membership/FarmersManagement/MembershipFarmersList';
import MembershipFarmLandMeasurementView from '@/features/Membership/FarmersManagement/MembershipFarmLandMeasurementView';
import ViewMembershipFarmDetails from '@/features/Membership/FarmersManagement/ViewMembershipFarmDetails';
import ViewMembershipFarmer from '@/features/Membership/FarmersManagement/ViewMembershipFarmer';
import MembershipInputFinancing from '@/features/Membership/Financing/MembershipInputFinancing';
import MembershipInputFinancingSubscriberDetailPage from '@/features/Membership/Financing/MembershipInputFinancingSubscriberDetailPage';
import MembershipDashboard from '@/features/Membership/overview/MembershipDashboard';
import MembershipWalletPage from '@/features/Membership/Wallet/MembershipWalletPage';
import MembershipWarehouseManagement from '@/features/Membership/WarehouseManagement/MembershipWarehouseManagement';
import ProfilePage from '@/features/shared/Profile/ProfilePage';
import UserSettingsPage from '@/features/shared/Settings/UserSettingsPage';
import WalletOverviewPage from '@/features/shared/Wallet/WalletOverviewPage';

interface MembershipRoute {
  id: number;
  name: string;
  path: string;
  element: ComponentType;
}

export const membershipDashboardRoutes: MembershipRoute[] = [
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
    id: 9,
    name: 'View Agent',
    path: 'membership/agents/view-agent/:agentUserId',
    element: ViewMembershipAgent,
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
    element: ViewMembershipFarmer,
  },
  {
    id: 6,
    name: 'Farm Details',
    path: 'membership/farmers/view-farmer/:farmerUserId/farm/:farmId/farmerId/:farmerId',
    element: ViewMembershipFarmDetails,
  },
  {
    id: 7,
    name: 'View Farm',
    path: 'membership/farmers/farm/:farmId',
    element: ViewMembershipFarmDetails,
  },
  {
    id: 8,
    name: 'Land Measurement',
    path: 'membership/farmers/farm/:farmId/land-measurement',
    element: MembershipFarmLandMeasurementView,
  },
    {
    id: 9,
    name: "Wallet",
    path: "membership/wallet",
    element: MembershipWalletPage,
  },
  {
    id: 10,
    name: 'Wallet Overview',
    path: 'membership/wallet/:walletId',
    element: WalletOverviewPage,
  },
  {
    id: 11,
    name: 'Input Financing',
    path: 'membership/input-financing',
    element: MembershipInputFinancing,
  },
  {
    id: 10,
    name: 'Input Financing Subscriber',
    path: 'membership/input-financing/subscriber/:subscriptionId',
    element: MembershipInputFinancingSubscriberDetailPage,
  },
  {
    id: 11,
    name: 'Profile',
    path: 'membership/profile',
    element: ProfilePage,
  },
  {
    id: 12,
    name: 'Settings',
    path: 'membership/settings',
    element: UserSettingsPage,
  },
];
