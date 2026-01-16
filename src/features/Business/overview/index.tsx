/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useState } from "react";
import { WarehouseIcon, CableCar, UserIcon, Wallet2Icon } from "lucide-react";
import overviewApis from "@/services/admin/overview/overviewApis";
import { InputTransitTracker, OverviewSummary, WarehouseData, WarehouseStock } from "@/services/admin/overview/types";
import { Button } from "@/components/ui/button";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode, selectBusinessName } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
//import WithdrawModal from "@/components/ui/withdrawalModal";
import { sharedApis } from "@/services/shared";
import WithdrawModal from "@/components/ui/withdrawalModal";

const Overview = () => {
  const navigate = useNavigate();

  // Default summary values to avoid undefined
  const [summaries, setSummary] = useState<OverviewSummary>({
    totalCooperative: 0,
    totalFarmer: 0,
    totalAgents: 0,
    totalWarehouse: 0,
    totalInputs: 0,
    totalMappedFarms:0,
    
    percentageFarmerPerformance: 0,
    percentageCooperativePerformance: 0,
    percentageAgentPerformance: 0,
    percentageWarehousePerformance: 0
  });
  const [logisticsData, setLogisticsData] = useState<InputTransitTracker[]>([]);
  const [subscribers, setSubscribers] = useState<{ name: string; value: any }[]>([]);
  const [warehouseStockData, setWarehouseStockData] = useState<WarehouseStock[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");
  const [warehouses, setWarehouses] = useState<WarehouseData[]>([]);
  const [bundleSubscriptionData, setBundleSubscriptionData] = useState<{ name: string; value: any }[]>([]);
  const businessName = useSelector(selectBusinessName);
  const hasNonZeroStock = warehouseStockData.some(item => item.value > 0);
  const zeroStockItems = warehouseStockData.filter(item => item.value === 0);
  const nonZeroStockItems = warehouseStockData.filter(item => item.value > 0);
  const [accountDetails, setAccountDetails] = useState<any>(null);
  const businessCode = useSelector(selectBusinessCode);
    const getUserWallet = async () => {
      try {
    const params = {
          
          env: import.meta.env.VITE_ENV,
          userId : '',
          businessCode: businessCode
        };
        const response = await sharedApis.getUserWallet(params);
        
        setAccountDetails(response.data.data);
         } catch (error) {
        console.error("Error fetching account details:", error);
      }
    };
  
    useEffect(() => {
      getUserWallet();
    }, []);

  const getSummary = async () => {
    try {
      const response = await overviewApis.getOverviewSummary({businessCode});
      if (response?.data) setSummary(response.data);
    } catch (err) {
      console.error("Error fetching summary:", err);
    }
  };

  useEffect(() => {
    getSummary();
  }, []);

  useEffect(() => {
    const getSubscriptionSummary = async () => {
      try {
        const response = await overviewApis.getSubscriberSummary({businessCode});
        setSubscribers(response?.data || []);
      } catch (error) {
        console.error("Error fetching subscription data:", error);
      }
    };

    const getLogisticsData = async () => {
      try {
        const response = await overviewApis.getWarehouseLogisticTracker({businessCode});
        setLogisticsData(response?.data || []);
      } catch (error) {
        console.error("Error fetching logistics data:", error);
      }
    };

    const getWarehouseStockData = async () => {
      try {
        const response = await overviewApis.getWarehouseStockData({businessCode});
        const data = response?.data || [];
        setWarehouses(data);
        if (data.length > 0) {
          const first = data[0];
          setSelectedWarehouse(first.warehouseName);
          setWarehouseStockData(
            first.stockSummary?.length > 0
              ? first.stockSummary.map(item => ({ name: item.name, value: item.value, initialStockUp: item.initialStockUp }))
              : []
          );
        }
      } catch (error) {
        console.error("Error fetching warehouse data:", error);
      }
    };

    const getBundleSubscriptionAnalysis = async () => {
      try {
        const response = await overviewApis.getBundleSubscription({businessCode});
        const list = response?.data || [];
        setBundleSubscriptionData(
          Array.isArray(list)
            ? list.map(item => ({ name: item.name, value: item.value }))
            : []
        );
      } catch (error) {
        console.error("Error fetching subscription data:", error);
      }
    };

    getSubscriptionSummary();
    getLogisticsData();
    getWarehouseStockData();
    getBundleSubscriptionAnalysis();
  }, []);

  const handleWarehouseChange = (warehouseName: string) => {
    const selected = warehouses.find(w => w.warehouseName === warehouseName);
    setSelectedWarehouse(warehouseName);
    setWarehouseStockData(
      Array.isArray(selected?.stockSummary) && selected.stockSummary.length > 0
        ? selected.stockSummary.map(item =>
          ({ name: item.name, value: item.value, initialStockUp: item.initialStockUp }))
        : []
    );

  };

  const COLORS = ["#08AC5C", "#FFD700", "#8B4513"];

  const distributionInsightData = [
    { month: "Jan", value: 200 },
    // ... other months
    { month: "Dec", value: 1300 },
  ];

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold mb-4 md:mb-0">Dashboard</h1>
        <input
          type="text"
          placeholder={`Search anything in ${businessName || "Business"}`}
          className="border p-2 rounded-md w-full md:w-auto"
        />
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
         <div className="bg-white p-4 rounded-lg shadow flex items-center gap-4">
          <Wallet2Icon className="text-3xl text-green-500" />
          <div>
            <p className="text-gray-500">Wallet Balance</p>
            <p className="text-xl font-semibold">{(accountDetails?.availableBalance ?? 0).toLocaleString("en-NG", {
                  style: "currency",
                  currency: "NGN",
                })}</p>
                <WithdrawModal availableBalance={accountDetails?.availableBalance} /> 
        
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow flex items-center gap-4">
          <WarehouseIcon className="text-3xl text-green-500" />
          <div>
            <p className="text-gray-500">Total Cooperative Created</p>
            <p className="text-xl font-semibold">{summaries.totalCooperative || 0}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow flex items-center gap-4">
          <UserIcon className="text-3xl text-blue-500" />
          <div>
            <p className="text-gray-500">Total Registered Farmer</p>
            <p className="text-xl font-semibold">{summaries.totalFarmer || 0}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow flex items-center gap-4">
          <CableCar className="text-3xl text-red-500" />
          <div>
            <p className="text-gray-500">Active Agents</p>
            <p className="text-xl font-semibold">{summaries.totalAgents || 0}</p>
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
           
        <Button
          className="bg-green-500 text-white"
          onClick={() => navigate("warehouse-management/add-warehouse")}
        >
          Add New Warehouse
        </Button>
        <Button
          className="bg-gray-500 text-white"
          onClick={() => navigate("agent-management/add-agent")}
        >
          Assign Agent to Location
        </Button>
        <Button
          className="bg-yellow-500 text-white"
          onClick={() => navigate("input-bundle-management")}
        >
          Manage Input Bundle
        </Button>
      </div>

      {/* First Row: Logistics Tracker & Pie Chart */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6">
        {/* Logistics Tracker */}
        <div className="col-span-8 bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Logistics Tracker</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-200">
                  <th className="border border-gray-300 p-2">Tracking ID</th>
                  <th className="border border-gray-300 p-2">Product</th>
                  <th className="border border-gray-300 p-2">Quantity</th>
                  <th className="border border-gray-300 p-2">Status</th>
                  <th className="border border-gray-300 p-2">To</th>
                  <th className="border border-gray-300 p-2">Date Shipped</th>
                  <th className="border border-gray-300 p-2">Date Received</th>
                </tr>
              </thead>
              <tbody>
                {logisticsData.length > 0 ? (
                  logisticsData.map(item => (
                    <tr key={item.trackingId} className="text-center">
                      <td className="border border-gray-300 p-2">{item.trackingId}</td>
                      <td className="border border-gray-300 p-2">{item.inputName}</td>
                      <td className="border border-gray-300 p-2">{item.quantityLoaded}</td>
                      <td className={
                        `border border-gray-300 p-2 font-semibold ${item.transitStatus === "Received"
                          ? "text-green-500"
                          : "text-orange-500"
                        }`
                      }>
                        {item.transitStatus || "-"}
                      </td>
                      <td className="border border-gray-300 p-2">{item.deliveryLocation || "-"}</td>
                      <td className="border border-gray-300 p-2">
                        {item.dateShipped
                          ? new Date(item.dateShipped).toLocaleString()
                          : "-"}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {item.dateReceived
                          ? new Date(item.dateReceived).toLocaleString()
                          : "Pending"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="text-center p-4">
                      No logistics data available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Subscriber Pie */}
        <div className="col-span-4 bg-white p-6 rounded-lg shadow flex flex-col justify-center items-center">
          {subscribers.length > 0 ? (
            <PieChart width={300} height={300}>
              <Pie
                data={subscribers}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                label
              >
                {subscribers.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          ) : (
            <div className="text-center text-gray-600 space-y-2">
              <p className="text-lg font-medium">📊 No subscriber data to chart</p>
              <p className="text-sm">
                You don't have any subscriber activity yet. Once subscribers start engaging,
                their data will be displayed here.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Second Row: Charts */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">

        {/* Bundle Bar Chart */}
        <div className="col-span-4 bg-white p-6 rounded-lg shadow flex flex-col justify-center items-center">
          {bundleSubscriptionData.length > 0 ? (
            <BarChart width={300} height={250} data={bundleSubscriptionData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" />
            </BarChart>
          ) : (
            <div className="text-center text-gray-600 space-y-2">
              <p className="text-lg font-medium">📦 No bundle subscription data</p>
              <p className="text-sm">
                You currently have no bundles available for subscription.
                <br />
                <span className="font-semibold">Create a bundle</span> to allow users to subscribe.
              </p>
            </div>
          )}
        </div>


        {/* Warehouse Stock Pie */}
        <div className="col-span-4 bg-white p-6 rounded-lg shadow flex flex-col items-center">
          <h2 className="text-lg font-semibold mb-4">Warehouse Inventory Data</h2>
          <div className="space-y-4">
            <select
              className="mb-4 p-2 border rounded-md"
              value={selectedWarehouse}
              onChange={(e) => handleWarehouseChange(e.target.value)}
            >
              {warehouses.map((warehouse, index) => (
                <option key={index} value={warehouse.warehouseName}>
                  {warehouse.warehouseName}
                </option>
              ))}
            </select>

            {hasNonZeroStock ? (
              <div className="flex justify-center items-center w-full h-[350px]">
                <PieChart width={300} height={300}>
                  <Pie
                    data={nonZeroStockItems}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label
                  >
                    {nonZeroStockItems.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </div>
            ) : (
              <p className="text-center text-gray-500">No stock available to chart.</p>
            )}

            {zeroStockItems.length > 0 && (
              <div className="mt-4 space-y-2">
                {zeroStockItems.map((item, index) => (
                  <p
                    key={index}
                    className="text-sm text-yellow-700 bg-yellow-100 px-3 py-2 rounded-md"
                  >
                    🚚 <strong>{item.name}</strong> has been added but yet to be shipped/delivered. Value to stock-up:{" "}
                    <strong>{item.initialStockUp}</strong> units.
                  </p>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Distribution Line Chart */}
        <div className="col-span-4 bg-white p-6 rounded-lg shadow flex justify-center items-center">
          <LineChart width={300} height={250} data={distributionInsightData}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="value" strokeWidth={2} />
          </LineChart>
        </div>
      </div>
    </div>
  );
};

export default Overview;
