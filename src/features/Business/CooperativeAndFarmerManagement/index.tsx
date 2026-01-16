import React, { useCallback, useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Users, Map, Package, Building2, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { OverviewSummary } from "@/services/admin/overview/types";
import overviewApis from "@/services/admin/overview/overviewApis";
import toast from "react-hot-toast";

const CooperativeAndFarmerManagement: React.FC = () => {
  const navigate = useNavigate();
  
  const businessCode = useSelector(selectBusinessCode);
    const [summaries, setSummary] = useState<OverviewSummary>({} as OverviewSummary);
  // fetch overview summary
  const getSummary = useCallback(async () => {
    try {
      const params = {
        env: import.meta.env.VITE_ENV,
        businessCode,
      };
      const response = await overviewApis.getOverviewSummary(params);
      setSummary(response.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load summary");
    }
  }, [businessCode]);

  
    useEffect(() => {
      getSummary();
    }, [getSummary]);
  const cards = [
    {
      title: "All Cooperatives",
          count: summaries.totalCooperative ?? summaries.totalCooperative ?? 0,
      description: "View and manage registered cooperatives under your supervision.",
      icon: <Building2 className="w-10 h-10 text-green-600" />,
      bg: "bg-green-50",
      route: "/business/cooperative-and-farmer-management/cooperatives",
    },
   
    {
      title: "Cooperative Inputs",
          count: summaries.totalInputs ?? summaries.totalInputs ?? 0,
      description: "Manage agricultural inputs distributed to this cooperative.",
      icon: <Package className="w-10 h-10 text-yellow-600" />,
      bg: "bg-yellow-50",
      route: "/cooperative/inputs",
    },
    {
      title: "Farm Mapping",
      
      count: summaries.totalMappedFarms ?? summaries.totalMappedFarms ?? 0,
      description: "View and manage all mapped farms under this organization.",
      icon: <Map className="w-10 h-10 text-purple-600" />,
      bg: "bg-purple-50",
      route: "/business/cooperative-and-farmer-management/farm-plots",
    },
    {
      title: "Farmers",
      
      count: summaries.totalFarmer ?? summaries.totalFarmer ?? 0,
      description: "View and manage all farmers linked to this cooperative.",
      icon: <Users className="w-10 h-10 text-teal-600" />,
      bg: "bg-teal-50",
      route: "/business/cooperative-and-farmer-management/farmers",
    },
  ];

  return (
    <div className="p-6">
      <h2 className="text-2xl font-semibold mb-6">Cooperative Management</h2>
<button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card, index) => (
          <Card
            key={index}
            onClick={() => navigate(card.route)}
            className={`cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl ${card.bg}`}
          >
            <CardHeader className="flex flex-col items-start gap-3">
              <div className="p-3 rounded-full bg-white shadow-md">{card.icon}</div>
              <CardTitle className="text-lg font-semibold">{card.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-600">{card.description}</p>
               </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900">
                    {typeof card.count === "number" ? card.count : card.count ?? 0}
                  </div>
                  <div className="text-xs text-gray-400">count</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default CooperativeAndFarmerManagement;
