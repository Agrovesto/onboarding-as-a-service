
import Notification from "@/features/Agent/notification";
import FarmerDashboard from "@/features/Farmer/overview";
import FarmerTransactions from "@/features/Farmer/TransactionManagement";
import RecordTransaction from "@/features/Farmer/TransactionManagement/recordtransaction";
import InputRequests from "@/features/Farmer/InputSubscription";
import Subscribe from "@/features/Farmer/InputSubscription/subscribe";
import FarmerProfile from "@/features/Farmer/Settings/profile";
import PasswordSettings from "@/features/Farmer/Settings/passwordsettings";
import ProduceList from "@/features/Farmer/Produce";
import AddProduce from "@/features/Farmer/Produce/addproduce";
import FarmVisitation from "@/features/Farmer/FarmVisitation";
import Logvisitation from "@/features/Farmer/FarmVisitation/logvisitation";
//import FarmerCoordinates from "@/features/Farmer/FarmVisitation/farmCoordinate";
import FarmerImage from "@/features/Farmer/FarmVisitation/farmerImage";
import CreditScore from "@/features/Farmer/CreditScore";
import FarmerSettings from "@/features/Farmer/Settings";
import AddFarmPlot from "@/features/Farmer/FarmVisitation/AddFarmPlot";

  export const farmerDashboardRoutes = [
  {
    id: 1,
    name: "Overview",
    path: "farmer",
    element: FarmerDashboard,
  },
    //Farm Visitation
  {

    id: 2,
    name: "Farm Visitation",
    path: "farmer/farm-visitation",
    element: FarmVisitation,
  },
  {

    id: 3,
    name: "Log Visitation",
    path: "farmer/farm-visitation/log-visitation",
    element: Logvisitation,
  },
    {
    id: 4,
    name: "Farmer Image",
    path: "farmer/farm-visitation/capture-image",
    element: FarmerImage,
  },  
  {
    id: 5,
    name: "Farmer Coordinates",
    path: "farmer/farm-visitation/capture-coordinates",
    element: AddFarmPlot//FarmerCoordinates,
  },
  {
    id: 4,
    name: "Transactions",
    path: "farmer/market-record",
    element: FarmerTransactions,
  },
  {
    id: 4,
    name: "Record Transaction",
    path: "farmer/record-transaction",
    element: RecordTransaction,
  },

  {
    id: 5,
    name: "Input Request",
    path: "farmer/input-request",
    element: InputRequests,
  },
  {
    id: 5,
    name: "Subscribe",
    path: "farmer/request-input",
    element: Subscribe,
  },
  {
    id: 6,
    name: "Sell On Agrovesto",
    path: "farmer/sell",
    element: ProduceList,
  },
  {
    id: 6,
    name: "Sell On Agrovesto",
    path: "farmer/add-produce",
    element: AddProduce,
  },

  {
    id: 7,
    name: "Profile",
    path: "farmer/profile",
    element: FarmerProfile,
  },
  {
    id: 7,
    name: "Settings",
    path: "farmer/settings",
    element: FarmerSettings,
  },
  {
    id: 8,
    name: "Change Password",
    path: "farmer/settings/change-password",
    element: PasswordSettings,
  },
  {
    id: 8,
    name: "Notification",
    path: "farmer/notification",
    element: Notification,
  },
  {
    id: 9,
    name: "Credit Score",
    path: "farmer/credit-score",
    element: CreditScore,
  },
];
