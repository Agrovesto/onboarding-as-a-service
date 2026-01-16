/* eslint-disable react/react-in-jsx-scope */
import { useState, useEffect } from "react";
import { MoreVertical, UserPlus, User, ArrowLeft } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import { WarehouseInventory } from "@/services/admin/warehouses/types";
import { agentManagementApis } from "@/services/agent";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";

const AgentWarehouseInventoryManagement = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };

  const businessCode = useSelector(selectBusinessCode);
  const [searchParams] = useSearchParams();
  const warehouseId = searchParams.get("warehouseId") || "";
  const [pageSize] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [inventoryItems, setInventoryItems] = useState<WarehouseInventory[]>(
    []
  );

  //get warehouse inventory
  const getWarehouseInventory = async () => {
    try {
      setIsLoading(true);

      const response = await agentManagementApis.getWarehouseInventory({
        warehouseId, businessCode
      });

      setInventoryItems(response.data);
      console.log('response' + inventoryItems)
    } catch (error) {
      console.error('Error fetching warehouses inventory:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getWarehouseInventory();
  }, [pageSize, pageNumber]);

  //paginated inventories
  const paginatedInventories = inventoryItems?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil(inventoryItems?.length / pageSize);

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
        <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
          <h2 className="text-lg font-semibold">Inventory</h2>
        </div>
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
          ) : paginatedInventories.length > 0 ? (
            paginatedInventories.map(
              (inventory: WarehouseInventory, index: number) => (
                <div
                  key={index}
                  className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4" >

                  <User
                    size={30}
                    className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
                  />
                  <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">

                    <p className="text-[#222222] text-[14px] font-medium">
                      <span className="font-semibold">Name:</span>{" "}
                      {inventory.inputName}
                    </p>
                    <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Price:</span>{" "}
                        {inventory.price.toLocaleString("en-NG", {
                          style: "currency",
                          currency: "NGN",
                        })}
                      </p>
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Type:</span>{" "}
                        {inventory.type}
                      </p>
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Brand:</span>{" "}
                        {inventory.brand}
                      </p>
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Size:</span>{" "}
                        {inventory.size}
                      </p>

                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Status:</span>{" "}
                        {inventory.transitStatus}
                      </p>
                      {/* <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Stocked On:</span>{" "}
                        {moment(inventory.inventoryStockedOn).format(
                          "DD/MM/YYYY | hh:mm A"
                        )}
                      </p> */}
                      <p className="text-[#222222] text-[14px]">
                        <span className="font-semibold">Unit Balance:</span>{" "}
                        {inventory.unitBalance}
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
                    {inventory.status === 2 && (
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
                              onClick={() =>
                                navigate(
                                  `/business/warehouse-management/confirm-input-delivery?warehouseId=${inventory.warehouseId}&stockId=${inventory.id}`
                                )
                              }
                              className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2"
                            >
                              Confirm Input Delivery
                              <UserPlus size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    )}


                  </div>
                </div>
              )
            )
          ) : (
            <div className="flex justify-center items-center h-screen">
              <div className="text-2xl font-semibold">No Record found</div>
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

export default AgentWarehouseInventoryManagement;
