/* eslint-disable @typescript-eslint/no-explicit-any */
import { Wallet, TrendingUp, Receipt, Package } from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

import StatCard from "@/components/dashboard/StatCard";
import WelcomeSection from "@/components/dashboard/WelcomeSection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import WithdrawModal from "@/components/ui/withdrawalModal";
import { sharedApis } from "@/services/shared";
import { selectOrganizations, selectUser } from "@/states/slices/authReducer";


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
  const organizations = useSelector(selectOrganizations);
  const user = useSelector(selectUser);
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
   void getUserWallet();
  }, []);

  return (
    <div className="w-full  mx-auto">
      {/* Welcome Section */}
      <WelcomeSection
        userName={user?.name ?? "Farmer"}
        subtitle="Track your performance, income, and sales trends"
        actionButtonText="Withdraw"
        onActionClick={() => {
          // WithdrawModal will be handled separately
        }}
      />

      {/* Withdraw Modal Button */}
      <div className="mb-6 flex justify-end">
        <WithdrawModal availableBalance={accountDetails?.availableBalance} />
      </div>

      {/* Organizations */}
      {organizations && organizations.length > 0 && (
        <div className="mb-6 bg-white rounded-lg shadow-sm p-4">
          <h2 className="text-lg font-semibold mb-2">View Organizations</h2>
          {/* redirect to org management page */}
        </div>
      )}

      {/* Stat Cards */}
      <div className="flex flex-wrap gap-[7.33px] mb-6 justify-center lg:justify-start">
        <StatCard
          title="Wallet Balance"
          value={accountDetails?.availableBalance?.toLocaleString("en-NG", {
            style: "currency",
            currency: "NGN",
          }) || "₦0"}
          icon={<Wallet className="w-4 h-4 text-[#686868]" />}
        />
        <StatCard
          title="Total Income"
          value={dashboardSummary?.totalIncome.toLocaleString("en-NG", {
            style: "currency",
            currency: "NGN",
          }) || "₦0"}
          icon={<TrendingUp className="w-4 h-4 text-[#686868]" />}
        />
        <StatCard
          title="Transactions"
          value={dashboardSummary?.totalTransactions ?? 0}
          icon={<Receipt className="w-4 h-4 text-[#686868]" />}
        />
        <StatCard
          title="Input Value"
          value="₦0"
          icon={<Package className="w-4 h-4 text-[#686868]" />}
        />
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
            {dashboardSummary?.transactions.length ? (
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
            {dashboardSummary?.topCrops.length ? (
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
