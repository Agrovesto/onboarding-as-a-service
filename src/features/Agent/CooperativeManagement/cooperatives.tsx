/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useState } from "react";
import {
  Search,
  PlusCircle,
  Pin,
  MoreVertical,
  Trash,
  User,
  LocateIcon,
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
import { Farmers } from "@/services/admin/farmers/types";
import { agentManagementApis } from "@/services/agent";
import { Cooperatives } from "@/services/admin/cooperatives/types";
import { useSelector } from "react-redux";
import {
  selectBusinessCode,
  selectBusinessName,
} from "@/states/slices/businessReducer";

const AgentCooperative = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const businessName = useSelector(selectBusinessName);

  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [cooperatives, setCooperatives] = useState<Cooperatives[]>([]);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dataAvailable, setDataAvailable] = useState(true);
  const [search, setSearch] = useState("");

  // Close dropdown when clicking outside
  useEffect(() => {
    const closeDropdown = () => setDropdownIndex(null);
    document.addEventListener("click", closeDropdown);
    return () => document.removeEventListener("click", closeDropdown);
  }, []);
  console.log(farmers);

  const toggleDropdown = (e: any, index: number) => {
    e.stopPropagation();
    setDropdownIndex(dropdownIndex === index ? null : index);
  };

  // Load farmers
  const getFarmersByAgent = async () => {
    try {
      const response = await agentManagementApis.farmersByAgent({
        pageSize,
        pageNumber,
        userId: "",
        businessCode,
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

  // Load Cooperatives
  const getCooperative = async () => {
    try {
      const response = await agentManagementApis.cooperativeByAgent({
        pageSize,
        pageNumber,
        agentId: "1",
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

  const filteredCooperatives = cooperatives.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedCooperatives = filteredCooperatives.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  const totalPages = Math.ceil(filteredCooperatives.length / pageSize);

  const handlePageChange = (page: number) => setPageNumber(page);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <h1 className="text-2xl font-semibold">
          Cooperative & Farmer Management
        </h1>

        <div className="relative w-full lg:w-96">
          <input
            type="text"
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search anything in ${businessName}`}
            className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-xl bg-white shadow-sm focus:ring-green-500 focus:border-green-500"
          />
          <Search className="absolute top-2.5 left-3 text-gray-500" size={18} />
        </div>
      </div>

      {/* Summary Cards */}
      {/* <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <SummaryCard title="Total Cooperatives" value={cooperatives.length} />
        <SummaryCard title="Total Farmers" value={farmers.length} />
      </div> */}

      {/* Main Container */}
      <div className="bg-white shadow-md rounded-xl p-6 border border-gray-100">
        {/* Header Buttons */}
        <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
          <h2 className="text-lg font-semibold">Cooperative List</h2>

          <div className="flex gap-3">
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 shadow"
              onClick={() =>
                navigate("/agent/cooperative-management/add-cooperative")
              }
            >
              <PlusCircle size={16} /> Add Cooperative
            </button>

            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-100 text-green-700 hover:bg-green-200"
              onClick={() => navigate("/agent/farm-visitation/farm-plots")}
            >
              View All Plots
              <LocateIcon size={16} />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: pageSize }).map((_, index) => (
              <div
                key={index}
                className="h-16 bg-gray-200 animate-pulse rounded-lg"
              ></div>
            ))}
          </div>
        ) : !dataAvailable ? (
          <div className="flex justify-center items-center h-40 text-gray-500 text-xl">
            No Record Found
          </div>
        ) : (
          <>
            {/* Cooperative Rows */}
            <div className="space-y-3">
              {paginatedCooperatives.map((cooperative, index) => (
                <div
                  key={index}
                  className="bg-gray-50 border border-gray-200 p-4 rounded-xl flex items-start gap-4 relative hover:shadow-md transition"
                >
                  <div className="bg-green-100 text-green-700 p-2 rounded-full">
                    <User size={24} />
                  </div>

                  <div className="flex-1 space-y-1">
                    <p className="font-semibold text-gray-800">
                      {cooperative.name}
                    </p>

                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 text-sm text-gray-700">
                      <span>
                        <b>Contact:</b> {cooperative.phoneNumber}
                      </span>
                      <span>
                        <b>State:</b> {cooperative.state}
                      </span>
                      <span>
                        <b>LGA:</b> {cooperative.lga}
                      </span>
                      <span>
                        <b>Location:</b> {cooperative.location}
                      </span>
                      <span>
                        <b>Onboarded:</b>{" "}
                        {moment(cooperative.onBoardedOn).format(
                          "DD/MM/YYYY | hh:mm A"
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Menu */}
                  <div className="relative">
                    <button
                      className="p-2 rounded-lg hover:bg-gray-100"
                      onClick={(e) => toggleDropdown(e, index)}
                    >
                      <MoreVertical size={20} />
                    </button>

                    {dropdownIndex === index && (
                      <div className="absolute right-0 mt-2 w-44 bg-white rounded-lg shadow-lg border z-20">
                        <button
                          onClick={() =>
                            navigate(
                              `/agent/cooperative-management/farmers-by-cooperative/${cooperative.id}`
                            )
                          }
                          className="flex w-full text-left px-4 py-2 hover:bg-gray-100 gap-2 items-center"
                        >
                          <Pin size={16} /> View Farmers
                        </button>

                        <button className="flex w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 gap-2 items-center">
                          <Trash size={16} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination className="mt-6">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      disabled={pageNumber === 1}
                      onClick={() => handlePageChange(pageNumber - 1)}
                    />
                  </PaginationItem>

                  <PaginationItem>
                    <PaginationLink>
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
            )}
          </>
        )}
      </div>
    </div>
  );
};

// const SummaryCard = ({ title, value }: { title: string; value: number }) => (
//   <div className="bg-white p-5 rounded-xl shadow flex flex-col gap-1 border border-gray-100">
//     <UserPlus size={20} className="text-green-600 mb-1" />
//     <p className="text-gray-500 text-sm">{title}</p>
//     <h2 className="text-2xl font-bold">{value}</h2>
//   </div>
// );

export default AgentCooperative;
