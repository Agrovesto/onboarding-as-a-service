/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useState } from "react";
import { UserPlus, Pin, ArrowLeft, Search, ViewIcon } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import overviewApis from "@/services/admin/overview/overviewApis";
import { OverviewSummary } from "@/services/admin/overview/types";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { MoreVertical, Trash, User, File } from "lucide-react";
import moment from "moment";
import { Farmers } from "@/services/admin/farmers/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { API } from "@/config";
import { agentManagementApis } from "@/services/agent";
import FarmerProfileModal from "@/components/ui/FarmerProfile";
import toast from "react-hot-toast";
const AgentFarmerList = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const [searchParams] = useSearchParams();
  const agent = searchParams.get("userId");
  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const businessCode = useSelector(selectBusinessCode);

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [search, setSearch] = useState("");
  const [summaries, setSummary] = useState<OverviewSummary>(
    {} as OverviewSummary
  );
  const [isLoading, setIsLoading] = useState(true);
  const [farmers, setFarmers] = useState<Farmers[]>([]);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  //get all summary
  const getSummary = async () => {
    const params = {
      env: import.meta.env.VITE_ENV,
      businessCode: businessCode,
    };
    const response = await overviewApis.getOverviewSummary(params);
    setSummary(response.data);
    setIsLoading(false);
  };
  useEffect(() => {
    getSummary();
  }, []);

  const getFarmers = async () => {
    const params = {
      pageSize: pageSize,
      pageNumber: pageNumber,

      userId: agent,
      businessCode: businessCode,
    };
    const response = await agentManagementApis.farmersByAgent(params);
    setFarmers(response.data);
    setIsLoading(false);
  };

  useEffect(() => {
    getFarmers();
  }, [pageSize, pageNumber]);

  const filteredFarmers = farmers.filter((farmer) => {
    const lowerSearch = search.toLowerCase();
    return (
      farmer.name?.toLowerCase().includes(lowerSearch) ||
      farmer.nin?.toLowerCase().includes(lowerSearch) ||
      farmer.state?.toLowerCase().includes(lowerSearch)
    );
  });

  //paginated farmers

  //total pages
  const totalPages = Math.ceil(filteredFarmers?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };
const [isDownloading, setIsDownloading] = useState(false);

  const handleExportData = async () => {
    const params = {
      businessCode,
      env: import.meta.env.VITE_ENV,
    };

    try {
      setIsDownloading(true);

      const response = await API.get(`api/business/farmers-by-business`, {
        params,
        responseType: "blob", 
      });

      const contentDisposition = response.headers["content-disposition"];
      let fileName = "farmer.xlsx";

      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match?.[1]) {
          fileName = match[1];
        }
      }

      const blob = new Blob([response.data], {
        type: response.headers["content-type"] || "application/octet-stream",
      });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
      toast.success("Download complete!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to download file");
    } finally {
      setIsDownloading(false);
    }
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
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold">
          Farmer Management
        </h2>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium  hover:bg-green-200 mb-6">
        <PageSummaryCard
          title="Total Cooperative"
          value={summaries.totalCooperative}
        />
        <PageSummaryCard title="Total Farmers" value={summaries.totalFarmer} />
      </div>

      {/* Farmers table*/}
      <div className="p-6 bg-white rounded-lg shadow-md">
        <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
          <h2 className="text-lg font-semibold">Farmer List</h2>
          <div className="relative w-full lg:w-96">
            <input
              type="text"
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, nin, state"
              className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
            />
            <Search className="absolute top-2 left-3 text-gray-500" size={20} />
          </div>
          {/* <button
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
            onClick={() => navigate("add-farmer")}
          >
            Add Farmer
          </button> */}
          <button
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
            onClick={() =>
              navigate(`/business/farm-visitation-management/coordinates`)
            }
          >
            View farm coordinates
          </button>
           <button
      className={`flex items-center gap-2 px-4 py-2 font-medium rounded-lg ${
        isDownloading
          ? "bg-gray-200 text-gray-500 cursor-not-allowed"
          : "bg-green-100 text-green-700 hover:bg-green-200"
      }`}
      onClick={handleExportData}
      disabled={isDownloading}
    >
      <File size={16} /> {isDownloading ? "Downloading..." : "Export Data"}
    </button></div>
        <div className="space-y-2">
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
          ) : filteredFarmers.length > 0 ? (
            filteredFarmers.map((farmer: Farmers, index: number) => (
              <div
                key={index}
                className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4"
              >
                {farmer.farmerImage ? (
                  <img
                    src={farmer.farmerImage}
                    alt={farmer.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                ) : (
                  <User
                    size={30}
                    className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
                  />
                )}

                <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">
                  <p className="text-[#222222] text-[14px] font-medium">
                    <span className="font-semibold">Name:</span> {farmer.name}
                  </p>
                  <p className="text-[#222222] text-[14px]">
                    <span className="font-semibold">NIN:</span> {farmer?.nin}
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
                      <span className="font-semibold">Cooperative:</span>{" "}
                      {farmer.cooperativeName}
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
                      <button
                        onClick={() => setSelectedUserId(farmer.userId)}
                        className="btn btn-primary"
                      >
                        View Farmer Detail
                        <ViewIcon size={16} />
                      </button>

                      {selectedUserId && (
                        <FarmerProfileModal
                          farmerUserId={selectedUserId}
                          isOpen={true}
                          onClose={() => setSelectedUserId(null)}
                        />
                      )}
                      <button
                        onClick={() =>
                          navigate(
                            `/business/cooperative-and-farmer-management/farm-detail?farmerId=${farmer.id}`
                          )
                        }
                        className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2"
                      >
                        View Farm Layout
                        <Pin size={30} />
                      </button>
                      {farmer.belongToCooperativeId === 0 && (
                        <button
                          onClick={() =>
                            navigate(
                              `/business/cooperative-and-farmer-management/assignFarmer?farmerId=${farmer.id}`
                            )
                          }
                          className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2"
                        >
                          Assign Farmer
                          <UserPlus size={16} />
                        </button>
                      )}

                      <button className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2">
                        Delete Farmer
                        <Trash size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="flex justify-center items-center h-screen">
              <div className="text-2xl font-semibold">No agents found</div>
            </div>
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

export default AgentFarmerList;
