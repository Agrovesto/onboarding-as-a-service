/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useState } from "react";
import { Search,  User2Icon, Pencil } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { MoreVertical, User } from "lucide-react";
import moment from "moment";
import { Farmers } from "@/services/admin/farmers/types";
import { operationApis } from "@/services/operation";
import { selectBusinessName } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
const FarmersByAgent = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  
  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [search, setSearch] = useState("");
  const [searchParams] = useSearchParams();
  const agentId = searchParams.get("agentId");
  const [dataAvailable, setDataAvailable] = useState(true);
  const businessName = useSelector(selectBusinessName);
  const getFarmersByAgent = async () => {
    try {
      const response = await operationApis.farmersByAgent({
        pageSize,
        pageNumber,
        agentId: agentId as string
        
      });

      if (!response.data || response.data.length === 0) {
        setDataAvailable(false);
      } else {
        setFarmers(response.data);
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
  const paginatedFarmers = filteredFarmers?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil(filteredFarmers?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-center lg:justify-between items-center mb-6 lg:flex-row flex-col gap-4">
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Farmer Management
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
        <div className="lg:p-6 p-4 bg-white rounded-lg shadow-md w-full">
          <div className="flex  items-start lg:justify-between  mb-4 lg:flex-row flex-col gap-4">
            <h2 className="text-lg font-semibold">Farmers List</h2>
            {/* <button
              className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
              onClick={() =>
                navigate(
                  `/operation/cooperative-management/add-farmer/${cooperativeId}`
                )
              }
            >
              <PlusCircle size={16} /> Add Farmer
            </button> */}
          </div>
          </div>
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
            ): (
              <>
                <div className="space-y-2">
                  {
              paginatedFarmers.map((farmer: Farmers, index: number) => (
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
                        {farmer?.phoneNumber}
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

                        {/* update farmer profile */}
                        {/* <button
                          onClick={() =>
                            navigate(
                              `/operation/settings/farmer-profile?farmer=${farmer.userId}`
                            )
                          }
                          className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                        >
                          Update Profile
                          <User2Icon size={16} />
                        </button> */}
                        {/* capture image */}
                        {/* <button
                          onClick={() =>
                            navigate(
                              `/operation/cooperative-management/capture-image/${farmer.userId}`
                            )
                          }
                          className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                        >
                          Capture Image
                          <Camera size={16} />
                        </button> */}
                        {/* Capture coordinates  */}
                        {/* <button
                          onClick={() =>
                            navigate(
                              `/operation/cooperative-management/capture-coordinates/${farmer.id}`
                            )
                          }
                          className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                        >
                          Capture Coordinates
                          <MapPin size={16} />
                        </button> */}
<button
                          onClick={() =>
                            navigate(
                              `/operation/transaction-management/view-transaction?farmerId=${farmer.id}`
                            )
                          }
                          className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                        >
                          View Transaction Record
                          <User2Icon size={16} />
                        </button>
                        <button
                                onClick={() =>
                                  navigate(
                                    `/operation/transaction-management/log-transaction?farmerId=${farmer.id}&agentId=${agentId}`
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

export default FarmersByAgent;
