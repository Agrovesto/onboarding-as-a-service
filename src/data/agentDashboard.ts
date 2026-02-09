import AddCooperative from "@/features/Agent/CooperativeManagement/AddCooperative";
import AddFarmPlot from "@/features/Agent/CooperativeManagement/AddFarmPlot";
import FarmersByCooperatives from "@/features/Agent/CooperativeManagement/FamersByCooperatives";
import FarmersList from "@/features/Agent/CooperativeManagement/FarmerList";
import ViewFarmer from "@/features/Agent/CooperativeManagement/ViewFarmer";
import Overview from "@/features/Agent/overview";

export const agentDashboardRoutes = [
  {
    id: 1,
    name: "Overview",
    path: "agent",
    element: Overview,
  },
  // Cooperative Management
  {
    id: 2,
    name: "Cooperative Management",
    path: "agent/cooperative-management",
    element: FarmersList,
  },
  {
    id: 3,
    name: "Farmers By Cooperative",
    path: "agent/cooperative-management/farmers-by-cooperative/:cooperativeId",
    element: FarmersByCooperatives,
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
    name: "Add Cooperative",
    path: "agent/cooperative-management/add-cooperative",
    element: AddCooperative,
  },
  {
    id: 7,
    name: "Farmer Coordinates",
    path: "agent/cooperative-management/capture-coordinates/:farmerId",
    element: AddFarmPlot,
  },
];
