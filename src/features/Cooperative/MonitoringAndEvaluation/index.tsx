
/* eslint-disable react/react-in-jsx-scope */
import { API } from "@/config";
import { ApiResponse } from "@/services/admin/warehouses/types";
import { ActivityType } from "@/services/shared/mandetype";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { Search, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {  useNavigate } from "react-router-dom";

const CooperativeMonitoringAndEvaluation = () => {
  const navigate = useNavigate();
  const [types, setTypes] = useState<ActivityType[]>([]);
  const [loading, setLoading] = useState(true);
  const businessCode = useSelector(selectBusinessCode);
  

  useEffect(() => {
    API.get<ApiResponse<ActivityType[]>>(`/api/m-and-e-activity-types?businessCode=${businessCode}`)
          .then(r =>
        
            setTypes(r.data.data))
      .finally(() => setLoading(false));
  }, []);



  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-center lg:justify-between items-center mb-6 lg:flex-row flex-col gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Monitoring and Evaluation
        </h1>

        <div className="relative w-full lg:w-96">
          {/* <input
            type="text"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Crop, Location, Market Day or Unit(e.g.bag)"
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          /> */}
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
      </div>
<div className="p-4 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Select Activity Type</h1>
      {loading ? <p>Loading...</p> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {types.map(t => (
            <button
              key={t.id}
              onClick={() => navigate(`/cooperative/m-and-e/activities/${t.id}/sub-activities`)}
              className="p-6 rounded-xl border shadow hover:shadow-lg bg-white text-left"
            >
              <div className="text-lg font-semibold">{t.name}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  
    </div>
  );
};

export default CooperativeMonitoringAndEvaluation;
