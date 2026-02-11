import FarmersList from "@/features/Agent/FarmersManagement/FarmerList";
import ViewFarmer from "@/features/Agent/FarmersManagement/ViewFarmer";
import MembershipList from "@/features/Agent/MembershipManagement/MembershipList";
import ViewMembership from "@/features/Agent/MembershipManagement/ViewMembership";
import Overview from "@/features/Agent/overview";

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
    path: "agent/farmers/view-farmer/:farmerId",
    element: ViewFarmer,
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
];
