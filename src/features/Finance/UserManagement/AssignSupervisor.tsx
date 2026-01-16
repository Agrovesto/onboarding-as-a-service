//assign-supervisor-agent

/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import agentApis from "@/services/admin/agents/agentApis";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { Agent } from "@/services/admin/agents/types";

const AssignSupervisor = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const supervisorId = searchParams.get("supervisorId");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const getAgents = async () => {
    try {
      const response = await agentApis.getAgents({});

      setAgents(response.data);

    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getAgents();
  }, []);

  // handle select change
  const handleAgentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedAgent(e.target.value);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedAgent)
      return toast.error("Please select an agent to assign supervisor");
    setIsLoading(true);
    try {
      const params = {
        supervisorId,
        agentId: selectedAgent,
      };
      const response = await agentApis.assignSupervisor(params);
      toast.success(response?.message);
      navigate("/business/user-management");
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
            <label htmlFor="cooperative">Assign Agent</label>
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="cooperative"
              id="cooperative"
              value={selectedAgent}
              onChange={handleAgentChange}
            >
              <option value="">Select Agent</option>
              {agents
                .filter(
                  (agent) => agent.supervisorUserId
                    === null
                )
                .map((agent) => (
                  <option key={agent.userId} value={agent.userId}>
                    {agent.name}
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

export default AssignSupervisor;
