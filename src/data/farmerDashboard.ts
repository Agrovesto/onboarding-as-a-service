import type { ComponentType } from 'react';

import FarmerFarmLandMeasurementView from '@/features/Farmer/Farms/FarmerFarmLandMeasurementView';
import FarmerFarmsList from '@/features/Farmer/Farms/FarmerFarmsList';
import ViewFarmerFarmDetails from '@/features/Farmer/Farms/ViewFarmerFarmDetails';
import FarmerMembershipDetailsPage from '@/features/Farmer/Membership/FarmerMembershipDetailsPage';
import FarmerMembershipListPage from '@/features/Farmer/Membership/FarmerMembershipListPage';
import FarmerDashboard from '@/features/Farmer/overview';
import FarmerWalletOverviewPage from '@/features/Farmer/Wallet/FarmerWalletOverviewPage';
import FarmerWalletPage from '@/features/Farmer/Wallet/FarmerWalletPage';

interface FarmerRoute {
  id: number;
  name: string;
  path: string;
  element: ComponentType;
}

export const farmerDashboardRoutes: FarmerRoute[] = [
  {
    id: 1,
    name: 'Overview',
    path: 'farmer',
    element: FarmerDashboard,
  },
  {
    id: 2,
    name: 'My Farms',
    path: 'farmer/farms',
    element: FarmerFarmsList,
  },
  {
    id: 3,
    name: 'Farm Details',
    path: 'farmer/farms/:farmId',
    element: ViewFarmerFarmDetails,
  },
  {
    id: 4,
    name: 'Land Measurement',
    path: 'farmer/farms/:farmId/land-measurement',
    element: FarmerFarmLandMeasurementView,
  },
  {
    id: 5,
    name: 'Wallet',
    path: 'farmer/wallet',
    element: FarmerWalletPage,
  },
  {
    id: 6,
    name: 'Wallet Overview',
    path: 'farmer/wallet/:walletId',
    element: FarmerWalletOverviewPage,
  },
  {
    id: 7,
    name: 'Memberships',
    path: 'farmer/memberships',
    element: FarmerMembershipListPage,
  },
  {
    id: 8,
    name: 'Membership Details',
    path: 'farmer/memberships/:membershipId',
    element: FarmerMembershipDetailsPage,
  },
];
