import { Search, Pencil, ViewIcon , MoreVertical, User } from "lucide-react";
import moment from "moment";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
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
import { Farmers } from "@/services/admin/farmers/types";
import { agentManagementApis } from "@/services/agent";
import type { Farmers as AgentFarmersType } from "@/services/agent/type";
import { selectBusinessCode, selectBusinessName } from "@/states/slices/businessReducer";

const AgentFarmers = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
const businessCode = useSelector(selectBusinessCode);
  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const [dataAvailable, setDataAvailable] = useState(true);

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [search, setSearch] = useState("");
  const businessName = useSelector(selectBusinessName);
  const getFarmersByAgent = async () => {
    try {
      const response = await agentManagementApis.farmersByAgent({
        pageSize,
        pageNumber,
        startDate: "",
        endDate: "",
        state: "",
        mappingStatus: "",
        cooperativeStatus: "",
        userId: "",
        businessCode: businessCode,
      });

      // Map agent Farmers type to admin Farmers type
      const mappedFarmers: Farmers[] = (response.data || []).map((agentFarmer: AgentFarmersType) => ({
        belongToBusinessCode: businessCode || '',
        name: agentFarmer.fullName,
        location: agentFarmer.state || '',
        state: agentFarmer.state,
        lga: agentFarmer.lga,
        phoneNumber: '', // Not available in agent type
        email: null,
        userId: agentFarmer.farmerUserId,
        id: parseInt(agentFarmer.farmerUserId) || 0,
        onBoardedOn: agentFarmer.dateAdded,
        gender: '',
        cooperativeName: agentFarmer.cooperativeStatus || '',
        belongToCooperativeId: 0,
        farmerImage: '',
        Bvn: undefined,
        isNinVerified: false,
        nin: undefined,
        organizationCode: undefined,
      }));

      if (!mappedFarmers || mappedFarmers.length === 0) {
        setDataAvailable(false);
      } else {
        setFarmers(mappedFarmers);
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
    getFarmersByAgent();
  }, [pageSize, pageNumber]);



  const filteredFarmers = farmers.filter((farmer) => {
    return farmer.name.toLowerCase().includes(search.toLowerCase());
  });

  //paginated farmers
  const paginatedFarmers = filteredFarmers.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );
  //total pages
  const totalPages = Math.ceil(filteredFarmers.length / pageSize);


  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };
  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-center lg:justify-between items-center mb-6 lg:flex-row flex-col gap-4">
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Farmer Transaction Management
        </h1>
        <div className="relative w-full lg:w-96">
          <input
            type="text"
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search anything in ${businessName}`}
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          />
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
      </div>

      {/* Farmers table*/}
      <div className="flex gap-4 mb-6">
        <div className="lg:p-6 p-4 bg-white rounded-lg shadow-md w-full">
          <div className="flex  items-start lg:justify-between  mb-4 lg:flex-row flex-col gap-4">
            <h2 className="text-lg font-semibold">Farmers List</h2>
          </div>
          <div className="space-y-2">
            {/* agents */}
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: pageSize }).map((_, index) => (
                  <div
                    key={index}
                    className="p-4 bg-gray-200 animate-pulse rounded-lg h-16 w-full"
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
                    {/* agents */}
                    {paginatedFarmers.map((farmer: Farmers, index: number) => (
                      <div
                        key={index}
                        className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4"
                      >
                        <User
                          size={30}
                          className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
                        />
                        <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">
                          <p className="text-[#222222] text-[14px] font-medium">
                            <span className="font-semibold">Name:</span> {farmer.name}
                          </p>
                          <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Contact:</span>{" "}
                              {farmer.phoneNumber}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">State:</span>{" "}
                              {farmer.state}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">LGA:</span> {farmer.lga}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Location:</span>{" "}
                              {farmer.location}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Onboarded On:</span>{" "}
                              {moment(farmer.onBoardedOn).format(
                                "DD/MM/YYYY | hh:mm A"
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="relative">
                          <button
                            className="p-2 rounded-full hover:bg-green-100"
                            onClick={() => toggleDropdown(index)}
                          >
                            <MoreVertical size={20} />
                          </button>
                          {dropdownIndex === index && (
                            <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10 space-y-2">


                              {/* view transaction */}
                              <button
                                onClick={() =>
                                  navigate(
                                    `/agent/transaction-management/view-transaction?farmerId=${farmer.id}`
                                  )
                                }
                                className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                              >
                                View Transactions
                                <ViewIcon size={16} />
                              </button>
                              {/* Capture transaction  */}
                              <button
                                onClick={() =>
                                  navigate(
                                    `/agent/transaction-management/log-transaction?farmerId=${farmer.id}`
                                  )
                                }
                                className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                              >
                                Log Transactions
                                <Pencil size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                    )
                    )}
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
        </div>
      </div>
    </div>
  );
};


export default AgentFarmers;
