/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import agentApis from "@/services/admin/agents/agentApis";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import warehouseApis from "@/services/admin/warehouses/warehouseApis";
import { Agent } from "@/services/admin/agents/types";
import { WarehouseRequest } from "@/services/admin/warehouses/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
const AssignWarehouse = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const warehouseId = searchParams.get("warehouseId") || "";

  const [selectedAgent, setSelectedAgent] = useState<string>("");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const getAgents = async () => {
    try {
      const response = await agentApis.getAgents({
        businessCode,
        pageSize: 10,
        pageNumber: 1,
      });
      setAgents(response.data);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getAgents();
  }, []);

  // handle select change
  const handleAgentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedAgent(e.target.value);
  };

  const businessCode = useSelector(selectBusinessCode);

  // handle input change

  const handleSubmit = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();

    if (!selectedAgent)
      return toast.error("Please select an agent to assign warehouse");
    setIsLoading(true);
    try {
      const params = {
        warehouseId,
        userId: selectedAgent,
        businessCode,
      };
      const payload: WarehouseRequest = {
        name: "",
        location: "",
        state: "",
        lga: "",
        phoneNumber: "",
      };
      await warehouseApis.assignWarehouse(params, payload);
      toast.success("Warehouse assigned successfully");
      navigate("/business/warehouse-management");
    } catch (error: any) {
      //setError(error?.message || "an error occurred");
      toast.error(error.response.data?.messagee || "an error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 flex flex-col gap-4">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Assign Agent</h1>
        <p className="text-gray-600">
          Assign agents to your business to manage their activities.
        </p>
        <form
          // onSubmit={handleSubmit}
          className="grid grid-cols-2 gap-4 p-6 bg-white"
        >
          <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">Agent</label>
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="cooperative"
              id="cooperative"
              value={selectedAgent}
              onChange={handleAgentChange}
            >
              <option value="">Select Agent</option>
              {agents.map((agent) => (
                <option key={agent.userId} value={agent.userId}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
          {/* <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">Warehouse</label>
            <input
              type="text"
              name="warehouse"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              id="warehouse"
              value={data.name}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">Location</label>
            <input
              type="text"
              name="location"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              id="location"
              value={data.location}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">State</label>
            <input
              type="text"
              name="state"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              id="state"
              value={data.state}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">LGA</label>
            <input
              type="text"
              name="lga"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              id="lga"
              value={data.lga}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">Phone Number</label>
            <input
              type="text"
              name="phoneNumber"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              id="phoneNumber"
              value={data.phoneNumber}
              onChange={handleChange}
            />
          </div> */}

          <button
            type="submit"
            disabled={isLoading}
            onClick={handleSubmit}
            className="w-full p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
          >
            {isLoading ? (
              <span className="flex justify-center items-center gap-2">
                <Loader2 className="animate-spin inline-block" />
                Assigning...
              </span>
            ) : (
              "Assign"
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AssignWarehouse;
