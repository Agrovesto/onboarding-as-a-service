import CreditScore from "@/features/Cooperative/CreditScore";
import CooperativeManagement from "@/features/Cooperative/FarmerManagement";
import AddFarmer from "@/features/Cooperative/FarmerManagement/AddFarmer";
import FarmDetail from "@/features/Cooperative/FarmerManagement/FarmDetail";
//import FarmerCoordinates from "@/features/Cooperative/FarmerManagement/FarmerCoordinates";
import FarmerImage from "@/features/Cooperative/FarmerManagement/FarmerImage";
import FarmVisitation from "@/features/Cooperative/FarmVisitation";
import Logvisitation from "@/features/Cooperative/FarmVisitation/logvisitation";
import HowItWorks from "@/features/Cooperative/HowItWorks/howItWorks";
import InputDistribution from "@/features/Cooperative/InputDistribution";
import LogDisbursement from "@/features/Cooperative/InputDistribution/disbursement";
import InputSubscription from "@/features/Cooperative/InputSubscription";
import NewSubscription from "@/features/Cooperative/InputSubscription/newsubscription";
import Overview from "@/features/Cooperative/Overview";
import PaymentManagement from "@/features/Cooperative/PaymentManagement";
import ProfileUpdate from "@/features/Cooperative/profile";
import CooperativeFarmers from "@/features/Cooperative/TransactionManagement";
import AddTransaction from "@/features/Cooperative/TransactionManagement/logTransaction";
import ViewTransaction from "@/features/Cooperative/TransactionManagement/viewTransaction";
import FarmCoordinateManagement from "@/features/Cooperative/FarmManagement";
import BundlesMgt from "@/features/Cooperative/FarmManagement/bundles";
import CooperativeConfirmStock from "@/features/Cooperative/FarmManagement/ConfirmStock";
import CooperativeWarehouseInventoryManagement from "@/features/Cooperative/FarmManagement/WarehouseInventory";
import CooperativeMandESubActivities from "@/features/Cooperative/MonitoringAndEvaluation/subActivity";
import CooperativeMandETracker from "@/features/Cooperative/MonitoringAndEvaluation/mandetracker";
import CooperativeMonitoringAndEvaluation from "@/features/Cooperative/MonitoringAndEvaluation";
import FarmerSettings from "@/features/Cooperative/CooperativeSettings/farmersettings";
import CooperativeSettings from "@/features/Cooperative/CooperativeSettings/cooperativesettings";
import AddFarmPlot from "@/features/Cooperative/FarmerManagement/AddFarmPlot";


  export const cooperativeDashboardRoutes = [
  {
    id: 1,
    name: "Overview",
    path: "cooperative",
    element: Overview,
  },
    {
    id: 12,
    name: "How it works",
    path: "cooperative/how-it-works",
    element: HowItWorks,
  },
  //Cooperative Management
  {
    id: 2,
    name: "Cooperative Management",
    path: "cooperative/cooperative-management",
    element: CooperativeManagement,
  },
  // {
  //   id: 3,
  //   name: "Farmers By Cooperative",
  //   path: "cooperative/cooperative-management/farmers-by-cooperative",
  //   element: FarmersByCooperatives,
  // },
  {
    id: 2,
    name: "Add Farmer",
    path: "cooperative/cooperative-management/add-farmer",
    element: AddFarmer,
  },
  {
    id: 3,
    name: "Farmer Image",
    path: "cooperative/cooperative-management/capture-image/:userId",
    element: FarmerImage,
  },  
  {
    id: 4,
    name: "Farmer Coordinates",
    path: "cooperative/cooperative-management/capture-coordinates/:farmerId",
    element: AddFarmPlot
    //element: FarmerCoordinates,
  },
   {
    id: 5,
    name: "Farm Detail",
    path: "cooperative/cooperative-management/farm-detail",
    element: FarmDetail,
  },
  //Farm Visitation
  {

    id: 3,
    name: "Farm Visitation",
    path: "cooperative/farm-visitation",
    element: FarmVisitation,
  },
  {

    id: 4,
    name: "Log Visitation",
    path: "cooperative/farm-visitation/log-visitation",
    element: Logvisitation,
  },

  //Input Subscription
  {
    id: 4,
    name: "Input Subscription",
    path: "cooperative/input-subscription",
    element: InputSubscription,
  },
  {
    id: 5,
    name: "New Subscription",
    path: "cooperative/input-subscription/new-subscription",
    element: NewSubscription,
  },

  //Input Disbursement
  {
    id: 5,
    name: "Input Disbursement",
    path: "cooperative/input-distribution",
    element: InputDistribution,
  },  
  {
    id: 6,
    name: "Input Disbursement",
    path: "cooperative/input-distribution/disbursement",
    element: LogDisbursement,
  },

  {

    id: 6,
    name: "Farmer Transaction",
    path: "cooperative/transaction-management",
    element: CooperativeFarmers,
  },
  {

    id: 7,
    name: "View Transaction",
    path: "cooperative/transaction-management/view-transaction",
    element: ViewTransaction,
  }, 
  {
id:8,
name:"Log Transaction",
path: "cooperative/transaction-management/log-transaction",
element: AddTransaction
  } ,
//Repayment
  {
    id: 7,
    name: "Payment Management",
    path: "cooperative/payment-management",
    element: PaymentManagement,
  },

//settings
  // {
  //   id: 8,
  //   name: "Settings",
  //   path: "cooperative/settings",
  //   element: Settings,
  // },
    {
    id: 8,
    name: "Cooperative Settings",
    path: "cooperative/settings",
    element: CooperativeSettings,
  },
  {
     id:9,
    name: "Farmer Settings",
  path: "/cooperative/farmer-settings/:farmerId",
  element: FarmerSettings,
},

  {
    id: 9,
    name: "Settings",
    path: "cooperative/settings/farmer-profile",
    element: ProfileUpdate,
  },
  //Warehouse Management
  {
    id: 10,
    name: "Farm Coordinates Management",
    path: "cooperative/farmer-coordinate-management",
    element: FarmCoordinateManagement,
  },
  {
    id: 11,
    name: "View Warehouse Stock",
    path: "cooperative/farmer-coordinate-management/warehouse-stock",
    element: CooperativeWarehouseInventoryManagement,
  },

  {
    id: 12,
    name: "Confirm Input Delivery",
    path: "cooperative/farmer-coordinate-management/confirm-input-delivery",
    element: CooperativeConfirmStock,
  } ,
  {
    id: 13,
    name: "Bundles",
    path: "cooperative/farmer-coordinate-management/bundles",
    element: BundlesMgt,
  },
    {
    id: 14,
    name: "Credit Score",
    path: "cooperative/credit-score",
    element: CreditScore,
  },
  {

    id: 15,
    name: "M and E",
    path: "cooperative/m-and-e",
    element: CooperativeMonitoringAndEvaluation
   },
   {
    id: 16,
    name: "Monitoring and Evaluation",
    path: "cooperative/m-and-e/activities/:typeId/sub-activities",
    element: CooperativeMandESubActivities
   },
   {
    id: 17,
    name: "Monitoring and Evaluation",
    path: "cooperative/m-and-e/sub-activities/:typeId/sub/:subId/form",
    element: CooperativeMandETracker
   },
];
