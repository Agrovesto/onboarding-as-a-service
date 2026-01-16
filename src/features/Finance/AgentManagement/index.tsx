/* eslint-disable react/react-in-jsx-scope */

import { useState, useEffect } from "react";
import {
  User,
  ArrowLeft,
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
  const navigate = useNavigate();
  const [dataAvailable, setDataAvailable] = useState(true);

  const businessCode = useSelector(selectBusinessCode);
 

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  //get all agents
  const getAgents = async () => {
    try {
      const response = await agentApis.getAgents({
        pageSize,
        pageNumber,
        businessCode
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
  
      {/* Header and Add Button */}
      <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-4 my-6">
        <h2 className="text-lg font-semibold">Agent List</h2>
     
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
      )
        : (
          <>
            <div className="space-y-2">
              {
                paginatedAgents.map((agent: Agent, index: number) => (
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
                          <span className="font-semibold">Onboarded On:</span>{" "}
                          {moment(agent.onBoardedOn).format("DD/MM/YYYY | hh:mm A")}
                        </p>
                      </div>
                    </div>
                  
                  </div>
                ))
              }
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
