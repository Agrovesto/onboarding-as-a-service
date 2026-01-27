import Overview from "@/features/Agent/overview";
import CooperativeManagement from "@/features/Agent/CooperativeManagement";
import FarmVisitation from "@/features/Agent/FarmVisitation";
import InputDistribution from "@/features/Agent/InputDistribution";
import PaymentManagement from "@/features/Agent/PaymentManagement";
import Settings from "@/features/Agent/settings";
import Notification from "@/features/Agent/notification";
import AddFarmer from "@/features/Agent/CooperativeManagement/FarmerList";
import FarmersByCooperatives from "@/features/Agent/CooperativeManagement/FamersByCooperatives";
import FarmerImage from "@/features/Agent/CooperativeManagement/FarmerImage";
//import FarmerCoordinates from "@/features/Agent/CooperativeManagement/FarmerCoordinates";
import Logvisitation from "@/features/Agent/FarmVisitation/logvisitation";
import InputSubscription from "@/features/Agent/InputSubscription";
import NewSubscription from "@/features/Agent/InputSubscription/newsubscription";
import LogDisbursement from "@/features/Agent/InputDistribution/disbursement";
import AddCooperative from "@/features/Agent/CooperativeManagement/AddCooperative";
import ProfileUpdate from "@/features/Agent/profile";
import AgentWarehouseManagement from "@/features/Agent/WarehouseManagement";
import AgentWarehouseInventoryManagement from "@/features/Agent/WarehouseManagement/WarehouseInventory";
import AgentConfirmStock from "@/features/Agent/WarehouseManagement/ConfirmStock";
import BundlesMgt from "@/features/Agent/WarehouseManagement/bundles";
import AgentFarmers from "@/features/Agent/TransactionManagement";
import ViewTransaction from "@/features/Agent/TransactionManagement/viewTransaction";
import LogTransaction from "@/features/Agent/TransactionManagement/logTransaction";
import HowItWorks from "@/features/Agent/HowItWorks/howItWorks";
import CreditScore from "@/features/Agent/CreditScore";
import LogRepayment from "@/features/Agent/InputDistribution/repayment";
import FarmDetail from "@/features/Agent/FarmVisitation/farmdetails";
import AgentMonitoringAndEvaluation from "@/features/Agent/MonitoringAndEvaluation";
import AgentMandESubActivities from "@/features/Agent/MonitoringAndEvaluation/subActivity";
import AgentMandETracker from "@/features/Agent/MonitoringAndEvaluation/mandetracker";
import FarmerSettings from "@/features/Agent/AgentSettings/farmersettings";
import AgentCooperative from "@/features/Agent/CooperativeManagement/cooperatives";
import Profilesettings from "@/features/Agent/AgentSettings/profileconfig";
import Wallet from "@/features/Agent/AgentSettings/walletconfig";
import UpdateProfile from "@/features/Agent/AgentSettings/profileform";
import changepassword from "@/features/Agent/changepassword";

