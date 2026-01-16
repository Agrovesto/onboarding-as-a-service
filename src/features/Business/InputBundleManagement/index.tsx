/* eslint-disable react/react-in-jsx-scope */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import {
  MoreVertical,
  Pencil,
  Plus,
  UserPlus,
  Trash,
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
import bundleMgtApis from "@/services/admin/bundlemgt/bundleMgtApis";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
const InputBundleManagement = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

  const businessCode = useSelector(selectBusinessCode);
  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const [dataAvailable, setDataAvailable] = useState(true);
 
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  //get all bundles
  const getBundles = async () => {
   
    try {
      setIsLoading(true);
       const response = await bundleMgtApis.getBundles({
      businessCode,
    });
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
  const handleViewPackageDetails = (bundle: Bundle) => {
    navigate(`/business/input-bundle-management/bundle-package`, {
      state: { bundlePackage: bundle.bundlePackage, bundleName: bundle.name },
    });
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
          <button
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
            onClick={() => navigate("add-bundle")}
          >
            <Plus size={16} /> Add Bundle
          </button>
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
                  <th className="px-4 py-2 border">Description</th>
                  <th className="px-4 py-2 border">Price</th>
                  <th className="px-4 py-2 border">Warehouse</th>
                  <th className="px-4 py-2 border">Total Requested</th>
                  <th className="px-4 py-2 border">Total Disbursed</th>
                  <th className="px-4 py-2 border">Actions</th>
                </tr>
              </thead>
              <tbody>
              {paginatedBundles.map((bundle, index) => (
                  <tr key={index} className="border-b">
                    <td className="px-4 py-2 border flex items-center">
                      <User size={20} className="mr-2 text-green-700" />
                      {bundle.name}
                    </td>
                    <td className="px-4 py-2 border">{bundle.description}</td>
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
                    <td className="px-4 py-2 border relative">
                      <button
                        className="p-2 rounded-full hover:bg-green-100"
                        onClick={() => toggleDropdown(index)}
                      >
                        <MoreVertical size={20} />
                      </button>
                      {dropdownIndex === index && (
                        <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10 space-y-2">
                          <button
                            onClick={() => handleViewPackageDetails(bundle)}
                            className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700 flex items-center gap-2"
                          >
                            View Package Details
                            <UserPlus size={16} />
                          </button>
                          <button
                            className="w-full px-4 py-2 text-left hover:bg-yellow-50 hover:text-yellow-700 flex items-center gap-2"
                            onClick={() =>
                              navigate(
                                `/business/input-bundle-management/equity-price?bundleId=${bundle.id}`
                              )
                            }
                          >
                            Update Bundle
                            <Pencil size={16} />
                          </button>
                          <button className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2">
                            Delete Bundle
                            <Trash size={16} />
                          </button>
                        </div>
                      )}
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

export default InputBundleManagement;
