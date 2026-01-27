import { useEffect, useState } from "react";

import {
  OverviewSummary,
} from "@/services/admin/overview/types";
import { agentApis } from "@/services/admin/agents/agentApis";
import { useSelector } from "react-redux";
import {
  selectBusinessCode,
} from "@/states/slices/businessReducer";
import { useNavigate } from "react-router-dom";
import { selectUser } from "@/states/slices/authReducer";
import { agentManagementApis } from "@/services/agent";
import StatCard from "@/components/dashboard/StatCard";
import WelcomeSection from "@/components/dashboard/WelcomeSection";
import FarmMappingChart from "@/components/dashboard/FarmMappingChart";
import FarmersOverviewChart from "@/components/dashboard/FarmersOverviewChart";
import AddFarmerDrawer from "@/components/farmer/AddFarmerDrawer";
import { Farms_Icon, Total_Coop_Icon, Total_Farmsize_Icon, Total_Farmers_Icon } from "@/assets/images";
import { Farmers } from "@/services/agent/type";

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
  const user = useSelector(selectUser);

  const [summaries, setSummary] = useState<OverviewSummary>(
    {} as OverviewSummary
  );
  const [farmersData, setFarmersData] = useState<Farmers[] | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  /* ---------------- DATA FETCHING ---------------- */
  const getSummary = async () => {
    try {
      const res = await agentApis.getOverviewSummary({ businessCode });
      setSummary(res.data ?? {});
    } catch (err) {
      console.error("Error fetching summary:", err);
    }
  };

  const getFarmersData = async () => {
    try {
      if (user?.id) {
        const response = await agentManagementApis.farmersByAgent({
          businessCode,
          userId: user.id,
          pageSize: 1000,
          pageNumber: 1,
        });

        console.log(response);
        setFarmersData(response?.data || []);
      }
    } catch (error) {
      console.error("Error fetching farmers data:", error);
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
    getFarmersData();
  }, [businessCode, user?.id]);

  // Calculate farm size (placeholder - adjust based on actual data structure)
  const totalFarmSize = summaries?.totalMappedFarms ? `${summaries.totalMappedFarms * 1.5} hectares` : "0 hectares";
  
  // Calculate farmers linked to cooperatives
  const linkedToCooperatives = farmersData?.filter((farmer) => farmer.cooperativeStatus === 'Linked')?.length || 0;
  const notLinkedToCooperatives = (summaries?.totalFarmer || 0) - linkedToCooperatives;
  
  // Calculate mapped vs unmapped farms
  const mappedFarms = summaries?.totalMappedFarms || 0;
  const totalFarms = summaries?.totalMappedFarms || 0; // Adjust based on actual total farms data
  const unmappedFarms = Math.max(0, totalFarms - mappedFarms);

  return (
    <div className="w-full  mx-auto">
      {/* Welcome Section */}
      <WelcomeSection
        userName={user?.name || "User"}
        onActionClick={() => setIsDrawerOpen(true)}
      />

      {/* Add Farmer Drawer */}
      <AddFarmerDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          // Refresh data after adding farmer
          getSummary();
          getFarmersData();
        }}
      />

      {/* Stat Cards */}
      <div className="flex  gap-[7.33px] mb-6 justify-center lg:justify-start">
        <StatCard
          title="Total Cooperatives"
          value={summaries?.totalCooperative ?? 0}
          icon={<img src={Total_Coop_Icon} alt="Total Cooperatives" className="" />}
          onSeeMore={() => navigate("/agent/cooperative-management")}
        />
        <StatCard
          title="Total Farmers"
          value={summaries?.totalFarmer ?? 0}
          icon={<img src={Total_Farmers_Icon} alt="Total Farmers" className="" />}
          onSeeMore={() => navigate("/agent/cooperative-management")}
        />
        <StatCard
          title="Total Farm Size"
          value={totalFarmSize}
          icon={<img src={Total_Farmsize_Icon} alt="Total Farm Size" className="" />}
          onSeeMore={() => navigate("/agent/cooperative-management")}
        />
        <StatCard
          title="Farms"
          value={summaries?.totalMappedFarms ?? 0}
          icon={<img src={Farms_Icon} alt="Farms" className="" />}
          footer={
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[#686868] text-[13px] font-regular">Mapped</span>
              <div className="w-[29px] h-4 bg-[#999] rounded-full relative">
                <div className="absolute top-[10%] left-[5%] w-[14px] h-[14px] bg-white rounded-full"></div>
              </div>
              <span className="text-[#686868] text-[13px] font-regular">Unmapped</span>
            </div>
          }
        />
      </div>

      {/* Operational Overview */}
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[13px] font-medium mb-4">Operational Overview</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <FarmMappingChart
            totalFarms={totalFarms}
            mappedFarms={mappedFarms}
            unmappedFarms={unmappedFarms}
            percentageChange={7}
            onContinueMapping={() => navigate("/agent/cooperative-management")}
          />
          <FarmersOverviewChart
            totalFarmers={summaries?.totalFarmer ?? 0}
            linkedToCooperatives={linkedToCooperatives}
            notLinkedToCooperatives={notLinkedToCooperatives}
            onViewFarmers={() => navigate("/agent/cooperative-management")}
          />
        </div>
      </div>
    </div>
  );
};


export default Overview;
