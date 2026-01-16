/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useState } from "react";
import { Search, UserPlus, Pin } from "lucide-react";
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
import { MoreVertical, Trash, User } from "lucide-react";
import moment from "moment";
import { Farmers } from "@/services/admin/farmers/types";
import { Cooperatives } from "@/services/admin/cooperatives/types";
import { operationApis } from "@/services/operation";
import { selectBusinessName } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
const CooperativeManagement = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const [dataAvailable, setDataAvailable] = useState(true);
  const [searchParams] = useSearchParams();
  const agentId = searchParams.get("agentId");
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);

  const [cooperatives, setCooperatives] = useState<Cooperatives[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [search, setSearch] = useState("");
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

  const filteredCooperatives = cooperatives.filter((cooperative) => {
    return cooperative.name.toLowerCase().includes(search.toLowerCase());
  });

  //paginated farmers
  const paginatedCooperatives = filteredCooperatives?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil(filteredCooperatives?.length / pageSize);

  //get cooperative summary
  const getCooperative = async () => {
    try {
      const response = await operationApis.cooperativeByAgent({
        pageSize,
        pageNumber,
        agentId: agentId as string,
      });
      if (!response.data || response.data.length === 0) {
        setDataAvailable(false);
      } else {
        setCooperatives(response.data);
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
    getCooperative();
  }, []);

  const totalCooperatives = cooperatives.length;
  const totalFarmers = farmers.length;

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };

  return (
    <div className="p-6 bg-white lg:min-h-screen min-h-fit mt-2 lg:mt-0">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 lg:flex-row flex-col gap-4">
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Cooperative and Farmer Management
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

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
        <PageSummaryCard title="Total Cooperative" value={totalCooperatives} />
        <PageSummaryCard title="Total Farmers" value={totalFarmers} />
      </div>

      {/* Farmers table*/}
      <div className="flex gap-4 mb-6">
        <div className="p-6 bg-white rounded-lg shadow-md w-full">
          <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
            <h2 className="text-lg font-semibold">Cooperative List</h2>
            {/* <button
              className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
              onClick={() =>
                navigate("/operation/cooperative-management/add-cooperative")
              }
            >
              <PlusCircle size={16} /> Add Cooperative
            </button> */}
          </div>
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
                  {/* agents */}
                  {paginatedCooperatives.map(
                    (cooperative: Cooperatives, index: number) => (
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
                            <span className="font-semibold">Name:</span>{" "}
                            {cooperative.name}
                          </p>
                          <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Contact:</span>{" "}
                              {cooperative?.phoneNumber}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">State:</span>{" "}
                              {cooperative.state}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">LGA:</span>{" "}
                              {cooperative.lga}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Location:</span>{" "}
                              {cooperative.location}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Onboarded On:</span>{" "}
                              {moment(cooperative.onBoardedOn).format(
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
                              <button
                                onClick={() =>
                                  navigate(
                                    `/operation/cooperative-management/farmers-by-cooperative?agentId=${agentId}&cooperativeId=${cooperative.id}`
                                  )
                                }
                                className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2"
                              >
                                View Farmers
                                <Pin size={30} />
                              </button>
                              <button className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2">
                                Delete Farmer
                                <Trash size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  )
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

      </div>
    </div>
  );
};

const PageSummaryCard = (props: { title: string; value: number }) => {
  return (
    <div className="bg-gray-100 p-4 rounded-lg shadow-sm">
      <UserPlus size={16} />
      <p className="text-gray-600">{props.title}</p>
      <h2 className="text-xl font-semibold">{props.value}</h2>
    </div>
  );
};

export default CooperativeManagement;
