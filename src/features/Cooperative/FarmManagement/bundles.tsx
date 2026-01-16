/* eslint-disable react/react-in-jsx-scope */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import {
 
  User,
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
import { Bundle } from "@/services/admin/bundlemgt/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { agentManagementApis } from "@/services/agent";
const BundlesMgt = () => {
  const navigate = useNavigate();

  const businessCode = useSelector(selectBusinessCode);

  const [dataAvailable, setDataAvailable] = useState(true);
 
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  //get all bundles
  const getBundles = async (page = 1) => {
   
    try {
      setIsLoading(true);
       const params = {
        businessCode: businessCode,
        env: import.meta.env.VITE_ENV,
        pageNumber: page,
        pageSize,
      };
       const response = await agentManagementApis.warehouseBundles(params);
    if (!response.data || response.data.length == 0) {
      setDataAvailable(false);
      setBundles([]);
    } else {
      setBundles(response.data);
      setDataAvailable(true);
    }
  
} catch (error) {
  console.error('Error fetching warehouses inventory:', error);
} finally {
  setIsLoading(false);
}
  };

  useEffect(() => {
    getBundles();
  }, [pageSize, pageNumber]);

  //paginated bundles
  const paginatedBundles = bundles?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil(bundles?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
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
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Bundle List</h2>
          
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: pageSize }).map((_, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-200 animate-pulse rounded-lg h-16"
                ></div>
              ))}
            </div>
          ) : 
          !dataAvailable ? (
            <div className="flex justify-center items-center h-40">
              <div className="text-2xl font-semibold">No Record Found</div>
            </div>
          ): (
            <>
              <div className="space-y-2">

        
          
            <table className="min-w-full bg-white border border-gray-200">
              <thead>
                <tr className="bg-green-50">
                  <th className="px-4 py-2 border">Name</th>
                  <th className="px-4 py-2 border">Price</th>
                  <th className="px-4 py-2 border">Warehouse</th>
                  <th className="px-4 py-2 border">Total Requested</th>
                  <th className="px-4 py-2 border">Total Disbursed</th>
                </tr>
              </thead>
              <tbody>
              {paginatedBundles.map((bundle, index) => (
                  <tr key={index} className="border-b">
                    <td className="px-4 py-2 border flex items-center">
                      <User size={20} className="mr-2 text-green-700" />
                      {bundle.name}
                    </td>
                    <td className="px-4 py-2 border">
                      <span className="text-gray-500">
                        Price:{" "}
                        {bundle.bundlePrice.toLocaleString("en-NG", {
                          style: "currency",
                          currency: "NGN",
                        })}
                      </span>
                      <span className="font-bold text-black ml-2">
                        Equity Price:{" "}
                        {bundle.bundleEquityPrice.toLocaleString(
                          "en-NG",
                          { style: "currency", currency: "NGN" }
                        )}
                      </span>
                    </td>

                    <td className="px-4 py-2 border">{bundle.warehouseName}</td>
                    <td className="px-4 py-2 border">
                      {bundle.totalBundlePackageRequested}
                    </td>
                    <td className="px-4 py-2 border">
                      {bundle.totalBundlePackageDisbursed}
                    </td>
                   
                  </tr>
                ))}
              </tbody>
            </table>         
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
  );
};

export default BundlesMgt;
