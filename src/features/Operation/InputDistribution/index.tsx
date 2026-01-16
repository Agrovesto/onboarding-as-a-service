import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

import { agentManagementApis } from "@/services/agent";
import { SubscriptionInterests } from "@/services/subscriptions/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, MoreVertical, User, UserPlus } from "lucide-react";
import moment from "moment";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const InputDistribution = () => {
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const navigate = useNavigate();
  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const businessCode = useSelector(selectBusinessCode);
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [subscription, setSubscription] = useState<SubscriptionInterests[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");


  //get  summary
  const getSubscriptions = async () => {
    try {
      const params = {
        businessCode: businessCode,
        env: import.meta.env.VITE_ENV,
      };
      const response = await agentManagementApis.subscriptionByAgentForDistribution(params);
      setSubscription(response.data);
      console.log('subscription' + subscription)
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

  const handleConfirmDisbursement = async (farmerUserId: string, interestedBundleId: number, reference: string) => {
    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV
      };
      const payload = {
        farmerUserId,
        interestedBundleId,
        reference
      };
      const response = await agentManagementApis.confirmPayment(
        params, payload
      );
      if (response.succeeded) {
        setPopupMessage('User has been given input');
        setPopupVisible(true);
      }

    } catch (error) {
      setPopupMessage("An error occurred while confirming the payment.");
      setPopupVisible(true);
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
        <h2 className="text-lg font-semibold">Input Subscription Management</h2>

      </div>
      <div className="space-y-2">

        {isLoading ? (
          <div className="text-center">Loading...</div>
        ) : subscription === null ? (
          <div className="flex justify-center items-center h-40">
            <div className="text-2xl font-semibold">No Record Found</div>
          </div>
        ) : (
          paginatedInterest.map((interest: SubscriptionInterests, index: number) => (
            <div
              key={index}
              className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4" >
              <User size={30} className="text-green-700" />
              <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">
                <p className="text-[#222222] text-[14px] font-medium">
                  <span className="font-semibold">Name:</span> {interest.farmerName}
                </p>
                <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">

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
                      onClick={() => handleConfirmDisbursement(interest.farmerUserId, interest.interestedBundleId, interest.reference)}
                      className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700 flex items-center gap-2"
                    >
                      Disburse Input
                      <UserPlus size={16} />
                    </button>

                  </div>
                )}

              </div>

              {/*popup */}
              {popupVisible && (
                <div className="fixed inset-0 flex items-center justify-center bg-gray-500 bg-opacity-50">
                  <div className="bg-white p-6 rounded-lg shadow-lg max-w-xs">
                    <p>{popupMessage}</p>
                    <button
                      onClick={() => setPopupVisible(false)}
                      className="mt-4 px-4 py-2 bg-green-500 text-white rounded-lg">
                      Close
                    </button>
                  </div>
                </div>
              )}

            </div>

          ))
        )}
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

      </div></div>
  );
};

export default InputDistribution;
