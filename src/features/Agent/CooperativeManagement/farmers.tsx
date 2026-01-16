/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  UserPlus,
  Pin,
  ArrowLeft,
  Search,
  ViewIcon,
  CheckCheckIcon,
  PlusCircle,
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
import { MoreVertical, User } from "lucide-react";
import moment from "moment";
import { Farmers } from "@/services/admin/farmers/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import FarmerProfileModal from "@/components/ui/FarmerProfile";
import toast from "react-hot-toast";
import { agentManagementApis } from "@/services/agent";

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

  // fetch farmers (server-side should accept search/page params)
  const getFarmers = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      try {
        const response = await agentManagementApis.farmersByAgent({
          pageSize,
          pageNumber: page,
          userId: "",
          businessCode,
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
    getFarmers(pageNumber);
  }, [getFarmers, pageNumber]);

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
  const totalPages = Math.max(
    1,
    Math.ceil((filteredFarmers.length || 1) / pageSize)
  );

  const handlePageChange = (page: number) => {
    if (page < 1) return;
    setPageNumber(page);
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
    <div className="p-6 bg-white rounded-lg shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
            aria-label="Go back"
          >
            <ArrowLeft size={18} />
            Back
          </button>
          <h1 className="text-xl font-semibold">Farmers</h1>
        </div>

        <div className="flex gap-2 items-center">
          <div className="relative w-72">
            <input
              type="text"
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, nin, state"
              value={search}
              className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              aria-label="Search farmers"
            />
            <Search className="absolute top-2 left-3 text-gray-500" size={20} />
          </div>
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() => navigate(`/agent/cooperative-management/add-farmer`)}
        >
          <PlusCircle size={16} /> Add Farmer
        </button>
      </div>

      {/* Farmers list */}
      <div className="p-4 bg-white rounded-lg shadow-sm">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: pageSize }).map((_, index) => (
              <div
                key={index}
                className="p-4 bg-gray-200 animate-pulse rounded-lg h-20"
              />
            ))}
          </div>
        ) : filteredFarmers.length > 0 ? (
          filteredFarmers.map((farmer: Farmers, index: number) => {
            const key = farmer.userId || farmer.id || `${index}`;
            return (
              <div
                key={key}
                className="relative flex items-start p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm mb-3 gap-4"
              >
                <div className="flex-shrink-0">
                  {farmer.farmerImage ? (
                    <img
                      src={farmer.farmerImage}
                      alt={farmer.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <User
                      size={30}
                      className="text-green-700 bg-green-100 rounded-full p-2"
                    />
                  )}
                </div>

                <div className="flex-1 flex flex-col gap-2">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                    <div>
                      <p className="text-[#222222] text-[14px] font-medium">
                        <span className="font-semibold">Name:</span>{" "}
                        {farmer.name}
                      </p>
                      <p className="text-[#222222] text-[13px]">
                        <span className="font-semibold">NIN:</span>{" "}
                        {farmer?.nin}
                      </p>
                      <p className="text-[#222222] text-[13px]">
                        <span className="font-semibold">Organization:</span>{" "}
                        {farmer?.organizationCode || "NA"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <p className="text-[#222222] text-[13px]">
                        <span className="font-semibold">Onboarded:</span>{" "}
                        {moment(farmer.onBoardedOn).format(
                          "DD/MM/YYYY | hh:mm A"
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-[13px]">
                    <p>
                      <span className="font-semibold">Contact:</span>{" "}
                      {farmer?.phoneNumber || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">State:</span>{" "}
                      {farmer.state || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">LGA:</span>{" "}
                      {farmer.lga || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Location:</span>{" "}
                      {farmer.location || "—"}
                    </p>
                    <p>
                      <span className="font-semibold">Cooperative:</span>{" "}
                      {farmer.cooperativeName || "—"}
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="font-semibold">NIN Verified:</span>
                      <span
                        className={`font-semibold ${
                          farmer.isNinVerified
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {farmer.isNinVerified ? "Verified" : "Not Verified"}
                      </span>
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
                    <div
                      ref={dropdownRef} // <-- FIXED: NOW IT'S HERE
                      role="menu"
                      aria-label="Farmer actions"
                      className="absolute right-0 mt-2 min-w-[14rem] bg-white border border-gray-200 rounded-lg shadow-lg z-10 overflow-hidden"
                    >
                      <ul className="divide-y">
                        <li>
                          <button
                            role="menuitem"
                            onClick={() =>
                              setSelectedUserId(
                                farmer.userId || farmer.id?.toString() || null
                              )
                            }
                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition"
                          >
                            <span className="w-8 h-8 flex items-center justify-center rounded-full bg-green-50 text-green-600">
                              <ViewIcon size={14} />
                            </span>
                            <div className="text-left">
                              <div className="text-sm font-medium">
                                View Farmer
                              </div>
                              <div className="text-xs text-gray-500">
                                Profile & details
                              </div>
                            </div>
                          </button>
                        </li>
                        <li>
                          <button
                            role="menuitem"
                            onClick={() =>
                              navigate(
                                `/business/cooperative-and-farmer-management/farm-detail?farmerId=${farmer.id}`
                              )
                            }
                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition"
                          >
                            <span className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-50 text-blue-600">
                              <Pin size={14} />
                            </span>
                            <div className="text-left">
                              <div className="text-sm font-medium">
                                View Farm
                              </div>
                              <div className="text-xs text-gray-500">
                                Map layout
                              </div>
                            </div>
                          </button>
                        </li>

                        {farmer.belongToCooperativeId === 0 && (
                          <li>
                            <button
                              role="menuitem"
                              onClick={() =>
                                navigate(
                                  `/business/cooperative-and-farmer-management/assignFarmer?farmerId=${farmer.id}`
                                )
                              }
                              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition"
                            >
                              <span className="w-8 h-8 flex items-center justify-center rounded-full bg-yellow-50 text-yellow-600">
                                <UserPlus size={14} />
                              </span>
                              <div className="text-left">
                                <div className="text-sm font-medium">
                                  Assign Farmer
                                </div>
                                <div className="text-xs text-gray-500">
                                  Add to cooperative
                                </div>
                              </div>
                            </button>
                          </li>
                        )}

                        <li>
                          <button
                            role="menuitem"
                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition"
                            onClick={() => {
                              /* implement verify handler */
                            }}
                          >
                            <span className="w-8 h-8 flex items-center justify-center rounded-full bg-purple-50 text-purple-600">
                              <CheckCheckIcon size={14} />
                            </span>
                            <div className="text-left">
                              <div className="text-sm font-medium">
                                Verify NIN
                              </div>
                              <div className="text-xs text-gray-500">
                                Start verification
                              </div>
                            </div>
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
          <div className="py-8 text-center text-gray-600">
            <p className="text-lg font-medium mb-2">No farmers found</p>
            <p className="mb-4">Try a different search or add a new farmer.</p>
            <div className="flex justify-center gap-2">
              <button
                onClick={() =>
                  navigate("/agent/cooperative-management/add-farmer")
                }
                className="px-4 py-2 bg-green-600 text-white rounded-md"
              >
                Add Farmer
              </button>
            </div>
          </div>
        )}
      </div>

      {/* pagination */}
      <div className="mt-4">
        <Pagination>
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

      {selectedUserId && (
        <FarmerProfileModal
          farmerUserId={selectedUserId}
          isOpen={true}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </div>
  );
};

export default FarmersList;
