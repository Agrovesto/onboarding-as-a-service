/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useState } from "react";
import { Search, ArrowLeft, File } from "lucide-react";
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
import { User } from "lucide-react";
import moment from "moment";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { MarketDataLog } from "@/services/agent/type";
import farmerApis from "@/services/admin/farmers/farmerApis";
import { API } from "@/config";
const TransactionManagement = () => {
  const navigate = useNavigate();

  const [dataAvailable, setDataAvailable] = useState(true);

  const [pageSize] = useState(10);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactionLog] = useState<MarketDataLog[]>([]);
  const [search, setSearch] = useState("");
  const businessCode = useSelector(selectBusinessCode);

  const getTransactionByFarmer = async (page = 1) => {
    try {
      const params = {
        businessCode: businessCode,
        pageNumber: page,
        pageSize,
      };
      const response = await farmerApis.getFarmerTransactionLogs(params);
      if (!response.data || response.data.data.length == 0) {
        setDataAvailable(false);
        setTransactionLog([]);
      } else {
        setTransactionLog(response.data.data);
        setTotalPages(response.data.totalPages);
        setTotalTransactions(response.data.count);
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
    getTransactionByFarmer(pageNumber);
  }, [pageNumber]);

  // const filteredTransaction = transactions.filter((transaction) => {
  //   return transaction.cropSold.toLowerCase().includes(search.toLowerCase());
  // });

  const filteredTransaction = transactions.filter((transaction) => {
    const lowerSearch = search.toLowerCase();
    return (
      transaction.cropSold?.toLowerCase().includes(lowerSearch) ||
      transaction.marketDay?.toLowerCase().includes(lowerSearch) ||
      transaction.soldCropUnitTypeName?.toLowerCase().includes(lowerSearch) ||
      transaction.marketLocation?.toLowerCase().includes(lowerSearch)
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
    try {
      const response = await API.get(`api/report/download-sales-report`, {
        params,
        responseType: "blob",
      });
      const contentDisposition = response.headers["content-disposition"];
      let fileName = "farmertransaction.xlsx";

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

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-center lg:justify-between items-center mb-6 lg:flex-row flex-col gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Farmer Transactions
        </h1>

        <div className="relative w-full lg:w-96">
          <input
            type="text"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Crop, Location, Market Day or Unit(e.g.bag)"
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          />
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
      </div>

      {/* Farmers table*/}
      <div className="flex gap-4 mb-6">
        <div className="lg:p-6 p-4 bg-white rounded-lg shadow-md w-full">
          <div className="flex  items-start lg:justify-between  mb-4 lg:flex-row flex-col gap-4">
            <h2 className="text-lg font-semibold">
              {totalTransactions} transactions
            </h2>
            <button
              className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
              onClick={handleExportData}
            >
              <File size={16} /> Export Data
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
                  ></div>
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
                    (farmer: MarketDataLog, index: number) => (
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
                            <span className="font-semibold">Crop Name:</span>{" "}
                            {farmer.cropSold}
                          </p>
                          <p className="text-[#222222] text-[20px] font-medium">
                            <span className="font-semibold">Amount Sold: </span>{" "}
                            {farmer?.totalPriceSold.toLocaleString("en-NG", {
                              style: "currency",
                              currency: "NGN",
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0,
                            })}
                          </p>

                          <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">
                                Market Name:
                              </span>{" "}
                              {farmer?.marketName}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Market Day:</span>{" "}
                              {farmer.marketDay}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Location:</span>{" "}
                              {farmer.marketLocation}, {farmer.marketState}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Quantity:</span>{" "}
                              {farmer.quantitySoldToday}{" "}
                              {farmer.soldCropUnitTypeName}
                            </p>
                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">Time Spent:</span>{" "}
                              {farmer.totalTimeSpentInMarket} (Hrs)
                            </p>

                            <p className="text-[#222222] text-[14px]">
                              <span className="font-semibold">
                                Transaction Date:
                              </span>{" "}
                              {moment(farmer.transactionActualDate).format(
                                "DD/MM/YYYY | hh:mm A"
                              )}
                            </p>
                          </div>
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
      </div>
    </div>
  );
};

export default TransactionManagement;
