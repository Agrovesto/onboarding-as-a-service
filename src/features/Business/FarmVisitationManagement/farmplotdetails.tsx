import  { useState, useEffect } from "react";

import { ArrowLeft, Check, Pin } from "lucide-react";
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
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import cooperativeApis from "@/services/admin/cooperatives/cooperativeApis";
import { FarmPlotDetails } from "@/services/shared/type";
import UnflagConfirmationModal from "@/components/ui/farmUnflagConfirmationModal";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";
import ViewAuditTrailModal, {
  AuditEntry,
} from "@/components/ui/viewAuditTrailModal";

const FarmCoordinateManagement = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [plotDetails, setPlotDetails] = useState<FarmPlotDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedPlotId, setSelectedPlotId] = useState<number | null>(null);
  const [selectedFarmerName, setSelectedFarmerName] = useState<
    string | undefined
  >();
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [auditTrail, setAuditTrail] = useState<AuditEntry[]>([]);
  const [selectedFarmName, setSelectedFarmName] = useState<
    string | undefined
  >();

  const getPlotDetails = async () => {
    try {
      setIsLoading(true);
      const response = await farmvisitationApis.getPlotDetails({
        pageSize,
        pageNumber,
        businessCode,
      });
      console.log(response.data.data);
      setPlotDetails(response.data.data);
    } catch (error) {
      console.error("Error fetching plot details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getPlotDetails();
  }, [pageSize, pageNumber]);

  const totalPages = Math.ceil(plotDetails.length / pageSize);
  const paginated = plotDetails.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };

  const confirmUnflag = (plotId: number, farmerName?: string) => {
    setSelectedPlotId(plotId);
    setSelectedFarmerName(farmerName);
    setShowConfirmModal(true);
  };

  const handleUnflag = async () => {
    if (!selectedPlotId) return;
    try {
      await cooperativeApis.unflagFarm({
        businessCode,
        userId: "",
        farmId: selectedPlotId,
      });
      getPlotDetails();
    } catch (error) {
      console.error("Failed to unflag:", error);
    } finally {
      setShowConfirmModal(false);
      setSelectedPlotId(null);
      setSelectedFarmerName(undefined);
    }
  };
  const handleViewAuditTrail = async (farmId: number, farmerName?: string) => {
    try {
      setIsLoading(true);
      const response = await farmvisitationApis.getPlotAuditTrail({
        plotId: farmId,
        businessCode,
      });

      setAuditTrail(response.data.data);
      setSelectedFarmName(farmerName);
      setIsAuditModalOpen(true);
    } catch (error) {
      console.error("Failed to fetch audit trail:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md overflow-auto">
      <button
        onClick={() => navigate(-1)}
        className="mb-4 flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Farm Coordinates</h2>
      </div>
      <table className="w-full text-left border rounded-lg overflow-hidden">
        <thead className="bg-green-100 text-green-800 text-sm uppercase">
          <tr>
            <th className="px-4 py-3">Farmer</th>
            <th className="px-4 py-3">Cooperative</th>
            <th className="px-4 py-3">State</th>
            <th className="px-4 py-3">LGA</th>
            <th className="px-4 py-3">Ward</th>
            <th className="px-4 py-3">Location</th>
            <th className="px-4 py-3">Captured On</th>
            <th className="px-4 py-3">Flagged</th>
            <th className="px-4 py-3">Flag Reason</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            Array.from({ length: pageSize }).map((_, index) => (
              <tr key={index} className="animate-pulse bg-gray-100 h-[60px]">
                <td colSpan={9} className="px-4 py-2">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                </td>
              </tr>
            ))
          ) : paginated.length > 0 ? (
            paginated.map((plot, index) => (
              <tr
                key={index}
                className="border-t hover:bg-green-50 transition-colors"
              >
                <td className="px-4 py-3">{plot.farmerName}</td>
                <td className="px-4 py-3">{plot.cooperativeName}</td>
                <td className="px-4 py-3">{plot.farmState}</td>
                <td className="px-4 py-3">{plot.farmLga}</td>
                <td className="px-4 py-3">{plot.farmWard}</td>
                <td className="px-4 py-3">{plot.farmLocation}</td>
                <td className="px-4 py-3">
                  {moment(plot.createdOn).format("DD/MM/YYYY | hh:mm A")}
                </td>
                <td className="px-4 py-3">
                  {plot.isFarmFlaggedBySystem ? (
                    plot.unflagFarm ? (
                      <>
                        <span className="text-yellow-700 bg-yellow-100 text-xs px-2 py-1 rounded-full">
                          Unflagged
                        </span>
                      </>
                    ) : (
                      <span className="text-red-600 bg-red-100 text-xs px-2 py-1 rounded-full">
                        Flagged
                      </span>
                    )
                  ) : (
                    <span className="text-green-600 bg-green-100 text-xs px-2 py-1 rounded-full">
                      Not Flagged
                    </span>
                  )}
                </td>

                <td className="px-4 py-3 text-sm text-gray-700">
                  {plot.isFarmFlaggedBySystem ? plot.flaggedReason : "-"}
                </td>
                <td className="px-4 py-3 flex flex-col gap-2">
                  {plot.isFarmFlaggedBySystem && !plot.unflagFarm && (
                    <button
                      onClick={() => confirmUnflag(plot.id, plot.farmerName)}
                      className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1 rounded flex items-center gap-1"
                    >
                      <Check size={14} />
                      Unflag
                    </button>
                  )}

                  {plot.isFarmFlaggedBySystem && plot.unflagFarm && (
                    <button
                      onClick={() =>
                        handleViewAuditTrail(plot.id, plot.farmerName)
                      }
                      className="bg-blue-500 hover:bg-blue-600 text-white text-xs px-3 py-1 rounded"
                    >
                      View Audit Trail
                    </button>
                  )}

                  <button
                    onClick={() =>
                      navigate(
                        `/cooperative/cooperative-management/farm-detail?farmerId=${plot?.farmerId}`
                      )
                    }
                    className="px-3 py-1 rounded flex bg-gray-300"
                  >
                    View Farm Layout
                    <Pin size={30} />
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9} className="text-center py-8 text-gray-500">
                No farm plots found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <Pagination className="mt-6">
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
      <UnflagConfirmationModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setSelectedPlotId(null);
          setSelectedFarmerName(undefined);
        }}
        onConfirm={handleUnflag}
        farmerName={selectedFarmerName}
      />
      <ViewAuditTrailModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        auditTrail={auditTrail}
        farmName={selectedFarmName}
      />
      ;
    </div>
  );
};

export default FarmCoordinateManagement;
