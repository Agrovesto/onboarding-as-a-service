import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Input } from "@headlessui/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { selectBusinessName } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { sharedApis } from "@/services/shared";
import { useEffect, useState } from "react";
import WithdrawModal from "@/components/ui/withdrawalModal";
import { selectOrganizations } from "@/states/slices/authReducer";

//import { useNavigate } from "react-router-dom";
type Transaction = {
  cropSold: string;
  totalPriceSold: number;
  transactionActualDate: string;
};
type TopCrops = {
  crop: string;
  price: number;
  quantityBrought: number;
  quantitySold: number;
};
type SalesPerformance = {
  crop: string;
  date: string;
  totalQuantity: number;
  totalSales: number;
};
type DashboardSummary = {
  transactions: Transaction[];
  salesPerformance: SalesPerformance[];
  topCrops: TopCrops[];
  totalTransactions: number;
  totalIncome: number;
};
type DateRangeOption = "Today" | "This Week" | "This Month" | "This Year";

const getDateRange = (range: DateRangeOption) => {
  const now = new Date();
  const endDate = now.toISOString();
  let startDate: string;

  switch (range) {
    case "Today":
      startDate = new Date(now.setHours(0, 0, 0, 0)).toISOString();
      break;
    case "This Week": {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      startDate = startOfWeek.toISOString();
      break;
    }
    case "This Month":
      startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      break;
    case "This Year":
      startDate = new Date(now.getFullYear(), 0, 1).toISOString();
      break;
    default:
      startDate = "";
  }

  return { startDate, endDate };
};

