
/* eslint-disable react/react-in-jsx-scope */
import farmerApis from "@/services/admin/farmers/farmerApis";
import { ActivityLogDto } from "@/services/shared/mandetype";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { Search, ArrowLeft } from "lucide-react";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {  useNavigate } from "react-router-dom";


const SubActivityDetailPage = () => {
  const navigate = useNavigate();

//const { subId } = useParams<{ subId: string }>();

  const [logs, setLogs] = useState<ActivityLogDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const businessCode = useSelector(selectBusinessCode);
  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const params ={
          businessCode: businessCode
        }
        const data = await farmerApis.getFarmerMandELog(params);
        setLogs(data.data);
      } catch (err) {
        console.error("Error fetching activity logs", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLogs();
  }, []);


if (isLoading) return <p>Loading activity records...</p>;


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
      
       <div className="p-6 bg-white rounded shadow">
      <h2 className="text-xl font-bold mb-4">Farmer Activity Records</h2>

      <table className="w-full border border-gray-200 text-sm">
        <thead>
          <tr className="bg-gray-100 text-left">
            <th className="p-2 border">Farmer</th>
            <th className="p-2 border">Plot</th>
            <th className="p-2 border">Activity Type</th>
            <th className="p-2 border">Sub-Activity</th>
            <th className="p-2 border">Date</th>
            <th className="p-2 border">Notes</th>
            <th className="p-2 border">Details</th>
            <th className="p-2 border">Attachment</th>
          </tr>
        </thead>
        <tbody>
          {logs.map(log => (
            <tr key={log.id} className="border-t">
              <td className="p-2 border">{log.farmerUserId}</td>
              <td className="p-2 border">{log.farmPlotId}</td>
              <td className="p-2 border">{log.activityTypeId}</td>
              <td className="p-2 border">{log.subActivityId}</td>
              <td className="p-2 border">
                {new Date(log.activityDate).toLocaleDateString()}
              </td>
              <td className="p-2 border">{log.notes}</td>
              <td className="p-2 border">
                {Object.entries(log.fieldData || {}).map(([key, value]) => (
                  <div key={key}>
                    <span className="font-medium">{key}: </span>
                    <span>{String(value)}</span>
                  </div>
                ))}
              </td>
              <td className="p-2 border">
                {log.attachmentUrl ? (
                  <a
                    href={log.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 underline"
                  >
                    View
                  </a>
                ) : (
                  "-"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>


    </div>
  );
};

export default SubActivityDetailPage;
