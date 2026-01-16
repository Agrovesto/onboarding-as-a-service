import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

import { agentManagementApis } from "@/services/agent";
import { SubscriptionInterests } from "@/services/subscriptions/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, MoreVertical, PlusCircle, Search, User, UserPlus } from "lucide-react";
import moment from "moment";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const InputSubscription = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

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
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [dataAvailable, setDataAvailable] = useState(true);
  const [search, setSearch] = useState("");
  //get cooperative summary
  const getSubscriptions = async (page = 1) => {
    try {
      const params = {
        businessCode: businessCode,
        env: import.meta.env.VITE_ENV,
        pageNumber: page,
        pageSize,
      };
      const response = await agentManagementApis.subscriptionByAgent(params);
    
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
      setDataAvailable(false);
    } finally {
      setIsLoading(false);
    } 
  };

  useEffect(() => {
    getSubscriptions(pageNumber);
  }, [pageNumber]);

  //paginated subscription
  const filteredTransaction = subscription.filter((transaction) => {
    const lowerSearch = search.toLowerCase();
    return (
      transaction.farmerName?.toLowerCase().includes(lowerSearch) ||
      transaction.location?.toLowerCase().includes(lowerSearch) ||
      transaction.interestedBundleName?.toLowerCase().includes(lowerSearch) 
    );
  });
  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };
  const handleConfirmPayment = async (farmerUserId: string, interestedBundleId: number) => {
    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV
      };
      const payload = {
        farmerUserId,
        interestedBundleId,
      };
      const response = await agentManagementApis.confirmPayment(
        params, payload
      );
      if (response.succeeded) {
        setPopupMessage('Input Subscription payment was success, user now eligible to receive input');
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
        <h2 className="text-lg font-semibold">{totalTransactions} Subscription List</h2>
        <div className="relative w-full lg:w-96">
          <input
            type="text"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by bundle name, Location, farmer"
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          />
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div><button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() =>
            navigate("/agent/input-subscription/new-subscription")
          }
        >
          <PlusCircle size={16} /> Add New Subscription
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
               (interest: SubscriptionInterests, index: number) => (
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
                    {interest.status === 0 && (
  <p className="text-[14px] text-red-500">
    <span className="font-semibold">Payment Status:</span>
    {interest.paymentStatus}
  </p>
)}
<p className="text-[#222222] text-[14px]">
  <span className="font-semibold">
    {interest.paymentStatus === "AllowedDebit" || interest.paymentStatus === "Paid"
      ? "Equity Paid"
      : "Expected Equity Fee"}
    :
  </span>{" "}
  {interest?.expectedTotalEquityPrice.toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
  })}
</p>

                     {(() => {
  const isApproved = interest.subscriptionStatus === "Approved";
  const isPaidOrAllowed = interest.paymentStatus === "AllowedDebit" || interest.paymentStatus === "Paid";
  const effectiveBalance = isApproved && isPaidOrAllowed
    ? interest.accountBalance - interest.totalEquityPaid
    : interest.accountBalance;

  return effectiveBalance > 0 && (
    <p className={`${effectiveBalance < interest.expectedEquityPricePerBundle ? "text-red-500" : "text-green-500"}`}>
      <span className="font-semibold">Balance:</span> {effectiveBalance.toLocaleString("en-NG", { style: "currency", currency: "NGN" })}
    </p>
  );
})()}

                   </div>
                 </div>
                 {interest.status === 0 && (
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
                           onClick={() => handleConfirmPayment(interest.farmerUserId, interest.interestedBundleId)}
                           className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700 flex items-center gap-2"
                         >
                           Confirm Payment
                           <UserPlus size={16} />
                         </button>
   
                       </div>
                     )}
   
                   </div>
                 )}
   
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

export default InputSubscription;
