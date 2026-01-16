import OperationAgentManagement from "@/features/Operation/AgentManagement";
import AddAgent from "@/features/Operation/AgentManagement/AddAgent";
import CooperativeManagement from "@/features/Operation/CooperativeManagement";
import AddFarmer from "@/features/Operation/CooperativeManagement/AddFarmer";
import FarmersByCooperatives from "@/features/Operation/CooperativeManagement/FamersByCooperatives";
import FarmerCoordinates from "@/features/Operation/CooperativeManagement/FarmerCoordinates";
import FarmerImage from "@/features/Operation/CooperativeManagement/FarmerImage";
import FarmVisitation from "@/features/Operation/FarmVisitation";
import Logvisitation from "@/features/Operation/FarmVisitation/logvisitation";
import InputDistribution from "@/features/Operation/InputDistribution";
import LogDisbursement from "@/features/Operation/InputDistribution/disbursement";
import InputSubscription from "@/features/Operation/InputSubscription";
import OperationOverview from "@/features/Operation/overview";
import Settings from "@/features/Operation/settings";

import Notification from "@/features/Operation/notification";
import FarmersByAgent from "@/features/Operation/CooperativeManagement/FarmersByAgent";
export const operationsRoutes = [
  {
    id: 1,
    name: "Overview",
    path: "operation",
    element: OperationOverview,
  },
  {
    id: 2,
    name: "Agent Management",
    path: "operation/agent-management",
    element: OperationAgentManagement,
   
  },
  {
    id: 3,
    name: "Add Agent",
    path: "operation/agent-management/add-agent",
    element: AddAgent,
  },
  {
    id: 4,
    name: "Cooperative Management",
    path: "operation/cooperative-management",
    element: CooperativeManagement,
  },
  {
    id: 5,
    name: "Farmers By Agents",
    path: "operation/agent-management/farmers-by-agent",
    element: FarmersByAgent,
  },
  {
    id: 5,
    name: "Farmers By Cooperative",
    path: "operation/cooperative-management/farmers-by-cooperative",
    element: FarmersByCooperatives,
  },
  {
    id: 6,
    name: "Add Farmer",
    path: "operation/cooperative-management/add-farmer/:cooperativeId",
    element: AddFarmer,
  },
  {
    id: 7,
    name: "Farmer Image",
    path: "operation/cooperative-management/capture-image/:userId",
    element: FarmerImage,
  },
  {
    id: 8,
    name: "Farmer Coordinates",
    path: "operation/cooperative-management/capture-coordinates/:farmerId",
    element: FarmerCoordinates,
  },

  {

    id: 3,
    name: "Farm Visitation",
    path: "operation/farm-visitation",
    element: FarmVisitation,
  },
  {

    id: 4,
    name: "Log Visitation",
    path: "operation/farm-visitation/log-visitation",
    element: Logvisitation,
  },  
  {
    id: 4,
    name: "Input Subscription",
    path: "operation/input-subscription",
    element: InputSubscription,
  },
  
  {
    id: 5,
    name: "Input Distribution",
    path: "operation/input-distribution",
    element: InputDistribution,
  },
  
  {
    id: 6,
    name: "Input Distribution",
    path: "operation/input-distribution/disbursement",
    element: LogDisbursement,
  },

 
  {
    id: 7,
    name: "Settings",
    path: "operation/settings",
    element: Settings,
  },
  {
    id: 8,
    name: "Notification",
    path: "operation/notification",
    element: Notification,
  },
];
