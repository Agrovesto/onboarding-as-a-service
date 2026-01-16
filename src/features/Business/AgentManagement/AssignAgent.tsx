/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import cooperativeApis from "@/services/admin/cooperatives/cooperativeApis";
import agentApis from "@/services/admin/agents/agentApis";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { Cooperatives } from "@/services/admin/cooperatives/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";

const AssignAgent = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [searchParams] = useSearchParams();
  const agentId = searchParams.get("agentId");
  const [cooperatives, setCooperatives] = useState<Cooperatives[]>([]);
  const [selectedCooperative, setSelectedCooperative] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const getCooperative = async () => {
    try {
      const response = await cooperativeApis.getCooperatives({
        businessCode: businessCode,
      });
      setCooperatives(response.data);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getCooperative();
  }, []);

  // handle select change
  const handleCooperativeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCooperative(e.target.value);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedCooperative)
      return toast.error("Please select a cooperative to assign agent");
    setIsLoading(true);
    try {
      const params = {
        agentId,
        cooperativeId: selectedCooperative,
      };
      const response = await agentApis.assignAgent(params);
      toast.success(response?.message);
      navigate("/business/agent-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "an error occurred");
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
        <h1 className="lg:text-2xl font-semibold text-[24px]">Assign Agent</h1>
        <p className="text-gray-600">
          Assign agents to your business to manage their activities.
        </p>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 p-6 bg-white lg:w-1/2 w-full"
        >
          <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">Assigned Cooperative</label>
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="cooperative"
              id="cooperative"
              value={selectedCooperative}
              onChange={handleCooperativeChange}
            >
              <option value="">Select Cooperative</option>
              {cooperatives
                .filter(
                  (cooperative) => cooperative.hasbeenAssignedAgent === false
                )
                .map((cooperative) => (
                  <option key={cooperative.id} value={cooperative.id}>
                    {cooperative.name}
                  </option>
                ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading}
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

export default AssignAgent;
