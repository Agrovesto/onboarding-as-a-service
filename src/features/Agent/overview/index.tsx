import { useEffect, useState } from "react";
import {
  Award,
  FileText,
  PlusCircle,
  Truck,
  UserPlus2Icon,
} from "lucide-react";
import {
  OverviewSummary,
  WarehouseData,
  WarehouseStock,
} from "@/services/admin/overview/types";
import { agentApis } from "@/services/admin/agents/agentApis";
import { useSelector } from "react-redux";
import {
  selectBusinessCode,
  selectBusinessName,
} from "@/states/slices/businessReducer";
import { useNavigate } from "react-router-dom";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";
import { VisitationLog } from "@/services/admin/farmvisitation/types";
import moment from "moment";
import { agentManagementApis } from "@/services/agent";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

/* ---------------- TYPES ---------------- */
// interface LeaderboardItem {
//   name: string;
//   points: number;
//   rank: number;
// }

// interface PerformanceTrend {
//   week: string;
//   points: number;
// }

/* ---------------- MAIN COMPONENT ---------------- */
const Overview = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const businessName = useSelector(selectBusinessName);

  const [summaries, setSummary] = useState<OverviewSummary>(
    {} as OverviewSummary
  );
  const [warehouses, setWarehouses] = useState<WarehouseData[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  const [warehouseStockData, setWarehouseStockData] = useState<
    WarehouseStock[]
  >([]);
  const [visitationLogs, setLogs] = useState<VisitationLog[]>([]);
  // const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  //const [trendData, setTrendData] = useState<PerformanceTrend[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const COLORS = ["#08AC5C", "#FFD700", "#8B4513"];

  /* ---------------- DATA FETCHING ---------------- */
  const getSummary = async () => {
    try {
      const res = await agentApis.getOverviewSummary({ businessCode });
      setSummary(res.data ?? {});
    } catch (err) {
      console.error("Error fetching summary:", err);
    }
  };

  const getLogs = async () => {
    try {
      const res = await farmvisitationApis.getVisitationLogByAgent({
        businessCode,
      });
      setLogs(res.data?.slice(0, 4) ?? []);
    } finally {
      setIsLoading(false);
    }
  };

  const getWarehouseStockData = async () => {
    try {
      const params = { businessCode };
      const response = await agentManagementApis.getWarehouseStockData(params);
      const warehouseList = response?.data ?? [];
      setWarehouses(warehouseList);
      if (warehouseList.length > 0) {
        const firstWarehouse = warehouseList[0];
        setSelectedWarehouse(firstWarehouse.warehouseName);
        setWarehouseStockData(
          firstWarehouse?.stockSummary?.length > 0
            ? firstWarehouse.stockSummary.map((item) => ({
                name: item.name,
                value: item.value,
                initialStockUp: item.value,
              }))
            : []
        );
      } else {
        setSelectedWarehouse("");
        setWarehouseStockData([]);
      }
    } catch (error) {
      console.error("Error fetching warehouse data:", error);
      setWarehouses([]);
      setWarehouseStockData([]);
    }
  };

  // const getLeaderboard = async () => {
  //   try {
  //     const res = await agentApis.getLeaderboard({ businessCode });
  //     setLeaderboard(res.data ?? []);
  //   } catch {
  //     setLeaderboard([
  //       { name: "Agent A", points: 1200, rank: 1 },
  //       { name: "Agent B", points: 950, rank: 2 },
  //       { name: "Agent C", points: 820, rank: 3 },
  //     ]);
  //   }
  // };

  // const getTrend = async () => {
  //   try {
  //     const res = await agentApis.getPerformanceTrend({ businessCode });
  //     setTrendData(res.data ?? []);
  //   } catch {
  //     setTrendData([
  //       { week: "Week 1", points: 150 },
  //       { week: "Week 2", points: 200 },
  //       { week: "Week 3", points: 270 },
  //       { week: "Week 4", points: 310 },
  //     ]);
  //   }
  // };

  useEffect(() => {
    getSummary();
    getLogs();
    getWarehouseStockData();
    //getLeaderboard();
    //getTrend();
  }, []);

  const hasNonZeroStock = warehouseStockData.some((i) => i.value > 0);
  const zeroStockItems = warehouseStockData.filter((i) => i.value === 0);
  const nonZeroStockItems = warehouseStockData.filter((i) => i.value > 0);

  const actions = [
    {
      name: "Add Visit Log",
      route: "farm-visitation/log-visitation",
      icon: <PlusCircle size={20} />,
    },
    {
      name: "Update Farm Details",
      route: "cooperative-management",
      icon: <FileText size={20} />,
    },
    {
      name: "Manage Input Distribution",
      route: "input-distribution",
      icon: <Truck size={20} />,
    },
    {
      name: "Add Farmer",
      route: "cooperative-management/add-farmer",
      icon: <UserPlus2Icon size={20} />,
    },
    {
      name: "Add Cooperative",
      route: "cooperative-management/add-cooperative",
      icon: <UserPlus2Icon size={20} />,
    },
    //,
    // {
    //   name: "Submit Payment Confirmation",
    //   route: "input-subscription",
    //   icon: <CheckCircle size={20} />,
    // },
  ];

  /* ---------------- UI ---------------- */
  return (
    <div className="p-6 bg-gray-50 min-h-screen space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-center mb-4">
        <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-green-700 to-yellow-500">
          Dashboard
        </h1>
        <input
          type="text"
          placeholder={`Search anything in ${businessName}`}
          className="border p-2 rounded-md w-full md:w-auto"
        />
      </header>

      {/* Summary Cards */}
      {/* <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard
          title="Total Cooperatives"
          value={summaries?.totalCooperative ?? 0}
          trend={summaries?.percentageCooperativePerformance ?? 0}
          icon={<Users />}
        />
        <SummaryCard
          title="Total Farmers"
          value={summaries?.totalFarmer ?? 0}
          trend={summaries?.percentageFarmerPerformance ?? 0}
          icon={<Hourglass />}
        />
        <SummaryCard
          title="Warehouses"
          value={summaries?.totalWarehouse ?? 0}
          trend={summaries?.percentageWarehousePerformance ?? 0}
          icon={<Warehouse />}
        />
      </div> */}

      {/* Leaderboard + Performance Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance */}
        <div className="col-span-2 bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-green-700 mb-4 flex items-center gap-2">
            <Award className="text-green-600" /> My Performance Summary
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-center">
            <PerformanceCard
              title="Farmers Onboarded"
              value={summaries?.totalFarmer ?? 0}
            />
            <PerformanceCard
              title="Cooperatives Onboarded"
              value={summaries?.totalCooperative ?? 0}
            />
            <PerformanceCard
              title="Mapped Farms"
              value={summaries?.totalMappedFarms ?? 0}
            />
            <PerformanceCard
              title="Assigned Warehouses"
              value={summaries?.totalWarehouse ?? 0}
            />
            <PerformanceCard
              title="Transactions Processed"
              value={summaries?.trainingPoints ?? 0}
            />
            <PerformanceCard
              title="Commissions Earned"
              value={summaries?.trainingPoints ?? 0}
            />
          </div>

          {/* <h3 className="mt-6 text-sm font-semibold text-gray-600 flex items-center gap-2">
            <TrendingUp size={16} className="text-green-500" /> Monthly Progress
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="points"
                stroke="#22c55e"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer> */}

          {/* <div className="mt-4 flex justify-end">
            <button
              onClick={() => navigate("/learning-hub")}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-700 to-yellow-500 text-white font-medium rounded-md shadow hover:opacity-90"
            >
              <BookOpen size={18} /> Open Learning Hub
            </button>
          </div> */}
        </div>

        {/* Leaderboard */}
        {/* <div className="bg-white rounded-lg p-6 shadow">
          <h2 className="text-lg font-semibold text-green-700 mb-4 flex items-center gap-2">
            <Trophy className="text-yellow-500" /> Top Agents
          </h2>
          <ul className="space-y-3">
            {leaderboard.map((agent) => (
              <li
                key={agent.rank}
                className="flex justify-between items-center border-b pb-2"
              >
                <span className="font-medium">
                  #{agent.rank} {agent.name}
                </span>
                <span className="text-green-700 font-semibold">
                  {agent.points} pts
                </span>
              </li>
            ))}
          </ul>
        </div> */}
      </section>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {actions.map(({ name, route, icon }) => (
          <button
            key={name}
            onClick={() => navigate(route)}
            className="flex flex-col items-center p-4 border rounded-lg text-green-700 border-green-500 hover:bg-green-50 transition"
          >
            {icon}
            <span className="mt-2 text-sm font-medium">{name}</span>
          </button>
        ))}
      </div>

      {/* Activities + Warehouse */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <div>
          <h2 className="text-xl font-semibold text-green-700 mb-4">
            Recent Activities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {isLoading ? (
              <p>Loading...</p>
            ) : visitationLogs.length > 0 ? (
              visitationLogs.map((log, idx) => (
                <ActivityCard
                  key={idx}
                  title="Farm Visit"
                  date={moment(log.createdOn).format("DD/MM/YYYY | hh:mm A")}
                  location={log.recommendation || "Unknown"}
                  bundleType={log.description || "N/A"}
                />
              ))
            ) : (
              <p>No recent activities</p>
            )}
          </div>
        </div>

        {/* Warehouse Chart */}
        <div className="bg-white p-6 rounded-lg shadow flex flex-col items-center">
          <h2 className="text-lg font-semibold mb-4 text-green-700">
            Warehouse Inventory Data
          </h2>
          <select
            className="mb-4 p-2 border rounded-md"
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
          >
            {warehouses.map((wh, i) => (
              <option key={i} value={wh.warehouseName}>
                {wh.warehouseName}
              </option>
            ))}
          </select>

          {hasNonZeroStock ? (
            <PieChart width={300} height={300}>
              <Pie
                data={nonZeroStockItems}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                label
              >
                {nonZeroStockItems.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          ) : (
            <p className="text-gray-500">No stock available.</p>
          )}

          {zeroStockItems.length > 0 && (
            <div className="mt-4 space-y-2 w-full">
              {zeroStockItems.map((item, idx) => (
                <p
                  key={idx}
                  className="text-sm text-yellow-700 bg-yellow-100 px-3 py-2 rounded-md"
                >
                  🚚 <strong>{item.name}</strong> added but yet to be stocked.
                </p>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

/* ---------------- SUB COMPONENTS ---------------- */
// const SummaryCard = ({
//   title,
//   value,
//   trend,
//   icon,
// }: {
//   title: string;
//   value: number;
//   trend: number;
//   icon: JSX.Element;
// }) => (
//   <div className="bg-white p-4 rounded-lg shadow flex items-center gap-4">
//     <div className="p-3 bg-gradient-to-br from-green-100 to-yellow-50 text-green-700 rounded-full">
//       {icon}
//     </div>
//     <div>
//       <p className="text-gray-600">{title}</p>
//       <h2 className="text-xl font-bold text-green-700">{value}</h2>
//       <p className="text-sm text-green-600">{trend}% vs last month</p>
//     </div>
//   </div>
// );

const PerformanceCard = ({
  title,
  value,
}: {
  title: string;
  value: number;
}) => (
  <div className="bg-gradient-to-br from-green-50 to-yellow-50 rounded-md p-4 border border-green-100">
    <p className="text-sm text-gray-600">{title}</p>
    <h3 className="text-2xl font-bold text-green-700">{value}</h3>
  </div>
);

const ActivityCard = ({
  title,
  date,
  location,
  bundleType,
}: {
  title: string;
  date: string;
  location: string;
  bundleType: string;
}) => (
  <div className="bg-gray-50 p-4 rounded-lg shadow-sm border border-green-50">
    <h3 className="text-lg font-semibold text-green-700">{title}</h3>
    <p>Date: {date}</p>
    {location && <p>Recommendation: {location}</p>}
    {bundleType && <p>Description: {bundleType}</p>}
  </div>
);

export default Overview;