import AddFarmPlot from "@/features/Agent/CooperativeManagement/AddFarmPlot";
import FarmersList from "@/features/Agent/CooperativeManagement/FarmerList";
import ViewFarmer from "@/features/Agent/CooperativeManagement/ViewFarmer";
  export const agentDashboardRoutes = [
  {
    id: 1,
    name: "Overview",
    path: "agent",
    element: Overview,
  },
    {
    id: 12,
    name: "How it works",
    path: "agent/how-it-works",
    element: HowItWorks,
  },
  //Cooperative Management
  {
    id: 2,
    name: "Cooperative Management",
    path: "agent/cooperative-management",
    element: CooperativeManagement,
  },
  {
    id: 3,
    name: "Cooperatives",
    path: "agent/cooperative-management/cooperatives",
    element: AgentCooperative,
  },
  {
    id: 3,
    name: "Farmers By Cooperative",
    path: "agent/cooperative-management/farmers-by-cooperative/:cooperativeId",
    element: FarmersByCooperatives,
  },
  {
    id: 2,
    name: "Add Farmer",
    path: "agent/cooperative-management/add-farmer/:cooperativeId",
    element: AddFarmer,
  },
   {
    id: 6,
    name: "Add Farmer",
    path: "agent/farmers",
    element: FarmersList,
  },
  {
    id: 6,
    name: "View Farmer",
    path: "agent/farmers/view-farmer/:farmerId",
    element: ViewFarmer,
  },
  {
    id: 2,
    name: "Add Cooperative",
    path: "agent/cooperative-management/add-cooperative",
    element: AddCooperative,
  },
  {
    id: 3,
    name: "Farmer Image",
    path: "agent/cooperative-management/capture-image/:userId",
    element: FarmerImage,
  },  
  {
    id: 4,
    name: "Farmer Coordinates",
    path: "agent/cooperative-management/capture-coordinates/:farmerId",
    element:AddFarmPlot
    //element: FarmerCoordinates,
  },
   {
    id: 5,
    name: "Farmers",
    path: "/agent/cooperative-management/farmers",
    element: FarmersList,
  },


  //Farm Visitation
  {

    id: 3,
    name: "Farm Visitation",
    path: "agent/farm-visitation",
    element: FarmVisitation,
  },
  {

    id: 4,
    name: "Log Visitation",
    path: "agent/farm-visitation/log-visitation",
    element: Logvisitation,
  },
    {
    id: 5,
    name: "Farm Coordinates Management",
    path: "agent/farm-visitation/farm-plots",
    element: FarmDetail,
  },
  {
    id: 5,
    name: "Farm Coordinates",
    path: "agent/farm-visitation/farm-detail",
    element: FarmDetail,
  },
  //Input Subscription
  {
    id: 4,
    name: "Input Subscription",
    path: "agent/input-subscription",
    element: InputSubscription,
  },
  {
    id: 5,
    name: "New Subscription",
    path: "agent/input-subscription/new-subscription",
    element: NewSubscription,
  },

  //Input Disbursement
  {
    id: 5,
    name: "Input Disbursement",
    path: "agent/input-distribution",
    element: InputDistribution,
  },  
  {
    id: 6,
    name: "Input Disbursement",
    path: "agent/input-distribution/disbursement",
    element: LogDisbursement,
  },
   {
    id: 7,
    name: "Input Repayment",
    path: "agent/input-distribution/repayment",
    element: LogRepayment,
  },
//
  {

    id: 6,
    name: "Farmer Transaction",
    path: "agent/transaction-management",
    element: AgentFarmers,
  },
  {

    id: 7,
    name: "View Transaction",
    path: "agent/transaction-management/view-transaction",
    element: ViewTransaction,
  }, 
  {
id:8,
name:"Log Transaction",
path: "agent/transaction-management/log-transaction",
element: LogTransaction
  } ,
//Repayment
  {
    id: 7,
    name: "Payment Management",
    path: "agent/payment-management",
    element: PaymentManagement,
  },

//settings
  {
    id: 8,
    name: "Settings",
    path: "agent/settings",
    element: Settings,
  },
  {
    id: 9,
    name: "Settings",
    path: "agent/settings/farmer-profile",
    element: ProfileUpdate,
  },
    {
     id:10,
    name: "Farmer Settings",
  path: "/agent/farmer-settings/:farmerId",
  element: FarmerSettings,
},
  {
     id:11,
    name: "Profile Update",
  path: "/agent/settings/profile",
  element: Profilesettings,
},
{
     id:12,
    name: "Profile Update",
  path: "/agent/settings/profile/update-profile",
  element: UpdateProfile,
},
{
     id:12,
    name: "Profile Update",
  path: "/agent/settings/profile/change-password",
  element: changepassword,
},
{
     id:12,
    name: "Wallet",
  path: "/agent/settings/wallet",
  element: Wallet,
},
// {
//      id:12,
//     name: "Trade",
//   path: "/agent/settings/trade",
//   element: Profilesettings,
// },
  //Warehouse Management
  {
    id: 10,
    name: "Warehouse Management",
    path: "agent/warehouse-management",
    element: AgentWarehouseManagement,
  },
  {
    id: 11,
    name: "View Warehouse Stock",
    path: "agent/warehouse-management/warehouse-stock",
    element: AgentWarehouseInventoryManagement,
  },

  {
    id: 12,
    name: "Confirm Input Delivery",
    path: "agent/warehouse-management/confirm-input-delivery",
    element: AgentConfirmStock,
  } ,
  {
    id: 13,
    name: "Bundles",
    path: "agent/warehouse-management/bundles",
    element: BundlesMgt,
  },
  //Notification
  {
    id: 11,
    name: "Notification",
    path: "agent/notification",
    element: Notification,
  },
     {
    id: 12,
    name: "Credit Score",
    path: "agent/credit-score",
    element: CreditScore,
  },
  {

    id: 13,
    name: "M and E",
    path: "agent/m-and-e",
    element: AgentMonitoringAndEvaluation
   },
   {
    id: 14,
    name: "Monitoring and Evaluation",
    path: "agent/m-and-e/activities/:typeId/sub-activities",
    element: AgentMandESubActivities
   },
   {
    id: 15,
    name: "Monitoring and Evaluation",
    path: "agent/m-and-e/sub-activities/:typeId/sub/:subId/form",
    element: AgentMandETracker
   },
];
