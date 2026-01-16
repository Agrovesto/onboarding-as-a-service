import { Overview,  Notification, settings } from "@/features/Business";

import AgentManagement from "@/features/Business/AgentManagement";
import CooperativeAndFarmerManagement from "@/features/Business/CooperativeAndFarmerManagement";
import InputBundleManagement from "@/features/Business/InputBundleManagement";
import Report from "@/features/Business/Report";
import BundleDistribution from "@/features/Business/BundleDistribution";
import AddAgent from "@/features/Business/AgentManagement/AddAgent";
import AssignAgent from "@/features/Business/AgentManagement/AssignAgent";
import AddWarehouse from "@/features/Business/WarehouseManagement/AddWarehouse";
import WarehouseManagement from "@/features/Business/WarehouseManagement";
import AssignWarehouse from "@/features/Business/WarehouseManagement/AssignWarehouse";
import AddBundle from "@/features/Business/InputBundleManagement/AddBundle";
import BundlePackageDetails from "@/features/Business/InputBundleManagement/BundlePackageDetails";
import AddWarehouseInventory from "@/features/Business/WarehouseManagement/AddWarehouseInventory";

import WarehouseInventoryManagement from "@/features/Business/WarehouseManagement/WarehouseInventory";
import BundlePriceUpdate from "@/features/Business/InputBundleManagement/BundlePriceUpdate";
import FarmDetail from "@/features/Business/CooperativeAndFarmerManagement/FarmDetail";
import AssignCooperative from "@/features/Business/CooperativeAndFarmerManagement/AssignCooperative";
import VisitationManagement from "@/features/Business/FarmVisitationManagement";
import AddVisitationType from "@/features/Business/FarmVisitationManagement/AddVisitationType";
import VisitationLogsManagement from "@/features/Business/FarmVisitationManagement/VisitationLogs";
import VisitationLogsByType from "@/features/Business/FarmVisitationManagement/VisitationLogsByType";
import UserManagement from "@/features/Business/UserManagement";
import AddUser from "@/features/Business/UserManagement/AddUser";
import ShipStock from "@/features/Business/WarehouseManagement/ShipStock";
import AdminAddFarmer from "@/features/Business/CooperativeAndFarmerManagement/AddFarmer";
import AssignSupervisor from "@/features/Business/UserManagement/AssignSupervisor";
import HowItWorks from "@/features/Business/HowItWorks/howitworks";
import changepassword from "@/features/Business/changepassword";
import AddOrganization from "@/features/Business/Organization/AddOrganization";
import OrganizationManagement from "@/features/Business/Organization/Index";
import AgentFarmerList from "@/features/Business/AgentManagement/AgentFarmerList";
import CreditScore from "@/features/Business/CreditScore";
import TransactionManagement from "@/features/Business/PaymentManagement";
import FarmCoordinateManagement from "@/features/Business/FarmVisitationManagement/farmplotdetails";
import MonitoringAndEvaluation from "@/features/Business/MonitoringAndEvaluationManagement";
import SubActivityDetailPage from "@/features/Business/MonitoringAndEvaluationManagement/SubActivityDetailPage";
import FieldCollectionDefinition from "@/features/Business/MonitoringAndEvaluationManagement/FieldCollectionDefinition";
import AdminAddCooperative from "@/features/Business/CooperativeAndFarmerManagement/AddCooperative";
import wallet from "@/features/Business/BusinessSettings/walletconfig";
import inputconfig from "@/features/Business/BusinessSettings/inputconfig";
import CreateInputFinancingScheme from "@/features/Business/BusinessSettings/InputScheme/createinputscheme";
import profileconfig from "@/features/Business/BusinessSettings/profileconfig";
import SchemeList from "@/features/Business/BusinessSettings/InputScheme/schemeList";
import EditScheme from "@/features/Business/BusinessSettings/InputScheme/editScheme";
import SubscriptionList from "@/features/Business/SubscriptionManagement/subscriptions";
import FarmersList from "@/features/Business/CooperativeAndFarmerManagement/farmers";
import CooperativeFarmersSetting from "@/features/Business/CooperativeAndFarmerManagement/CooperativeFarmersettings";
import CooperativeList from "@/features/Business/CooperativeAndFarmerManagement/cooperatives";
import FarmersByCooperatives from "@/features/Business/CooperativeAndFarmerManagement/FarmersByCooperative";
import AllFarmPlots from "@/features/Business/CooperativeAndFarmerManagement/AllFarmPlots";
import CooperativeFarmPlots from "@/features/Business/CooperativeAndFarmerManagement/CooperativeFarmPlots";
import AddFarmPlot from "@/features/Business/CooperativeAndFarmerManagement/AddFarmPlot";
import UpdateProfile from "@/features/Business/BusinessSettings/profileform";

