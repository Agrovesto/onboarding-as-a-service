import { useState, useEffect } from "react";
import { MoreVertical, Plus, UserPlus, User, ArrowLeft } from "lucide-react";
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
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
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
        businessCode: businessCode,
      });
      setWarehouses(response?.data || []);
    } catch (error) {
      console.error("Error fetching warehouses:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getWarehouses();
  }, [pageSize, pageNumber]);

  //paginated warehouses
  const paginatedWarehouses = (warehouses || []).slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil((warehouses?.length || 0) / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: "Add Warehouse",
      description:
        "Click on this button to add more of your warehouse to the platform",
    },
    {
      title: "Assign Warehouse",
      description:
        "After adding the warehouse, click on the action button 'Assign Warehouse' to assign a warehouse to warehoue manager",
    },

    {
      title: "Add Inventory",
      description: "After this, add inventory to the warehouse.",
    },
    {
      title: "View Inventory",
      description:
        "Click on this button so you can see all the stock added to the warehouse",
    },
    {
      title: "Ship Input",
      description:
        "On the inventory page, click on 'Ship Input' so it can be tracked till point of delivery to the warehouse.",
    },

    {
      title: "Dashboard Overview",
      description:
        "Warehouse Inventory is visible for all stocks already delivered and accounted for by the warehouse manager.",
    },
  ];
  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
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
        {/* Stepper and Contenet */}
        {/* Navigation Guide Section - Compact */}
        <div className="bg-gray-50 border border-gray-200 rounded-md p-4 mb-6">
          <h1 className="text-lg font-semibold mb-4 text-center text-green-700">
            How to Use This Page
          </h1>

          {/* Stepper - Smaller and Scrollable */}
          <div className="relative overflow-x-auto mb-4">
            <div className="flex justify-between gap-4 min-w-[600px] sm:min-w-full">
              {steps.map((step, index) => (
                <div key={index} className="flex-1 text-center relative">
                  <div
                    className={`w-6 h-6 text-xs rounded-full mx-auto mb-1 ${
                      index === currentStep
                        ? "bg-green-600 text-white"
                        : "bg-gray-300 text-black"
                    } flex items-center justify-center`}
                  >
                    {index + 1}
                  </div>
                  <div
                    className={`text-xs ${
                      index === currentStep ? "font-semibold" : "text-gray-500"
                    }`}
                  >
                    {step.title}
                  </div>
                  {index < steps.length - 1 && (
                    <div className="absolute top-3 right-0 w-full h-0.5 bg-gray-300 z-[-1]" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step Content - Smaller Text */}
          <div className="bg-white border rounded p-3 text-sm shadow-sm">
            <h2 className="font-semibold mb-1 text-gray-800">
              {steps[currentStep].title}
            </h2>
            <p className="text-gray-600">{steps[currentStep].description}</p>
          </div>

          {/* Step Buttons - Compact */}
          <div className="flex justify-between mt-4">
            <button
              onClick={prevStep}
              disabled={currentStep === 0}
              className="bg-gray-200 text-gray-700 text-sm px-3 py-1 rounded disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={nextStep}
              disabled={currentStep === steps.length - 1}
              className="bg-green-600 text-white text-sm px-3 py-1 rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>

        {/* Header and Add Button */}
        <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-4 my-6">
          <h2 className="text-lg font-semibold">Warehouse List</h2>
          <button
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
            onClick={() => navigate("add-warehouse")}
          >
            <Plus size={16} /> Add Warehouse
          </button>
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
              >
                {" "}
                <User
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
                            `/business/warehouse-management/assign-warehouse?warehouseId=${warehouse.id}`
                          )
                        }
                        className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700 flex items-center gap-2"
                      >
                        Assign Warehouse
                        <UserPlus size={16} />
                      </button>

                      <button
                        onClick={() =>
                          navigate(
                            `/business/warehouse-management/stockup-warehouse?warehouseId=${warehouse.id}`
                          )
                        }
                        className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                      >
                        Add Inventory
                        <UserPlus size={16} />
                      </button>
                      <button
                        onClick={() =>
                          navigate(
                            `/business/warehouse-management/warehouse-stock?warehouseId=${warehouse.id}`
                          )
                        }
                        className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                      >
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
              <div className="text-2xl font-semibold text-center">
                No warehouses found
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
    </>
  );
};

export default WarehouseManagement;
