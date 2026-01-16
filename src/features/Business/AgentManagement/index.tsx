/* eslint-disable react/react-in-jsx-scope */

import { useState, useEffect } from "react";
import {
  MoreVertical,
  Plus,
  UserPlus,
  User,
  ArrowLeft,
  ViewIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import moment from "moment";

import agentApis from "@/services/admin/agents/agentApis";
import { Agent } from "@/services/admin/agents/types";
import { useSelector } from "react-redux";

import { selectBusinessCode } from "@/states/slices/businessReducer";
const AgentManagement = () => {
  const businessCode = useSelector(selectBusinessCode);

  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const [dataAvailable, setDataAvailable] = useState(true);

  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };

  const [pageSize] = useState(50);
  const [pageNumber, setPageNumber] = useState(1);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: "Add Agent",
      description: "Click on this button to onboard your agent to the platform",
    },
    {
      title: "Assign Agent",
      description:
        "After adding the agent, if you have existing cooperative with no agent assigned, you can assign them here",
    },
  ];
  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };
  //get all agents
  const getAgents = async () => {
    try {
      const response = await agentApis.getAgents({
        pageSize,
        pageNumber,
        businessCode: businessCode,
      });
      if (!response.data || response.data.length === 0) {
        setDataAvailable(false);
      } else {
        setAgents(response.data);
        setDataAvailable(true);
      }
    } catch (error) {
      console.log(error);
      setDataAvailable(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getAgents();
  }, [pageSize, pageNumber]);

  //paginated agents
  const paginatedAgents = agents?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil(agents?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      {/* Stepper and Contenet */}
      {/* Navigation Guide Section - Compact */}
      <div className="bg-gray-50 border border-gray-200 rounded-md p-4 mb-6">
        <h1 className="text-lg font-semibold mb-4 text-center text-green-700">
          How to Use This Page
        </h1>

        {/* Stepper - Smaller and Scrollable */}
        <div className="relative overflow-x-auto mb-4">
          <div className="flex justify-between gap-4 min-w-[600px] sm:min-w-full">
            {steps.map((step, index) => (
              <div key={index} className="flex-1 text-center relative">
                <div
                  className={`w-6 h-6 text-xs rounded-full mx-auto mb-1 ${
                    index === currentStep
                      ? "bg-green-600 text-white"
                      : "bg-gray-300 text-black"
                  } flex items-center justify-center`}
                >
                  {index + 1}
                </div>
                <div
                  className={`text-xs ${
                    index === currentStep ? "font-semibold" : "text-gray-500"
                  }`}
                >
                  {step.title}
                </div>
                {index < steps.length - 1 && (
                  <div className="absolute top-3 right-0 w-full h-0.5 bg-gray-300 z-[-1]" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content - Smaller Text */}
        <div className="bg-white border rounded p-3 text-sm shadow-sm">
          <h2 className="font-semibold mb-1 text-gray-800">
            {steps[currentStep].title}
          </h2>
          <p className="text-gray-600">{steps[currentStep].description}</p>
        </div>

        {/* Step Buttons - Compact */}
        <div className="flex justify-between mt-4">
          <button
            onClick={prevStep}
            disabled={currentStep === 0}
            className="bg-gray-200 text-gray-700 text-sm px-3 py-1 rounded disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={nextStep}
            disabled={currentStep === steps.length - 1}
            className="bg-green-600 text-white text-sm px-3 py-1 rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* Header and Add Button */}
      <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-4 my-6">
        <h2 className="text-lg font-semibold">Agent List</h2>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() => navigate("add-agent")}
        >
          <Plus size={16} /> Add Agent
        </button>
      </div>

      {/* agents */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: pageSize }).map((_, index) => (
            <div
              key={index}
              className="p-4 bg-gray-200 animate-pulse rounded-lg h-16"
            ></div>
          ))}
        </div>
      ) : !dataAvailable ? (
        <div className="flex justify-center items-center h-40">
          <div className="text-2xl font-semibold">No Record Found</div>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {paginatedAgents.map((agent: Agent, index: number) => (
              <div
                key={index}
                className="relative flex flex-col lg:flex-row items-start lg:items-center gap-4 p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm"
              >
                <User
                  size={30}
                  className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
                />
                <div className="flex-1 flex flex-col gap-2 w-full">
                  <p className="text-[#222222] text-[14px] font-medium">
                    <span className="font-semibold">Name:</span> {agent.name}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-x-6">
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Contact:</span>{" "}
                      {agent?.phoneNumber}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">State:</span>{" "}
                      {agent.state}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">LGA:</span> {agent.lga}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Location:</span>{" "}
                      {agent.location}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Location:</span>{" "}
                      {agent.organizationCode || "N/A"}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Onboarded On:</span>{" "}
                      {moment(agent.onBoardedOn).format("DD/MM/YYYY | hh:mm A")}
                    </p>
                  </div>
                </div>
                {/* Dropdown */}
                <div className="relative self-start lg:self-auto">
                  <button
                    className="p-2 rounded-full hover:bg-green-100"
                    onClick={() => toggleDropdown(index)}
                  >
                    <MoreVertical size={20} />
                  </button>
                  {dropdownIndex === index && (
                    <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10 space-y-2">
                      <button
                        onClick={() =>
                          navigate(
                            `/business/agent-management/assign-agent?agentId=${agent.userId}`
                          )
                        }
                        className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2"
                      >
                        Assign Agent
                        <UserPlus size={16} />
                      </button>

                      <button
                        className="w-full px-4 py-2 text-left hover:bg-yellow-50  hover:text-yellow-700 flex items-center gap-2"
                        onClick={() =>
                          navigate(
                            `/business/agent-management/farmer-list?userId=${agent.userId}`
                          )
                        }
                      >
                        View Farmers
                        <ViewIcon size={16} />
                      </button>
                      {/* <button className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2">
                            Delete Agent
                            <Trash size={16} />
                          </button> */}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* pagination */}
          <Pagination className="mt-4">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  disabled={pageNumber === 1}
                  onClick={() => handlePageChange(pageNumber - 1)}
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationLink onClick={() => handlePageChange(pageNumber)}>
                  {pageNumber} of {totalPages}
                </PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationEllipsis />
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  disabled={pageNumber === totalPages}
                  onClick={() => handlePageChange(pageNumber + 1)}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </>
      )}
    </div>
  );
};

export default AgentManagement;
