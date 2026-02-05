import { useEffect, useState } from "react";

import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useNavigate } from "react-router-dom";
import { selectUser } from "@/states/slices/authReducer";
import { getAgentDashboard } from "@/services/agent";
import StatCard from "@/components/dashboard/StatCard";
import WelcomeSection from "@/components/dashboard/WelcomeSection";
import FarmMappingChart from "@/components/dashboard/FarmMappingChart";
import FarmersOverviewChart from "@/components/dashboard/FarmersOverviewChart";
import AddFarmerDrawer from "@/components/farmer/AddFarmerDrawer";
import { Farms_Icon, Total_Coop_Icon, Total_Farmsize_Icon, Total_Farmers_Icon } from "@/assets/images";
import { AgentDashboard } from "@/services/agent/type";



const Overview = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [agentDashboard, setAgentDashboard] = useState<AgentDashboard | null>(null);


  // get agent dashboard data
  const getAgentDashboardData = async () => {
    try {
      const response = await getAgentDashboard({ businessCode: businessCode });
      setAgentDashboard(response.data ?? {});
      console.log('agent dashboard', response);
    } catch (error) {
      console.error("Error fetching agent dashboard:", error);
    }
  };
  useEffect(() => {
    getAgentDashboardData();
  }, [businessCode]);


  // Calculate values from agent dashboard
  const totalFarmSize = `${agentDashboard?.totalFarmSizeHectares ?? 0} hectares`;
  const totalCooperatives = agentDashboard?.totalCooperatives ?? 0;
  const totalFarmers = agentDashboard?.totalFarmers ?? 0;
  const totalFarms = agentDashboard?.totalFarms ?? 0;
  const mappedFarms = agentDashboard?.mappedFarms ?? 0;
  const unmappedFarms = agentDashboard?.unmappedFarms ?? 0;
  const linkedToCooperatives = agentDashboard?.farmersLinkedToCooperatives ?? 0;
  const notLinkedToCooperatives = agentDashboard?.farmersNotLinkedToCooperatives ?? 0;

  return (
    <div className="w-full  mx-auto p-4 lg:p-0">
      {/* Welcome Section */}
      <WelcomeSection
        userName={user?.name}
        onActionClick={() => setIsDrawerOpen(true)}
      />

      {/* Add Farmer Drawer */}
      <AddFarmerDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          // Refresh dashboard data after adding farmer
          getAgentDashboardData();
        }}
      />

      {/* Stat Cards */}
      <div className="flex flex-col lg:flex-row gap-[7.33px] mb-6 justify-center lg:justify-start">
        <StatCard
          title="Total Cooperatives"
          value={totalCooperatives}
          icon={<img src={Total_Coop_Icon} alt="Total Cooperatives" className="" />}
          onSeeMore={() => navigate("/agent/cooperative-management")}
        />
        <StatCard
          title="Total Farmers"
          value={totalFarmers}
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
          value={totalFarms}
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
            onContinueMapping={() => navigate("/agent/farmers")}
          />
          <FarmersOverviewChart
            totalFarmers={totalFarmers}
            linkedToCooperatives={linkedToCooperatives}
            notLinkedToCooperatives={notLinkedToCooperatives}
            onViewFarmers={() => navigate("/agent/farmers")}
          />
        </div>
      </div>
    </div>
  );
};


export default Overview;
