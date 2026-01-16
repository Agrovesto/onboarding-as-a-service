/* eslint-disable react/react-in-jsx-scope */
import { JSX, useEffect, useState } from "react";
import { CheckCircle, FileText, Hourglass, PlusCircle, Search, Truck, Users, Warehouse } from "lucide-react";
import { OverviewSummary } from "@/services/admin/overview/types";
import { agentApis } from "@/services/admin/agents/agentApis";
import { useSelector } from "react-redux";
import { selectBusinessCode, selectBusinessName } from "@/states/slices/businessReducer";
import { useNavigate } from "react-router-dom";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";
import { VisitationLog } from "@/services/admin/farmvisitation/types";
import moment from "moment";

const OperationOverview = () => {
  const navigate = useNavigate();
  const [summaries, setSummary] = useState<OverviewSummary>(
    {} as OverviewSummary
  );
  const businessCode = useSelector(selectBusinessCode);
 const businessName = useSelector(selectBusinessName);

  const [visitationLogs, setLogs] = useState<VisitationLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);


  //get cooperative summary
  const getLogs = async () => {
    try {
      const params = {
        businessCode: businessCode
      };
      const response = await farmvisitationApis.getVisitationLogByAgent(params);
      setLogs(response.data.slice(0, 4)); // Select top 4 logs
      setIsLoading(false);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getLogs();
  }, []);
  //get all bundles
  const getSummary = async () => {
    const params = {
      businessCode: businessCode,
    };
    const response = await agentApis.getOverviewSummary(params);
    setSummary(response.data);
  };
  useEffect(() => {
    getSummary();
  }, []);
  const actions = [
    { name: "Add Visit Log", route: "farm-visitation/log-visitation", icon: <PlusCircle size={20} /> },
    { name: "Update Farm Details", route: "cooperative-management", icon: <FileText size={20} /> },
    { name: "Manage Input Distribution", route: "input-distribution", icon: <Truck size={20} /> },
    { name: "Submit Payment Confirmation", route: "input-subscription", icon: <CheckCircle size={20} /> },
  ];
  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="relative w-96">
          <input
            type="text"
            placeholder={`Search anything in ${businessName}`}
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          />
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-4 gap-6 mb-6">
        <SummaryCard
          title="Total Cooperative Managed"
          value={summaries.totalCooperative}
          trend={summaries.percentageCooperativePerformance}
          negative={false}
          icon={<Users size={24} />}
        />
        <SummaryCard
          title="Total Farmer"
          value={summaries.totalFarmer}
          trend={summaries.percentageFarmerPerformance}
          negative={false}
          icon={<Hourglass size={24} />}
        />

        <SummaryCard
          title="Warehouse"
          value={summaries.totalWarehouse}
          trend={summaries.percentageWarehousePerformance}
          negative={true}
          icon={<Warehouse size={24} />}
        />
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-4 gap-4 mb-6 text-center">
        {actions.map(({ name, route, icon }) => (
          <button
            key={name}
            onClick={() => navigate(route)}
            className="flex flex-col items-center p-4 border rounded-lg text-green-600 border-green-500 hover:bg-green-100"
          >
            {icon}
            <span className="mt-2">{name}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="text-xl font-semibold mb-4">Recent Activities</h2>
          <div className="grid grid-cols-2 gap-4">
            {isLoading ? (
              <p>Loading...</p>
            ) : (
              visitationLogs.map((log, index) => (
                <ActivityCard
                  key={index}
                  title="Farm Visit"
                  date={moment(log.createdOn).format("DD/MM/YYYY | hh:mm A") || "N/A"}
                  location={log.recommendation || "Unknown"}
                  recipient={log.officerName || "N/A"}
                  bundleType={log.description || "N/A"}
                  name={log.farmerName || "N/A"}
                  status={log.activityType || "Pending"}
                />
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Notifications And Alerts</h2>
          <div className="space-y-4">
            <Notification time="02:15 am" message="Lateef Umar made payment for bundle super big" type="success" />
            <Notification time="12:34 pm" message="You logged into this account on another device" type="error" />
            <Notification time="12:34 pm" message="Farmer Fawas Tope is yet to be completed" type="warning" />
          </div>
        </div>
      </div>
    </div>
  );
};

const SummaryCard = (props: {
  title: string;
  value: number;
  trend: number;
  negative: boolean;
  icon: JSX.Element;
}) => {
  return (
    <div className="bg-gray-100 p-4 rounded-lg shadow-sm flex items-center space-x-4">
      <div className="p-3 bg-green-100 text-green-600 rounded-full">
        {props.icon}
      </div>
      <div><p className="text-gray-600">{props.title}</p>
        <h2 className="text-xl font-semibold">{props.value}</h2>
        <p
          className={`text-sm ${props.negative ? "text-red-500" : "text-green-500"
            }`}
        >
          {props.trend}% Compared to last month
        </p>
      </div>
    </div>
  );


};

const ActivityCard = (props: {
  title: string;
  date: string;
  location: string;
  recipient: string;
  bundleType: string;
  name: string;
  status: string;
}) => {
  return (
    <div className="bg-gray-100 p-4 rounded-lg shadow-sm">

      <h3 className="text-lg font-semibold">{props.title}</h3>
      <p>Date: {props.date}</p>
      {location && <p>Recommendation: {props.location}</p>}
      {props.recipient && <p>Farmer: {props.recipient}</p>}
      {props.bundleType && <p>Description: {props.bundleType}</p>}
      {props.name && <p>Officer: {props.name}</p>}
      {props.status && <p>Status: <span className={props.status === 'Pending' ? 'text-yellow-600' : 'text-green-600'}>{props.status}</span></p>}

    </div>
  );


};


const Notification = (props: {
  time: string;
  message: string;
  type: "success" | "error" | "warning";  // Explicitly define type
}) => {
  const colorMap: Record<"success" | "error" | "warning", string> = {
    success: "bg-green-100 border-green-500",
    error: "bg-red-100 border-red-500",
    warning: "bg-yellow-100 border-yellow-500",
  };

  return (
    <div className={`p-4 border-l-4 ${colorMap[props.type]} rounded-md shadow-sm`}>
      <p className="text-gray-600 text-sm">{props.time}</p>
      <p className="font-medium">{props.message}</p>
    </div>
  );
};

export default OperationOverview;
