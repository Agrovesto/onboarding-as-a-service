import { useState, useEffect } from "react";
import {
  MoreVertical,
  UserPlus,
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
import moment from "moment";

import warehouseApis from "@/services/admin/warehouses/warehouseApis";
import { Warehouse } from "@/services/admin/warehouses/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
const WarehouseManagement = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
 const businessCode = useSelector(selectBusinessCode);
  //get all warehouses
  const getWarehouses = async () => {
    try {
      setIsLoading(true);
      const response = await warehouseApis.getWarehouses({
        pageSize,
        pageNumber,
        businessCode
      });
      setWarehouses(response.data);
    } catch (error) {
      console.error('Error fetching warehouses:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getWarehouses();
  }, [pageSize, pageNumber]);

  //paginated warehouses
  const paginatedWarehouses = warehouses?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil(warehouses?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };
 
 
  return (
    <>
      <div className="p-6 bg-white rounded-lg shadow-md">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={18} />
          Back
        </button>
       

        {/* Header and Add Button */}
        <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-4 my-6">
          <h2 className="text-lg font-semibold">Warehouse List</h2>
         
        </div>
        {/* Warehouses */}
        <div className="space-y-2">
          {/* warehouses */}
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: pageSize }).map((_, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-200 animate-pulse rounded-lg h-16"
                ></div>
              ))}
            </div>
          ) : paginatedWarehouses.length > 0 ? (
            paginatedWarehouses.map((warehouse: Warehouse, index: number) => (
              <div
                key={index}
                className="relative flex flex-col lg:flex-row items-start lg:items-center gap-4 p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm"
              > <User
                  size={30}
                  className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
                />
                <div className="flex-1 flex flex-col gap-2 w-full">
                  <p className="text-[#222222] text-[14px] font-medium">
                    <span className="font-semibold">Name:</span>{" "}
                    {warehouse.name}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-x-6">
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">State:</span>{" "}
                      {warehouse.state}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">LGA:</span>{" "}
                      {warehouse.lga}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Location:</span>{" "}
                      {warehouse.location}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Onboarded On:</span>{" "}
                      {moment(warehouse.createdOn).format(
                        "DD/MM/YYYY | hh:mm A"
                      )}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Capacity:</span>{" "}
                      {warehouse.capacity}
                    </p>
                  </div>
                </div>

                {/* Dropdown */}
                <div className="relative self-start lg:self-auto">
                  <button
                    className="p-2 rounded-full hover:bg-green-100"
                    onClick={() => toggleDropdown(index)}
                  >
                    <MoreVertical size={20} />
                  </button>
                  {dropdownIndex === index && (
                    <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10 space-y-2">
                    
                      <button
                        onClick={() =>
                          navigate(
                            `/finance/warehouse-management/warehouse-stock?warehouseId=${warehouse.id}`
                          )
                        }
                        className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2">

                        View Inventory
                        <UserPlus size={16} />
                      </button>


                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="flex justify-center items-center py-16">
              <div className="text-2xl font-semibold text-center">No warehouses found</div>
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
    </>
  );
};

export default WarehouseManagement;