import WalletProvidersManagement from "@/features/Business/BusinessSettings/WalletProviderManagement/walletproviders";
import WalletProviderDetails from "@/features/Business/BusinessSettings/WalletProviderManagement/WalletProviderDetails";
import WalletProviderForm from "@/features/Business/BusinessSettings/WalletProviderManagement/WalletProviderForm";
import WalletProviderParameters from "@/features/Business/BusinessSettings/WalletProviderManagement/WalletProviderParameters";
import WalletProviderParameterForm from "@/features/Business/BusinessSettings/WalletProviderManagement/WalletProviderParameterForm";
export const businessDashboardRoutes = [
  {
    id: 1,
    name: "Overview",
    path: "business",
    element: Overview,
  },
   {
    id: 17,
    name: "Organization Management",
    path: "business/org",
    element: OrganizationManagement,
  },
  {
id:19,
name: "Wallet Provider Management",
path: "business/wallet-providers",
element: WalletProvidersManagement,
  },
  {
id:20,
name: "Wallet Provider Management",
path: "business/wallet-providers/create",
element: WalletProviderForm,
  },
    {
id:20,
name: "Wallet Provider Management",
path: "business/wallet-providers/:id",
element: WalletProviderDetails,
  },
    {
id:21,
name: "Wallet Provider Management",
path: "business/wallet-providers/:id/edit",
element: WalletProviderForm,
  },
      {
id:22,
name: "Wallet Provider Management",
path: "business/wallet-providers/:id/parameters",
element: WalletProviderParameters,
  },
      {
id:23,
name: "Wallet Provider Management",
path: "business/wallet-providers/:id/parameters/create",
element: WalletProviderParameterForm,
  },
      {
id:24,
name: "Wallet Provider Management",
path: "business/wallet-providers/:id/parameters/:paramId/edit",
element: WalletProviderParameterForm,
  },
{
    id: 18,
    name: "Add Organization",
    path: "business/org/add-organization",
    element: AddOrganization,
  },
   {
    id: 15,
    name: "How it works",
    path: "business/how-it-works",
    element: HowItWorks,
  },
     {
    id: 18,
    name: "Credit Score",
    path: "business/credit-score",
    element: CreditScore,
  },
  {
    id: 2,
    name: "Warehouse Management",
    path: "business/warehouse-management",
    element: WarehouseManagement,
  },
  {
    id: 3,
    name: "Add Warehouse",
    path: "business/warehouse-management/add-warehouse",
    element: AddWarehouse,
  },
  {
    id: 4,
    name: "Assign Warehouse",
    path: "business/warehouse-management/assign-warehouse",
    element: AssignWarehouse,
  },
  {
    id: 5,
    name: "Stock Warehouse",
    path: "business/warehouse-management/stockup-warehouse",
    element: AddWarehouseInventory,
  },//stockup-warehouse
  {
    id: 6,
    name: "View Warehouse Stock",
    path: "business/warehouse-management/warehouse-stock",
    element: WarehouseInventoryManagement,
  },//stockup-warehouse

  {
    id: 7,
    name: "Ship Input",
    path: "business/warehouse-management/ship-input",
    element: ShipStock,
  },//stockup-warehouse
  {
    id: 4,
    name: "Agent Management",
    path: "business/agent-management",
    element: AgentManagement,
   
  },
  {
    id: 4,
    name: "Add Agent",
    path: "business/agent-management/add-agent",
    element: AddAgent,
  },
  {
    id: 5,
    name: "Assign Agent",
    path: "business/agent-management/assign-agent",
    element: AssignAgent,
  },
  {
    id:6,
    name: "Farmers",
    path: "business/agent-management/farmer-list",
    element: AgentFarmerList
  },
  
  {
    id: 4,
    name: "Cooperative and Farmer Management",
    path: "business/cooperative-and-farmer-management",
    element: CooperativeAndFarmerManagement,
  },
   {
    id: 5,
    name: "Cooperative and Farmer Management",
    path: "business/cooperative-and-farmer-management/farmers",
    element: FarmersList,
  },
  {
    id: 6,
    name:"Add cooperative",
    path: "business/cooperative-and-farmer-management/add-cooperative",
    element: AdminAddCooperative
  },
  {
    id: 7,
    name:"Add Farmer",
    path:
    "business/cooperative-and-farmer-management/add-farmer/:cooperativeId",

    element: AdminAddFarmer
  },
   {
    id: 8,
    name:"Add Farmer",
    path:
    "business/cooperative-and-farmer-management/add-farmer",
   
    element: AdminAddFarmer
  },
  {
    id: 9,
    name: "Farm Detail",
    path: "business/cooperative-and-farmer-management/farm-detail",
    element: FarmDetail,
  },
  {
    id: 10,
    name: "Cooperative and Farmer Management",
    path: "business/cooperative-and-farmer-management/assignFarmer",
    element: AssignCooperative,
  },
   {
    id: 11,
    name: "Cooperative and Farmer Management",
    path: "business/cooperative-and-farmer-management/cooperatives",
    element: CooperativeList,
  },
    {
    id: 12,
    name: "Cooperative and Farmer Management",
    path: "business/cooperative-and-farmer-management/farmer-settings/:cooperativeId",
    element: CooperativeFarmersSetting
  },
   {
    id: 13,
    name:"Cooperative Farmer",
    path: "business/cooperative-and-farmer-management/farmers/:cooperativeId",
    element: FarmersByCooperatives
  },
  {
    id: 14,
    name:"Cooperative Farm Plots",
    path:"business/cooperative-and-farmer-management/farm-plots",
    element:AllFarmPlots
  },
  {
    id: 15,
    name:"Cooperative Farm Plots",
    path:"business/cooperative-and-farmer-management/farm-plots/:cooperativeId",
    element:CooperativeFarmPlots
  },
  {
    id: 16,
    name:"Cooperative Farm Plots",
    path:"business/cooperative-and-farmer-management/add-farm-plot",
    element:AddFarmPlot
  },
  {
    id: 17,
    name:"Cooperative Farm Plots",
    path:"business/cooperative-and-farmer-management/add-farm-plot/:cooperativeId",
    element:AddFarmPlot
  },
{
id: 5,
name: "Farm Visitation Management",
path: "business/farm-visitation-management",
element: VisitationManagement
},
{
  id: 6,
  name: "Add Farm Visitation Type",
  path: "business/farm-visitation-management/add-visitation-type",
  element: AddVisitationType
  },//
  {
    id: 7,
    name: "Visitation Logs",
    path: "business/farm-visitation-management/visitation-logs",
    element: VisitationLogsManagement
    },
    {
      id: 8,
      name: "Visitation Logs by type",
      path: "business/farm-visitation-management/visitation-logs-by-type",
      element: VisitationLogsByType
      },
 {
      id: 8,
      name: "Farm Coordinates",
      path: "business/farm-visitation-management/coordinates",
      element: FarmCoordinateManagement
      },
      
  {
    id: 6,
    name: "Bundle Management",
    path: "business/input-bundle-management",
    element: InputBundleManagement,
  },
  {
    id: 7,
    name: "Add Bundle",
    path: "business/input-bundle-management/add-bundle",
    element: AddBundle,
  },
  {
    id: 8,
    name: "Bundle Package",
    path: "business/input-bundle-management/bundle-package",
    element: BundlePackageDetails,
  },
  {
    id: 9,
    name: "Bundle Price Update",
    path: "business/input-bundle-management/equity-price",
    element: BundlePriceUpdate,
  },
  {
    id: 7,
    name: "Bundle Distribution",
    path: "business/bundle-distribution",
    element: BundleDistribution,
  },

  // {
  //   id: 8,
  //   name: "Subscription Management",
  //   path: "business/subscription-management",
  //   element: SubscriptionManagement,
  // },
{
  id: 8,
  name: "Input Subscription Management",
  path: "business/subscriptions",
  element: SubscriptionList
}
,


  {
    id: 10,
    name: "Report and Analytics",
    path: "business/report-and-analytics",
    element: Report,
  },

  {
    id: 11,
    name: "Notification",
    path: "business/notification",
    element: Notification,
  },
  {
    id: 12,
    name: "User Management",
    path: "business/user-management",
    element: UserManagement,
  },
  {
    id: 13,
    name: "Add User",
    path: "business/user-management/add-staff",
    element: AddUser,
  },
  {
    id: 14,
    name: "Assign Supervisor",
    path: "business/user-management/assign-supervisor-agent",
    element: AssignSupervisor,
  },
  {
    id: 14,
    name: "Settings",
    path: "business/settings",
    element: settings,
  },
{
    id: 15,
    name: "Change Password",
    path: "business/settings/profile/change-password",
    element: changepassword,
  },
  {
    id: 16,
    name: "Wallet Config",
    path: "business/settings/wallet",
    element: wallet,
  },
  {
    id: 17,
    name: "Input Config",
    path: "business/settings/input-config",
    element: inputconfig,
  },
  {
id: 18,
name: "Input Financing Scheme",
path: "business/settings/input-config/create-input-scheme",
element: CreateInputFinancingScheme
  },
  {
id:19,
name: "Input Financing Scheme",
path: "business/settings/input-config/input-scheme",
element: SchemeList
  },
    {
id: 20,
name: "Input Financing Scheme",
path: "business/settings/input-config/edit-input-scheme/:id",
element: EditScheme
  },
  {
    id: 21,
    name: "Profile",
    path: "business/settings/profile",
    element: profileconfig,
  },
  {
id:22,
name: "update profile",
path: "business/settings/profile/update-profile",
element: UpdateProfile,
  },
   {

    id: 16,
    name: "View Transaction",
    path: "business/transaction-management",
    element: TransactionManagement
   }
   ,
   {

    id: 17,
    name: "M and E",
    path: "business/m-and-e",
    element: MonitoringAndEvaluation
   }
   ,
   {
    id: 18,
    name: "Monitoring and Evaluation",
    path: "business/m-and-e/sub-activities/:subId",
    element: SubActivityDetailPage
   },
   //
 {
    id: 19,
    name: "Monitoring and Evaluation",
    path: "business/m-and-e/field-definition/:subId",
    element: FieldCollectionDefinition
   },
];
        