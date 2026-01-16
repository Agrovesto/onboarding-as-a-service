/* eslint-disable react/react-in-jsx-scope */
import { API } from "@/config";
import { ApiResponse } from "@/services/admin/warehouses/types";
import { SubActivity } from "@/services/shared/mandetype";
import { Search, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const AgentMandESubActivities = () => {
  const navigate = useNavigate();
  const { typeId } = useParams<{ typeId: string }>();
  const [subs, setSubs] = useState<SubActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get<ApiResponse<SubActivity[]>>(
      `/api/m-and-e-activity-types/${typeId}/sub-activities`
    )
      .then((r) => setSubs(r.data.data))
      .finally(() => setLoading(false));
  }, [typeId]);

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
      <div className="p-4 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Select Sub-Activity</h1>
        {loading ? (
          <p>Loading...</p>
        ) : subs.length === 0 ? (
          <p className="text-gray-500">No sub-activities available.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {subs.map((s) => (
              <div
                key={s.id}
                className="cursor-pointer p-4 rounded-lg shadow border hover:bg-gray-50 transition"
                onClick={() =>
                  navigate(
                    `/agent/m-and-e/sub-activities/${typeId}/sub/${s.id}/form`
                  )
                }
              >
                <h2 className="text-lg font-semibold">{s.name}</h2>
                <p className="text-xs text-gray-500">Click to log {s.name}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentMandESubActivities;
