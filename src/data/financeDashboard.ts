
import WarehouseManagement from "@/features/Finance/WarehouseManagement";
import AgentManagement from "@/features/Finance/AgentManagement";
import CooperativeAndFarmerManagement from "@/features/Finance/CooperativeAndFarmerManagement";
import FarmDetail from "@/features/Finance/CooperativeAndFarmerManagement/FarmDetail";
import InputBundleManagement from "@/features/Finance/InputBundleManagement";
import BundlePackageDetails from "@/features/Finance/InputBundleManagement/BundlePackageDetails";
import BundleDistribution from "@/features/Finance/BundleDistribution";
import SubscriptionManagement from "@/features/Finance/SubscriptionManagement";
import { Overview } from "@/features/Finance";
import WarehouseInventoryManagement from "@/features/Finance/WarehouseManagement/WarehouseInventory";
import BundlePriceUpdate from "@/features/Finance/InputBundleManagement/BundlePriceUpdate";
import changepassword from "@/features/Finance/changepassword";
  export const financeRoutes = [
   {
    id: 1,
    name: "Overview",
    path: "finance",
    element: Overview,
  },
  
  {
    id: 2,
    name: "Warehouse Management",
    path: "finance/warehouse-management",
    element: WarehouseManagement,
  },
 {
    id: 3,
    name: "View Warehouse Stock",
    path: "finance/warehouse-management/warehouse-stock",
    element: WarehouseInventoryManagement,
  },//stockup-warehouse

  {
    id: 4,
    name: "Agent Management",
    path: "finance/agent-management",
    element: AgentManagement,
   
  },

 
  
  {
    id: 4,
    name: "Cooperative and Farmer Management",
    path: "finance/cooperative-and-farmer-management",
    element: CooperativeAndFarmerManagement,
  },
 
  {
    id: 5,
    name: "Farm Detail",
    path: "finance/cooperative-and-farmer-management/farm-detail",
    element: FarmDetail,
  },


  {
    id: 6,
    name: "Bundle Management",
    path: "finance/input-bundle-management",
    element: InputBundleManagement,
  },
 
  {
    id: 8,
    name: "Bundle Package",
    path: "finance/input-bundle-management/bundle-package",
    element: BundlePackageDetails,
  },
    {
    id: 9,
    name: "Bundle Price Update",
    path: "finance/input-bundle-management/equity-price",
    element: BundlePriceUpdate,
  },

  {
    id: 7,
    name: "Bundle Distribution",
    path: "finance/bundle-distribution",
    element: BundleDistribution,
  },

  {
    id: 8,
    name: "Subscription Management",
    path: "finance/subscription-management",
    element: SubscriptionManagement,
  },

 
 
  {
    id: 14,
    name: "Settings",
    path: "finance/settings",
    element: changepassword,
  },

];