const FarmerDashboard = () => {
  const businessName = useSelector(selectBusinessName);
  const organizations = useSelector(selectOrganizations);
  //  const navigate = useNavigate();
  const [accountDetails, setAccountDetails] = useState<any>(null);
  const [dashboardSummary, setDashboardSummary] =
    useState<DashboardSummary | null>(null);
  const [salesPerformance, setSalesPerformance] = useState<SalesPerformance[]>(
    []
  );
  const [processedSalesData, setProcessedSalesData] = useState<any[]>([]);
  const [dateRange, setDateRange] = useState<DateRangeOption>("This Year");

  const summary = async (range: DateRangeOption) => {
    try {
      const { startDate, endDate } = getDateRange(range);
      const params = {
        businessCode: import.meta.env.VITE_BSCD,
        userId: "",
        startDate,
        endDate,
      };
      const response = await sharedApis.farmerDashboard(params);
      setDashboardSummary(response.data);
      setSalesPerformance(response.data.salesPerformance || []);
    } catch (error) {
      console.error("Error fetching summary:", error);
    }
  };

  useEffect(() => {
    summary(dateRange);
  }, [dateRange]);

  useEffect(() => {
    const groupedData: Record<string, number> = {};
    salesPerformance.forEach((item) => {
      const date = new Date(item.date);
      let key = "";
      if (dateRange === "This Year")
        key = date.toLocaleString("default", { month: "short" });
      else if (dateRange === "This Month")
        key = `Week ${Math.ceil(date.getDate() / 7)}`;
      else if (dateRange === "This Week")
        key = date.toLocaleDateString("en-US", { weekday: "short" });
      else key = date.toLocaleDateString();

      groupedData[key] = (groupedData[key] || 0) + item.totalSales;
    });

    const processed = Object.entries(groupedData).map(([key, value]) => ({
      date: key,
      totalSales: value,
    }));
    setProcessedSalesData(processed);
  }, [salesPerformance, dateRange]);

  const getUserWallet = async () => {
    try {
      const params = {
        env: import.meta.env.VITE_ENV,
        userId: "",
        businessCode: import.meta.env.VITE_BSCD,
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

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <header className="flex flex-col sm:flex-row justify-between items-center p-6 bg-white shadow-sm rounded-md mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Welcome back, <span className="text-green-600">Farmer</span> 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Track your performance, income, and sales trends
          </p>
        </div>
        <div className="flex items-center gap-3 mt-4 sm:mt-0">
          <Input
            placeholder={`Search anything in ${businessName}`}
            className="w-64 border rounded-lg px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-green-400 transition"
          />
          <WithdrawModal availableBalance={accountDetails?.availableBalance} />
        </div>
      </header>

      {/* Organizations */}
      {organizations && organizations.length > 0 && (
        <div className="mx-6 mb-6 bg-white rounded-lg shadow-sm p-4">
          <h2 className="text-lg font-semibold mb-2">View Organizations</h2>
          {/* redirect to org management page */}
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-6 mb-6">
        {[
          {
            title: "Wallet Balance",
            value: accountDetails?.availableBalance ?? 0,
            color: "text-green-600",
          },
          {
            title: "Total Income",
            value: dashboardSummary?.totalIncome ?? 0,
            color: "text-blue-600",
          },
          {
            title: "Transactions",
            value: dashboardSummary?.totalTransactions ?? 0,
            color: "text-purple-600",
          },
          { title: "Input Value", value: 0, color: "text-orange-600" },
        ].map((item, i) => (
          <Card
            key={i}
            className="transition-all hover:shadow-md border-t-4 border-green-500 rounded-lg"
          >
            <CardHeader>
              <CardTitle className="text-gray-700 text-sm font-semibold">
                {item.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${item.color}`}>
                {item.value.toLocaleString("en-NG", {
                  style: "currency",
                  currency: "NGN",
                })}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Compared to last period
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex justify-between items-center px-6 mb-4">
        <div className="flex items-center gap-2">
          <label
            htmlFor="dateRange"
            className="text-sm font-medium text-gray-600"
          >
            Filter:
          </label>
          <select
            id="dateRange"
            className="border rounded-lg px-3 py-1.5 text-sm shadow-sm focus:ring-2 focus:ring-green-400"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangeOption)}
          >
            <option>Today</option>
            <option>This Week</option>
            <option>This Month</option>
            <option>This Year</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sortBy" className="text-sm font-medium text-gray-600">
            Sort by:
          </label>
          <select
            id="sortBy"
            className="border rounded-lg px-3 py-1.5 text-sm shadow-sm focus:ring-2 focus:ring-green-400"
          >
            <option>Most Recent</option>
            <option>Highest Earning</option>
            <option>Lowest Sales</option>
          </select>
        </div>
      </div>

      {/* Graph + Transactions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 px-6 mb-6">
        {/* Transactions */}
        <Card className="rounded-lg shadow-sm hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-gray-700">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {dashboardSummary?.transactions?.length ? (
              dashboardSummary.transactions.map((tx, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center border-b py-2 hover:bg-gray-50 rounded"
                >
                  <span className="font-medium">{tx.cropSold}</span>
                  <span className="text-green-600 font-semibold">
                    {tx.totalPriceSold.toLocaleString("en-NG", {
                      style: "currency",
                      currency: "NGN",
                    })}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(tx.transactionActualDate).toLocaleDateString()}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">
                No transactions found for this range.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Sales Chart */}
        <Card className="rounded-lg shadow-sm hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="text-gray-700">Sales Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] bg-white rounded-lg border p-2">
              {processedSalesData.length === 0 ? (
                <p className="text-center text-sm text-gray-500 mt-12">
                  No sales data available
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={processedSalesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="totalSales"
                      stroke="#16a34a"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Selling Produce */}
      <div className="px-6 pb-8">
        <Card className="rounded-lg shadow-sm hover:shadow-md transition">
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              <span>Your Top Selling Produce</span>
              <span className="text-sm text-green-600 cursor-pointer hover:underline">
                See Details →
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardSummary?.topCrops?.length ? (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-gray-100 text-gray-600">
                    <th className="p-2">Product</th>
                    <th className="p-2">Price</th>
                    <th className="p-2">Qty Bought</th>
                    <th className="p-2">Qty Sold</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardSummary.topCrops.map((item, idx) => (
                    <tr
                      key={idx}
                      className="border-b hover:bg-gray-50 transition"
                    >
                      <td className="p-2 font-medium">{item.crop}</td>
                      <td className="p-2">
                        {item.price.toLocaleString("en-NG", {
                          style: "currency",
                          currency: "NGN",
                        })}
                      </td>
                      <td className="p-2">{item.quantityBrought}</td>
                      <td className="p-2">{item.quantitySold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-gray-500">
                No top selling crops found.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FarmerDashboard;
