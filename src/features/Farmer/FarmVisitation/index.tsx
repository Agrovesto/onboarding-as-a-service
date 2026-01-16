import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";
import { VisitationLog } from "@/services/admin/farmvisitation/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, Camera, MapPin, PlusCircle, User } from "lucide-react";
import moment from "moment";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";


const FarmVisitation = () => {
  const navigate = useNavigate();

  const businessCode = useSelector(selectBusinessCode);

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);

  const [visitationLogs, setLogs] = useState<VisitationLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);


  //get cooperative summary
  const getLogs = async () => {
    try {
      const params = {
        businessCode: businessCode
      };
      const response = await farmvisitationApis.getVisitationLogByFarmer(params);
      setLogs(response.data);
      setIsLoading(false);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getLogs();
  }, []);
  //paginated subscription
  const paginatedTypes = visitationLogs?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );
  //total pages
  const totalPages = Math.ceil(visitationLogs?.length / pageSize);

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
      <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
        <h2 className="text-lg font-semibold">Visitation Log</h2>
            {/* capture image */}
                                <button
                                  onClick={() =>
                                    navigate(
                                      `/farmer/farm-visitation/capture-image`
                                    )
                                  }
                                  className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                                >
                                  Capture Image
                                  <Camera size={16} />
                                </button>
                                {/* Capture coordinates  */}
                                <button
                                  onClick={() =>
                                    navigate(
                                      `/farmer/farm-visitation/capture-coordinates`
                                    )
                                  }
                                  className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-700 flex items-center gap-2"
                                >
                                  Capture Coordinates
                                  <MapPin size={16} />
                                </button>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() => navigate("log-visitation")}
        >
          <PlusCircle size={16} /> Log Farm Visitation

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
          paginatedTypes.map((log: VisitationLog, index: number) => (
            <div
              key={index}
              className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4" >

              <User
                size={30}
                className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
              />
              <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">


                <p className="text-[#222222] text-[14px]">
                  <span className="font-semibold">Farmer Name:</span>{" "}
                  {log.farmerName}
                </p>
                <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">

                  <p className="text-[#222222] text-[14px]">
                    <span className="font-semibold">Description:</span>{" "}
                    {log?.description}
                  </p>
                  <p className="text-[#222222] text-[14px]">
                    <span className="font-semibold">Taken By:</span>{" "}
                    {log?.officerName}
                  </p>
                  <p className="text-[#222222] text-[14px]">
                    <span className="font-semibold">Recommendation:</span>{" "}
                    {log?.recommendation}
                  </p>
                  <p className="text-[#222222] text-[14px]">
                    <span className="font-semibold">Visitation Date:</span>{" "}
                    {moment(log.createdOn).format("DD/MM/YYYY | hh:mm A")}
                  </p>

                </div>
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

export default FarmVisitation;
