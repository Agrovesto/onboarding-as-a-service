/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  UserPlus,
  Pin,
  ArrowLeft,
  Search,
  ViewIcon,
  PlusCircle,
  CheckCheckIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { MoreVertical, User, File } from "lucide-react";
import moment from "moment";
import { Farmers } from "@/services/admin/farmers/types";
import farmerApis from "@/services/admin/farmers/farmerApis";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { API } from "@/config";
import FarmerProfileModal from "@/components/ui/FarmerProfile";
import toast from "react-hot-toast";
import FarmerBulkUpload from "@/components/ui/FarmerBulkUpload";

/*
  UX improvements:
  - Debounced search
  - Better loading / empty states (non-fullscreen)
  - Accessible / closable action dropdown
  - Stable keys (userId || id)
  - Error handling with toast
  - Responsive buttons and touch targets
*/

const FarmersList = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const searchTimer = useRef<number | null>(null);

  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // fetch farmers (server-side should accept search/page params)
  const getFarmers = useCallback(
    async (page = 1, term = "") => {
      setIsLoading(true);
      try {
        const response = await farmerApis.getFarmers({
          pageSize,
          pageNumber: page,
          businessCode,
          search: term || undefined,
        });
        // assume response.data is array for this page
        setFarmers(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load farmers");
      } finally {
        setIsLoading(false);
      }
    },
    [businessCode, pageSize]
  );

  // initial load and whenever pageNumber or debouncedSearch changes
  useEffect(() => {
    getFarmers(pageNumber, debouncedSearch);
  }, [getFarmers, pageNumber, debouncedSearch]);

  // debounce search input
  useEffect(() => {
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }
    // small debounce for better UX
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    searchTimer.current = window.setTimeout(() => {
      setPageNumber(1);
      setDebouncedSearch(search.trim());
    }, 350);

    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search]);

  // filter client-side as fallback (keeps original behavior if API doesn't support search)
  const filteredFarmers = useMemo(() => {
    if (!debouncedSearch) return farmers;
    const lower = debouncedSearch.toLowerCase();
    return farmers.filter((f) => {
      return (
        (f.name || "").toLowerCase().includes(lower) ||
        (f.nin || "").toLowerCase().includes(lower) ||
        (f.state || "").toLowerCase().includes(lower)
      );
    });
  }, [farmers, debouncedSearch]);

  // pagination info based on current page slice or server metadata (if available)

  const handlePageChange = (page: number) => {
    if (page < 1) return;
    setPageNumber(page);
  };

  // export data
  const handleExportData = async () => {
    const params = {
      businessCode,
      env: import.meta.env.VITE_ENV,
    };

    try {
      setIsDownloading(true);
      const response = await API.get(`/api/business/farmers-by-business`, {
        params,
        responseType: "blob",
      });

      const contentDisposition = response.headers["content-disposition"];
      let fileName = "farmer.xlsx";

      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match?.[1]) fileName = match[1];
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
      toast.success("Download complete!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to download file");
    } finally {
      setIsDownloading(false);
    }
  };

  // close dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target as Node)) {
        setDropdownIndex(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const toggleDropdown = (index: number) => {
    setDropdownIndex((prev) => (prev === index ? null : index));
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm">
      {/* ===== HEADER BAR ===== */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700
                     rounded-full hover:bg-green-200 transition"
          >
            <ArrowLeft size={18} />
            <span className="hidden sm:block">Back</span>
          </button>

          <h1 className="text-xl font-semibold text-gray-800">Farmers</h1>
        </div>

        {/* Right */}
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search
              className="absolute top-2.5 left-3 text-gray-500"
              size={18}
            />
            <input
              type="text"
              className="w-full p-2 pl-10 pr-4 border border-gray-300 rounded-lg
                       focus:ring-2 focus:ring-green-500 focus:border-green-500
                       transition text-sm"
              placeholder="Search by name, NIN, state"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 flex-wrap justify-end">
            <FarmerBulkUpload
              businessCode={businessCode}
              cooperativeId={0}
              userType="Farmer"
            />

            <button
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white
                       rounded-lg hover:bg-green-700 transition"
              onClick={() =>
                navigate(
                  `/business/cooperative-and-farmer-management/add-farmer`
                )
              }
            >
              <PlusCircle size={16} /> Add Farmer
            </button>

            <button
              disabled={isDownloading}
              onClick={handleExportData}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition
              ${
                isDownloading
                  ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                  : "bg-green-100 text-green-700 hover:bg-green-200"
              }`}
            >
              <File size={16} />
              {isDownloading ? "Downloading..." : "Export Data"}
            </button>
          </div>
        </div>
      </div>

      {/* ===== FARMERS LIST ===== */}
      <div className="p-4 bg-white rounded-lg">
        {/* Skeleton loader */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: pageSize }).map((_, i) => (
              <div
                key={i}
                className="h-20 bg-gray-200 animate-pulse rounded-lg"
              ></div>
            ))}
          </div>
        ) : filteredFarmers.length > 0 ? (
          filteredFarmers.map((farmer, index) => {
            const key = farmer.userId || farmer.id || index;

            return (
              <div
                key={key}
                className="relative flex p-4 bg-green-50 border border-green-200 
                         rounded-lg shadow-sm mb-4 hover:shadow-md transition"
              >
                {/* IMAGE */}
                <div className="mr-4">
                  {farmer.farmerImage ? (
                    <img
                      src={farmer.farmerImage}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 flex items-center justify-center bg-green-100 rounded-full">
                      <User size={26} className="text-green-700" />
                    </div>
                  )}
                </div>

                {/* DETAILS */}
                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:justify-between">
                    <div>
                      <p className="font-medium text-sm">
                        <span className="font-semibold">Name:</span>{" "}
                        {farmer.name}
                      </p>
                      <p className="text-sm">
                        <span className="font-semibold">NIN:</span> {farmer.nin}
                      </p>
                      <p className="text-sm">
                        <span className="font-semibold">Organization:</span>{" "}
                        {farmer.organizationCode || "NA"}
                      </p>
                    </div>

                    <p className="text-sm mt-2 sm:mt-0">
                      <span className="font-semibold">Onboarded:</span>{" "}
                      {moment(farmer.onBoardedOn).format(
                        "DD/MM/YYYY | hh:mm A"
                      )}
                    </p>
                  </div>

                  {/* ADDITIONAL INFO */}
                  <div className="flex flex-wrap gap-x-6 gap-y-1 mt-3 text-sm">
                    <p>
                      <span className="font-semibold">Contact:</span>{" "}
                      {farmer.phoneNumber}
                    </p>
                    <p>
                      <span className="font-semibold">State:</span>{" "}
                      {farmer.state}
                    </p>
                    <p>
                      <span className="font-semibold">LGA:</span> {farmer.lga}
                    </p>
                    <p>
                      <span className="font-semibold">Location:</span>{" "}
                      {farmer.location}
                    </p>
                    <p>
                      <span className="font-semibold">Cooperative:</span>{" "}
                      {farmer.cooperativeName}
                    </p>
                    <p>
                      <span className="font-semibold">NIN Verified:</span>{" "}
                      <span
                        className={
                          farmer.isNinVerified
                            ? "text-green-600 font-bold"
                            : "text-red-600 font-bold"
                        }
                      >
                        {farmer.isNinVerified ? "Verified" : "Not Verified"}
                      </span>
                    </p>
                  </div>
                </div>

                {/* ACTION MENU */}
                <div className="relative">
                  <button
                    onClick={() => toggleDropdown(index)}
                    className="p-2 rounded-full hover:bg-green-100"
                  >
                    <MoreVertical size={20} />
                  </button>

                  {dropdownIndex === index && (
                    <div
                      ref={dropdownRef}
                      className="absolute right-0 mt-2 w-56 bg-white border border-gray-200
                               rounded-lg shadow-lg z-20 animate-fadeIn"
                    >
                      <ul className="text-sm divide-y">
                        <li>
                          <button
                            className="w-full flex gap-3 px-4 py-2 hover:bg-gray-50"
                            onClick={() =>
                              setSelectedUserId(
                                farmer.userId || farmer.id?.toString() || null
                              )
                            }
                          >
                            <ViewIcon size={16} className="text-green-600" />
                            View Farmer
                          </button>
                        </li>

                        <li>
                          <button
                            className="w-full flex gap-3 px-4 py-2 hover:bg-gray-50"
                            onClick={() =>
                              navigate(
                                `/business/cooperative-and-farmer-management/farm-detail?farmerId=${farmer.id}`
                              )
                            }
                          >
                            <Pin size={16} className="text-blue-600" />
                            View Farm
                          </button>
                        </li>

                        {farmer.belongToCooperativeId === 0 && (
                          <li>
                            <button
                              className="w-full flex gap-3 px-4 py-2 hover:bg-gray-50"
                              onClick={() =>
                                navigate(
                                  `/business/cooperative-and-farmer-management/assignFarmer?farmerId=${farmer.id}`
                                )
                              }
                            >
                              <UserPlus size={16} className="text-yellow-600" />
                              Assign Farmer
                            </button>
                          </li>
                        )}

                        <li>
                          <button className="w-full flex gap-3 px-4 py-2 hover:bg-gray-50">
                            <CheckCheckIcon
                              size={16}
                              className="text-purple-600"
                            />
                            Verify NIN
                          </button>
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-10 text-center text-gray-500">
            <p className="text-lg font-semibold">No farmers found</p>
            <p className="text-sm">Try searching again or add a new farmer.</p>
          </div>
        )}
      </div>

      {/* ===== PAGINATION ===== */}
      {filteredFarmers.length > 0 && (
        <div className="mt-6 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationPrevious
                onClick={() => handlePageChange(pageNumber - 1)}
              />
              <PaginationItem>
                <PaginationLink>{pageNumber}</PaginationLink>
              </PaginationItem>
              <PaginationNext
                onClick={() => handlePageChange(pageNumber + 1)}
              />
            </PaginationContent>
          </Pagination>
        </div>
      )}

      {/* FARMER MODAL */}
      {selectedUserId && (
        <FarmerProfileModal
          farmerUserId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          isOpen={!!selectedUserId}
        />
      )}
    </div>
  );
};

export default FarmersList;
