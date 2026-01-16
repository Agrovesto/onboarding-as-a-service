import DisbursementWithCapture from "@/components/ui/imageCapture";
import Modal from "@/components/ui/modal";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import Receipt from "@/components/ui/Receipt";
import { BundlePackage } from "@/services/admin/bundlemgt/types";

import { agentManagementApis } from "@/services/agent";
import { AccountDetails } from "@/services/agent/type";
import subscriptionApis from "@/services/subscriptions/subscriptionApis";
import { SubscriptionInterests } from "@/services/subscriptions/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, MoreVertical, PlusCircle, Search, User, UserPlus } from "lucide-react";
import moment from "moment";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

const InputSubscription = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const businessCode = useSelector(selectBusinessCode);
  const [pageSize] = useState(10);
  const [pageNumber, setPageNumber] = useState(1);
  const [subscription, setSubscription] = useState<SubscriptionInterests[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [dataAvailable, setDataAvailable] = useState(true);
  const [search, setSearch] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showDisbursementModal, setShowDisbursementModal] = useState(false);
  const [disbursementImage, setDisbursementImage] = useState<string | null>(null);
  const [selectedInterest, setSelectedInterest] = useState<SubscriptionInterests | null>(null);
 const [showModal, setShowModal] = useState(false);
  const [accountDetails, setAccountDetails] = useState<AccountDetails>();
