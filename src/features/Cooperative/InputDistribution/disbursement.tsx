import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

import { agentManagementApis } from "@/services/agent";
import { SubscriptionInterests } from "@/services/subscriptions/types";
import { selectBusinessCode, selectBusinessName } from "@/states/slices/businessReducer";
import { PlusCircle, Search, User, } from "lucide-react";
import moment from "moment";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const LogDisbursement = () => {
  const navigate = useNavigate();

  const businessCode = useSelector(selectBusinessCode);
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [subscription, setSubscription] = useState<SubscriptionInterests[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage] = useState("");
 const businessName = useSelector(selectBusinessName);

  //get  summary
  const getSubscriptions = async () => {
    try {
      const params = {
        businessCode: businessCode,
        env: import.meta.env.VITE_ENV,
      };
      const response = await agentManagementApis.subscriptionByAgentForDistribution(params);
      setSubscription(response.data);
      setIsLoading(false);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getSubscriptions();
  }, []);
  //paginated subscription
  const paginatedInterest = subscription?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );
  //total pages
  const totalPages = Math.ceil(subscription?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Input Subscription Management</h1>
        <div className="relative w-96">
          <input
            type="text"
            placeholder={`Search anything in ${businessName}`}
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          />
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
      </div>



      {/* Farmers table*/}
      <div className="flex gap-4 mb-6">
        <div className="p-6 bg-white rounded-lg shadow-md">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Subscription List</h2>
            <button
              className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
              onClick={() =>
                navigate("/agent/input-distribution/disbursement")
              }
            >
              <PlusCircle size={16} /> Disburse Input
            </button>
          </div>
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
            ) : paginatedInterest.length > 0 ? (
              paginatedInterest.map((interest: SubscriptionInterests, index: number) => (
                <div
                  key={index}
                  className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm"
                >
                  <User
                    size={30}
                    className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
                  />
                  <div className="flex-1 flex flex-col gap-2">
                    <p className="text-[#222222] text-[14px] font-medium">
                      <span className="font-semibold">Name:</span> {interest.farmerName}
                    </p>
                    <div className="flex items-center gap-6  ">

                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Bundle Name:</span>{" "}
                        {interest.interestedBundleName}
                      </p>
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Quantity:</span>{" "}
                        {interest?.quantityOfInterest}
                      </p>
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Location:</span>{" "}
                        {interest.location}
                      </p>
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Interest Indicated On:</span>{" "}
                        {moment(interest.onBoardedOn).format("DD/MM/YYYY | hh:mm A")}
                      </p>
                      <p className={`text-[14px] ${interest.status === 0 ? 'text-red-500' : 'text-green-500'}`}>
                        <span className="font-semibold">Subscription Status:</span>
                        {interest.paymentStatus}
                      </p>
                    </div>
                  </div>

                </div>
              ))
            ) : (
              <div className="flex justify-center items-center h-screen">
                <div className="text-2xl font-semibold">No Record found</div>
              </div>
            )}

            {/*popup */}
            {popupVisible && (
              <div className="fixed inset-0 flex items-center justify-center bg-gray-500 bg-opacity-50">
                <div className="bg-white p-6 rounded-lg shadow-lg max-w-xs">
                  <p>{popupMessage}</p>
                  <button onClick={() => setPopupVisible(false)} className="mt-4 px-4 py-2 bg-green-500 text-white rounded-lg">
                    Close
                  </button>
                </div>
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
    </div>
  );
}
export default LogDisbursement;
