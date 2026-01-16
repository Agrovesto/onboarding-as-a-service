import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import subscriptionApis from "@/services/subscriptions/subscriptionApis";

import { Disbursements } from "@/services/subscriptions/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft,  User, Search, Pin, MoreVertical } from "lucide-react";
import moment from "moment";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { API } from "@/config";
import farmerApis from "@/services/admin/farmers/farmerApis";
import { Farmers } from "@/services/admin/farmers/types";
const BundleDistribution = () => {
  const navigate = useNavigate();

  const businessCode = useSelector(selectBusinessCode);
  const [pageSize] = useState(10);
  const [pageNumber, setPageNumber] = useState(1);
  const [subscription, setSubscription] = useState<Disbursements[]>([]);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [dataAvailable, setDataAvailable] = useState(true);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [farmerDetails, setFarmerDetails] = useState<Farmers>();
  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  //get  summary
  const getDisbursement = async (page = 1) => {
    try {
      const params = {
        businessCode: businessCode,
        env: import.meta.env.VITE_ENV,
        pageNumber: page,
        pageSize,
      };
      const response = await subscriptionApis.disbursement(params);
      if (!response.data || response.data.length == 0) {
        setDataAvailable(false);
        setSubscription([]);
      } else {
        setSubscription(response.data);
        setTotalPages(response.totalPages);
        setTotalTransactions(response.count);
        setDataAvailable(true);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    getDisbursement(pageNumber);
  }, [pageNumber]);

  //paginated subscription
  const filteredTransaction = subscription.filter((transaction) => {
    const lowerSearch = search.toLowerCase();
    return (
      transaction.farmerName?.toLowerCase().includes(lowerSearch) ||
      transaction.reference?.toLowerCase().includes(lowerSearch) ||
      transaction.interestedBundleName?.toLowerCase().includes(lowerSearch)
    );
  });
  //handle page change
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setPageNumber(page);
    }
  };

  const handleExportData = async () => {
    const params = {
      businessCode: businessCode,
      env: import.meta.env.VITE_ENV,
    };
    console.log("Exporting data");
    try {

      ///Disbursement
      const response = await API.get(`api/report/download-farmer`, {
        params,
        responseType: "blob", // 👈 critical for file download
      });
      const contentDisposition = response.headers["content-disposition"];
      let fileName = "farmer.xlsx"; // Default fallback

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
    } catch (error) {
      console.log(error);
    }
  };


  const ViewFarmerImage = async (imageKey: string, userId: string) => {
    try {
      const params = {
        businessCode: businessCode,
        env: import.meta.env.VITE_ENV,
        imageKey: imageKey,
        userId: userId
      };
      const response = await farmerApis.getFarmerDetailwithImage(params);
      setFarmerDetails(response.data);
      setIsModalOpen(true);

    } catch (error) {
      console.error("Failed to fetch farmer details:", error);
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
      <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
        <h2 className="text-lg font-semibold"> {totalTransactions} Subscriptions</h2>
        <div className="relative w-full lg:w-96">
          <input
            type="text"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by bundle name, reference, farmer"
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          />
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={handleExportData}
        >
          {/* <File size={16} /> Export Data */}
        </button>
      </div>
      <div className="space-y-2">
        {/* agents */}
        {isLoading ? (
          <div className="space-y-2">
            <h2> Loading...</h2>
            {Array.from({ length: pageSize }).map((_, index) => (
              <div
                key={index}
                className="p-4 bg-gray-200 animate-pulse rounded-lg h-16 w-full"
              >

              </div>
            ))}
          </div>
        ) : !dataAvailable ? (
          <div className="flex justify-center items-center h-40">
            <div className="text-2xl font-semibold">No Record Found</div>
          </div>
        ) : (
          <>
            <div className="space-y-2">

              {/* agents */}
              {filteredTransaction.map(
                (interest: Disbursements, index: number) => (
                  <div
                    key={index}
                    className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4" >
                    <User size={30} className="text-green-700" />
                    <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">
                      <p className="text-[#222222] text-[14px] font-medium">
                        <span className="font-semibold">Farmer Name:</span>
                        {interest.farmerName}
                      </p>
                      <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">

                        <p className="text-[#222222] text-[14px]">
                          <span className="font-semibold">Bundle Name:</span>{" "}
                          {interest.interestedBundleName}
                        </p>
                        <p className="text-[#222222] text-[14px]">
                          <span className="font-semibold">Quantity:</span>{" "}
                          {interest?.totalQuantityPaidFor}
                        </p>
                        <p className="text-[#222222] text-[14px]">
                          <span className="font-semibold">Reference:</span>{" "}
                          {interest?.reference}
                        </p>

                        <p className="text-[#222222] text-[14px]">
                          <span className="font-semibold">Interest Indicated On:</span>{" "}
                          {moment(interest.disbursedOn).format("DD/MM/YYYY | hh:mm A")}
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
                            onClick={() => ViewFarmerImage(interest.inputCollectedByPictureOf, interest.farmerUserId)}
                            className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2"
                          >
                            View Farmer Image
                            <Pin size={30} />
                          </button>
                          {/* Modal */}
                          {isModalOpen && farmerDetails && (
                            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                              <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
                                <h2 className="text-xl font-semibold mb-4">Farmer Details</h2>
                                <p><strong>Name:</strong> {farmerDetails.name}</p>
                                <p><strong>Phone:</strong> {farmerDetails.phoneNumber}</p>

                                <p><strong>Cooperative:</strong> {farmerDetails.cooperativeName}</p>
                                <img
                                  src={farmerDetails.farmerImage}
                                  alt="Farmer"
                                  className="w-full h-auto mt-4 rounded-md border"
                                />
                                <button
                                  onClick={() => setIsModalOpen(false)}
                                  className="mt-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                                >
                                  Close
                                </button>
                              </div>
                            </div>
                          )}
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
                  <PaginationLink
                    onClick={() => handlePageChange(pageNumber)}
                  >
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
  );
};

export default BundleDistribution;