const [confirmingPaymentId, setConfirmingPaymentId] = useState<string | null>(null);
const [showOtherCosts, setShowOtherCosts] = useState(false);
 
  const [receiptData, setReceiptData] = useState<{
    company: any;
    bundle: any;
    cooperative: any;
    farmer: any;
    //billing: BillingInfo;
    inputs: BundlePackage[];
    others: any[];

    subscription: any;
  } | null>(null);

  //get cooperative summary
  const getSubscriptions = async (page = 1) => {
    try {
      const params = {
        businessCode: businessCode,
        env: import.meta.env.VITE_ENV,
        pageNumber: page,
        pageSize,
      };
      const response = await agentManagementApis.subscriptionByCooperative(params);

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
      transaction.reference?.toLowerCase().includes(lowerSearch) ||
      transaction.interestedBundleName?.toLowerCase().includes(lowerSearch)
    );
  });
  //total pages
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setPageNumber(page);
    }
  };

  const handleConfirmPayment = async (farmerUserId: string, interestedBundleId: number) => {
     setConfirmingPaymentId(`${farmerUserId}-${interestedBundleId}`);
    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV
      };
      const payload = {
        farmerUserId,
        interestedBundleId,
      };
      const response = await agentManagementApis.confirmPayment(params, payload);
      
      if (response.succeeded) {
        toast.success("Payment was successful!");
        await getSubscriptions(pageNumber);
      }
    } catch (error) {
     toast.error("An error occurred while confirming the payment.");
   

    }
    finally {
      setConfirmingPaymentId(null);
    }
  };
  const componentRef = useRef<HTMLDivElement>(null);
  const handleDownload = async () => {
    const element = componentRef.current;
    if (!element) return;

    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save("receipt.pdf");
  };
  // const handlePrint = useReactToPrint({
  //   content: () => componentRef.current,
  // });

  useEffect(() => {
    if (showReceipt) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  }, [showReceipt]);
  const handleDisplayReceipt = async (farmerUserId: string, reference: string) => {
    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV
      };
      const payload = {
        farmerUserId,
        reference,
      };
      const response = await subscriptionApis.subscriptionReceipt(params, payload);

      if (response.succeeded) {
        setReceiptData({
          company: {
            name: response.data.businessName,
            logo: response.data.businessLogo,
            phone: response.data.businessPhoneNumber,
            address: "123 Green Way",
            state: "Lagos",
            email: "info@agrovesto.com"
          },
          bundle: response.data,

          farmer: response.data.farmer,
          cooperative: response.data.cooperative,
          inputs: response.data.bundlePackage,
          others: response.data.otherBundlePaymentCosts,
          subscription: response.data.subscriptionInterest
        });

        // Show receipt directly (optional, based on UX)
        setShowReceipt(true);

      }
    } catch (error) {
    toast.error("An error occurred while confirming the payment.");
   

    }
    finally {
      setIsConfirming(false);
    }
  };


  const fetchPaymentSlip = async (interest: SubscriptionInterests) => {
    
  
    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV
      };
      const response = await agentManagementApis.fetchPaymentSlip(params, interest);
       
      const accountNumber = response?.data?.accountNumber;
  
      if (accountNumber) {
        setAccountDetails(response.data);
        setShowModal(true);
        toast.success("Interest added successfully");
      } 
      else if (!accountNumber) {
        toast.error("Account details not found. Please update farmer profile.");
        navigate(`/cooperative/settings/farmer-profile?farmer=${interest.farmerUserId}`);
      } 
      else {
        toast.error("Could not retrieve details");
      }
  
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || "An error occurred";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };
     const toggleOtherCosts = () => {
    setShowOtherCosts((prev) => !prev);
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
          onClick={() =>
            navigate("/cooperative/input-subscription/new-subscription")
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
                     
                      <p className="text-[#222222] text-[14px]">
                          <span className="font-semibold">Bundle Name:</span>{" "}
                          {interest.interestedBundleName}
                        </p> 
                      <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">

                       <p className="text-[#222222] text-[14px] font-medium">
                        <span className="font-semibold">Name:</span> {interest.farmerName}
                      </p>
                        <p className="text-[#222222] text-[14px]">
                          <span className="font-semibold">Quantity:</span>{" "}
                          {interest?.quantityOfInterest} hectare
                        </p>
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

                        <p className="text-[#222222] text-[14px]">
                          <span className="font-semibold">Reference:</span>{" "}
                          {interest?.reference}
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

                        <p className={`text-[14px] ${interest.subscriptionStatus === 'Rejected' ? 'text-red-500' : 'text-green-500'}`}>
                          <span className="font-semibold">Subscription Status:</span>
                          {interest.subscriptionStatus}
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

                    <div className="relative">
                      <button
                        className="p-2 rounded-full hover:bg-green-100"
                        onClick={() => toggleDropdown(index)}
                      >
                        <MoreVertical size={20} />
                      </button>
                      {dropdownIndex === index && (
                        <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10 space-y-2">
                          {interest.status === 0 ? (
                           
                        <button
    onClick={() => handleConfirmPayment(interest.farmerUserId, interest.interestedBundleId)}
    className={`w-full px-4 py-2 text-left flex items-center gap-2 ${confirmingPaymentId === `${interest.farmerUserId}-${interest.interestedBundleId}`
        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
        : "hover:bg-green-50 hover:text-green-700"
      }`}
    disabled={confirmingPaymentId === `${interest.farmerUserId}-${interest.interestedBundleId}`}
  >
    {confirmingPaymentId === `${interest.farmerUserId}-${interest.interestedBundleId}` ? "Processing..." : "Confirm Payment"}
    {confirmingPaymentId !== `${interest.farmerUserId}-${interest.interestedBundleId}` && <UserPlus size={16} />}
  </button>
                        ) : (
                            <button
                              onClick={() => handleDisplayReceipt(interest.farmerUserId, interest.reference)}
                              className={`w-full px-4 py-2 text-left flex items-center gap-2 ${isConfirming
                                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                  : "hover:bg-green-50 hover:text-green-700"
                                }`}
                              disabled={isConfirming}
                            >
                              {isConfirming ? "Processing..." : "View Receipt"}
                              {!isConfirming && <UserPlus size={16} />}
                            </button>
                          )}

                          {interest.equitySubscriptionStatus === 1 && (
                            <button
                              onClick={() => {
                                setSelectedInterest(interest); // Select current item
                                setShowDisbursementModal(true); // Open modal
                              }}
                              className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700 flex items-center gap-2"
                            >
                              Disburse Input
                            </button>
                          )}

                          <button
                              onClick={() => fetchPaymentSlip(interest)}
                              className="w-full px-4 py-2 text-left flex items-center gap-2">
                                Fetch Payment Slip
                               </button>
   {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-xl font-semibold">Payment Details</h2>
          <p className="text-[#222222] text-[20px] font-medium">
            <span className="font-semibold">  Amount:  </span>{" "}

            {accountDetails?.amount.toLocaleString("en-NG", {
              style: "currency",
              currency: "NGN",
            })}</p>

          <p className="text-[#222222] text-[14px] font-medium">
            <span className="font-semibold">Bank Name:</span>{" "}
            {accountDetails?.bankName}
          </p>
          <p className="text-[#222222] text-[14px] font-medium">

            <span className="font-semibold">  Account Number: </span>{" "}
            {accountDetails?.accountNumber}</p>
          <p className="text-[#222222] text-[14px] font-medium">

            <span className="font-semibold">    Account Name:  </span>{" "}

            {accountDetails?.accountName}</p>

        </Modal>
      )}
                        </div>

                      )}

                    </div>

                    {showDisbursementModal && selectedInterest && (
                      <DisbursementWithCapture
                        key={selectedInterest.reference}
                        farmerUserId={selectedInterest.farmerUserId}
                        interestedBundleId={selectedInterest.interestedBundleId}
                        reference={selectedInterest.reference}
                        businessCode={businessCode}
                        disbursementImage={disbursementImage}
                        onSubmit={(img) => {
                          setDisbursementImage(img);
                          setShowDisbursementModal(false);
                          setSelectedInterest(null);
                        }}
                      />
                    )}



                    {showReceipt && receiptData && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                        <div className="bg-white max-w-3xl w-full p-6 rounded shadow-lg relative overflow-y-auto max-h-[90vh]">
                          <button
                            onClick={() => setShowReceipt(false)}
                            className="absolute top-3 right-3 text-gray-600 hover:text-red-600 text-xl font-bold"
                          >
                            &times;
                          </button>
 <button
        onClick={toggleOtherCosts}
        className="px-4 py-2 text-sm rounded bg-green-600 text-white hover:bg-green-700"
      >
        {showOtherCosts ? "Hide Other Costs" : "Show Other Costs"}
      </button>
                          <div className="flex justify-end mb-4">
                            <button
                              onClick={handleDownload}
                              className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800"
                            >
                              Download Receipt
                            </button>
                          </div> {/* Company Info */}
                          <Receipt
                            ref={componentRef}
                            company={receiptData.company}
                            bundle={receiptData.bundle}

                            cooperative={receiptData.cooperative}
                            farmer={receiptData.farmer}
                            inputs={receiptData.inputs}
                            others={receiptData.others}
                            subscription={receiptData.subscription}
                            
                              showOtherCosts={showOtherCosts}
                          />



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
