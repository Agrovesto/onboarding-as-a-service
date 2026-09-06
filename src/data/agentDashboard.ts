import FarmersList from "@/features/Agent/FarmersManagement/FarmerList";
import FarmLandMeasurementView from "@/features/Agent/FarmersManagement/FarmLandMeasurementView";
import ViewFarmDetails from "@/features/Agent/FarmersManagement/ViewFarmDetails";
import ViewFarmer from "@/features/Agent/FarmersManagement/ViewFarmer";
import AgentInputFinancing from "@/features/Agent/Financing/AgentInputFinancing";
import AgentInputFinancingSubscriberDetailPage from "@/features/Agent/Financing/AgentInputFinancingSubscriberDetailPage";
import MembershipList from "@/features/Agent/MembershipManagement/MembershipList";
import ViewMembership from "@/features/Agent/MembershipManagement/ViewMembership";
import Overview from "@/features/Agent/overview";
import AgentWalletPage from "@/features/Agent/Wallet/AgentWalletPage";
import ProfilePage from "@/features/shared/Profile/ProfilePage";
import UserSettingsPage from "@/features/shared/Settings/UserSettingsPage";
import WalletOverviewPage from "@/features/shared/Wallet/WalletOverviewPage";

export const agentDashboardRoutes = [
  {
    id: 1,
    name: "Overview",
    path: "agent",
    element: Overview,
  },


  {
    id: 4,
    name: "Farmers",
    path: "agent/farmers",
    element: FarmersList,
  },
  {
    id: 5,
    name: "View Farmer",
    path: "agent/farmers/view-farmer/:farmerUserId",
    element: ViewFarmer,
  },
  {
    id: 8,
    name: "Farm Details",
    path: "agent/farmers/view-farmer/:farmerUserId/farm/:farmId/farmerId/:farmerId",
    element: ViewFarmDetails,
  },
  {
    id: 9,
    name: "Farm Details (from list)",
    path: "agent/farmers/farm/:farmId",
    element: ViewFarmDetails,
  },
  {
    id: 10,
    name: "Land Measurement",
    path: "agent/farmers/farm/:farmId/land-measurement",
    element: FarmLandMeasurementView,
  },
  {
    id: 6,
    name: "Membership",
    path: "agent/membership",
    element: MembershipList,
  },
  {
    id: 7,
    name: "View Membership",
    path: "agent/membership/:membershipId",
    element: ViewMembership,
  },
  {
    id: 11,
    name: "Input Financing",
    path: "agent/input-financing",
    element: AgentInputFinancing,
  },
  {
    id: 12,
    name: "Input Financing Subscriber",
    path: "agent/input-financing/subscriber/:subscriptionId",
    element: AgentInputFinancingSubscriberDetailPage,
  },
  {
    id: 13,
    name: "Wallet",
    path: "agent/wallet",
    element: AgentWalletPage,
  },
  {
    id: 14,
    name: 'Wallet Overview',
    path: 'agent/wallet/:walletId',
    element: WalletOverviewPage,
  },
  {
    id: 15,
    name: 'Profile',
    path: 'agent/profile',
    element: ProfilePage,
  },
  {
    id: 16,
    name: 'Settings',
    path: 'agent/settings',
    element: UserSettingsPage,
  },
];
