import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import settingsApis from "@/services/admin/settings/settingsApi";
import { BusinessWorkerModel } from "@/services/admin/settings/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, MoreVertical, Plus, User, UserPlus } from "lucide-react";
import moment from "moment";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const UserManagement = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [workers, setWorkers] = useState<BusinessWorkerModel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dataAvailable, setDataAvailable] = useState(true);

  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const getWorkers = async () => {
    try {
      const params = { businessCode, env: import.meta.env.VITE_ENV };
      const response = await settingsApis.getBusinessWorker(params);

      if (!response.data || response.data.length === 0) {
        setDataAvailable(false);
      } else {
        setWorkers(response.data);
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
    getWorkers();
  }, []);

  const paginatedWorkers = workers.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);
  const totalPages = Math.ceil(workers.length / pageSize);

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
      <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
        <h2 className="text-lg font-semibold">Staff List</h2>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() => navigate("add-staff")}
        >
          <Plus size={16} /> Add Staff
        </button>
      </div>
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: pageSize }).map((_, index) => (
            <div key={index} className="p-4 bg-gray-200 animate-pulse rounded-lg h-16"></div>
          ))}
        </div>
      ) : !dataAvailable ? (
        <div className="flex justify-center items-center h-40">
          <div className="text-2xl font-semibold">No Record Found</div>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {paginatedWorkers.map((worker, index) => (
              <div key={index}
                className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4"
              >
                <User size={30} className="mr-2 text-green-700 bg-green-100 rounded-full p-2" />
                <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">
                  <p className="text-[#222222] text-[14px] font-medium">
                    <span className="font-semibold">Name:</span> {worker.fullName}
                  </p>
                  <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">

                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Phone Number:</span> {worker.phoneNumber}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Email:</span> {worker.email}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Role:</span> {worker.roleName}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Onboarded On:</span>{" "}
                      {moment(worker.createdOn).format("DD/MM/YYYY | hh:mm A")}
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
                      {worker.roleName === "Supervisor" && (
                        <button
                          onClick={() =>
                            navigate(
                              `/business/user-management/assign-supervisor-agent?supervisorId=${worker.userId}`
                            )
                          }
                          className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700 flex items-center gap-2"
                        >
                          Assign Agent
                          <UserPlus size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Pagination className="mt-4">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious disabled={pageNumber === 1} onClick={() => handlePageChange(pageNumber - 1)} />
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
                <PaginationNext disabled={pageNumber === totalPages} onClick={() => handlePageChange(pageNumber + 1)} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </>
      )}
    </div>
  );
};

export default UserManagement;