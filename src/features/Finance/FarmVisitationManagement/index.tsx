import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";
import { VisitationType } from "@/services/admin/farmvisitation/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, MoreVertical, Pin, Plus, User, View } from "lucide-react";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const VisitationManagement = () => {
  const navigate = useNavigate();
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);

  const toggleDropdown = (index: number) => {
    setDropdownIndex(dropdownIndex === index ? null : index);
  };
  const businessCode = useSelector(selectBusinessCode);

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);

  const [visitationTypes, setTypes] = useState<VisitationType[]>([]);
  const [isLoading, setIsLoading] = useState(true);


  //get cooperative summary
  const getTypes = async () => {
    try {
      const params = {
        businessCode: businessCode
      };
      const response = await farmvisitationApis.getVisitationTypes(params);
      setTypes(response.data);
      setIsLoading(false);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getTypes();
  }, []);
  //paginated subscription
  const paginatedTypes = visitationTypes?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );
  //total pages
  const totalPages = Math.ceil(visitationTypes?.length / pageSize);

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
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold">Visitation Type List</h2>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() => navigate("visitation-logs")}
        >
          <View size={16} /> View Logs
        </button>

        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() => navigate("add-visitation-type")}
        >
          <Plus size={16} /> Add Types
        </button>
      </div>
      {/* Types table*/}

      <div className="space-y-2">
        {/* agents */}
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: pageSize }).map((_, index) => (
              <div
                key={index}
                className="p-4 bg-gray-200 animate-pulse rounded-lg h-16"
              ></div>
            ))}
          </div>
        ) : paginatedTypes.length > 0 ? (
          paginatedTypes.map((typ: VisitationType, index: number) => (
            <div
              key={index}
              className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm"
            >
              <User
                size={30}
                className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
              />
              <div className="flex-1 flex flex-col gap-2">

                <div className="flex items-center gap-6  ">

                  <p className="text-[#222222] text-[14px]">
                    <span className="font-semibold">Name:</span>{" "}
                    {typ.name}
                  </p>
                  <p className="text-[#222222] text-[14px]">
                    <span className="font-semibold">Description:</span>{" "}
                    {typ?.description}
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
                    {/* the view detail should be a popup like a receipt and should be downloadable*/}
                    <button
                      onClick={() =>
                        navigate(
                          `/business/farm-visitation-management/visitation-logs-by-type?typeId=${typ.id}`
                        )
                      }
                      className="w-full px-4 py-2 text-left hover:bg-green-50 hover:text-green-700    flex items-center gap-2"
                    >
                      View Activities
                      <Pin
                        size={30}
                      />
                    </button>

                  </div>
                )}
              </div>
            </div>
          ))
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


  );
};


export default VisitationManagement;
