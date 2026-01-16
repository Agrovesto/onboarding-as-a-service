/* eslint-disable react/react-in-jsx-scope */
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useState, useEffect } from "react";
import { ArrowLeft, Users, Sprout, User, Layers, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import settingsApis from "@/services/admin/settings/settingsApi";
import toast from "react-hot-toast";
import overviewApis from "@/services/admin/overview/overviewApis";
import moment from "moment";

const OrganizationManagement = () => {
  const businessCode = useSelector(selectBusinessCode);
  const navigate = useNavigate();

  const [organizations, setOrganizations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [selectedOrgSummary, setSelectedOrgSummary] = useState<any | null>(
    null
  );

  const getOrganizations = async () => {
    try {
      const response = await settingsApis.getOrganizations({
        businessCode,
        pageNumber: 1,
        pageSize: 50,
      });

      setOrganizations(response.data || []);
    } catch (error) {
      toast.error("Failed to load organizations");
    } finally {
      setIsLoading(false);
    }
  };

  const getOrganizationSummary = async (organizationCode: string) => {
    try {
      setSummaryLoading(true);
      const params = {
        businessCode,
        organizationCode,
      };
      const response = await overviewApis.getOverviewSummary(params);

      setSelectedOrgSummary({
        organizationCode,
        ...response.data,
      });
    } catch (error) {
      toast.error("Failed to load summary");
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    getOrganizations();
  }, []);

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <h2 className="text-xl font-semibold mt-6 mb-4">Organizations</h2>
      <button
        className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
        onClick={() => navigate("add-organization")}
      >
        <Plus size={16} /> Onboard Organization
      </button>
      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-40 bg-gray-200 animate-pulse rounded-xl"
            ></div>
          ))}
        </div>
      ) : organizations.length === 0 ? (
        <div className="flex justify-center items-center h-40">
          <p className="text-xl font-medium">No organizations found</p>
        </div>
      ) : (
        <>
          {/* Organization Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
            {organizations.map((org, index) => (
              <div
                key={index}
                onClick={() => getOrganizationSummary(org.organizationCode)}
                className="cursor-pointer rounded-2xl bg-green-50 border border-green-200 shadow-sm hover:shadow-lg transition-all duration-300 p-6"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-green-800">
                      {org.organizationName}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">{org.location}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Code: {org.organizationCode}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Phone number:{" "}
                      <a
                        href={`tel:${org.contact}`}
                        className="text-green-700 underline hover:text-green-900"
                      >
                        {org.contact}
                      </a>
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Email:{" "}
                      <a
                        href={`mailto:${org.organizationEmail}`}
                        className="text-green-700 underline hover:text-green-900"
                      >
                        {org.organizationEmail}
                      </a>
                    </p>

                    <p className="text-[#222222] text-[13px]">
                      <span className="font-semibold">Onboarded:</span>{" "}
                      {moment(org.onBoardedOn).format("DD/MM/YYYY | hh:mm A")}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Kick: {org.kick}
                    </p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <Users className="text-green-700" size={20} />
                  </div>
                </div>

                <div className="mt-4 flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-600 rounded-full animate-pulse"></div>
                  <span className="text-sm text-green-700 font-medium">
                    Click to view summary
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* SUMMARY MODAL */}
      {selectedOrgSummary && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white rounded-2xl w-11/12 md:w-1/2 p-6 shadow-lg relative">
            {/* Close */}
            <button
              className="absolute top-3 right-3 text-gray-600 hover:text-gray-900"
              onClick={() => setSelectedOrgSummary(null)}
            >
              ✕
            </button>

            <h2 className="text-xl font-semibold text-center mb-4">
              Organization Summary
            </h2>

            {summaryLoading ? (
              <div className="text-center py-10">Loading summary...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                {/* Cooperatives */}
                <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                  <Layers size={32} className="mx-auto text-green-700" />
                  <p className="text-2xl font-bold mt-2">
                    {selectedOrgSummary?.totalCooperative}
                  </p>
                  <p className="text-sm text-gray-700">Cooperatives</p>
                </div>

                {/* Farmers */}
                <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                  <Sprout size={32} className="mx-auto text-green-700" />
                  <p className="text-2xl font-bold mt-2">
                    {selectedOrgSummary?.totalFarmer}
                  </p>
                  <p className="text-sm text-gray-700">Farmers</p>
                </div>

                {/* Agents */}
                <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                  <User size={32} className="mx-auto text-green-700" />
                  <p className="text-2xl font-bold mt-2">
                    {selectedOrgSummary?.totalAgents}
                  </p>
                  <p className="text-sm text-gray-700">Agents</p>
                </div>
              </div>
            )}

            <div className="text-center mt-6">
              <button
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                onClick={() => setSelectedOrgSummary(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationManagement;
