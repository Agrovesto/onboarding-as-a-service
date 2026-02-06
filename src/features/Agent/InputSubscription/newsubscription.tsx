/* eslint-disable @typescript-eslint/no-explicit-any */
import { ArrowLeft } from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import Modal from "@/components/ui/modal";
import bundleMgtApis from "@/services/admin/bundlemgt/bundleMgtApis";
import { Bundle } from "@/services/admin/bundlemgt/types";
import { Farmers } from "@/services/admin/farmers/types";
import { agentManagementApis } from "@/services/agent";
import {
  AccountDetails,
  SubscriptionInterestRequest,
  Farmers as AgentFarmers,
} from "@/services/agent/type";
import { selectBusinessCode } from "@/states/slices/businessReducer";

const NewSubscription = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  // States
  const [pageSize] = useState(5);
  const [pageNumber] = useState(1);

  const [selectedBundle, setSelectedBundle] = useState(0);
  const [selectedFarmer, setSelectedFarmer] = useState("");
  const [formData, setFormData] = useState<SubscriptionInterestRequest>({
    interestedBundleId: 0,
    farmerUserId: "",
    quantityOfInterest: 0,
  });

  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [farmers, setFarmers] = useState<Farmers[]>([]);

  const [isBundlesLoading, setIsBundlesLoading] = useState(false);
  const [isFarmersLoading, setIsFarmersLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [bundlesError, setBundlesError] = useState("");
  const [farmersError, setFarmersError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [accountDetails, setAccountDetails] = useState<AccountDetails>();

  // Fetch bundles
  const getBundles = async () => {
    setIsBundlesLoading(true);
    setBundlesError("");
    try {
      const response = await bundleMgtApis.getBundles({ businessCode });
      setBundles(response.data || []);
      if (!response.data || response.data.length === 0) {
        setBundlesError("No bundles available");
      }
    } catch (error: any) {
      const message = error?.message || "Failed to load bundles";
      toast.error(message);
      setBundlesError(message);
    } finally {
      setIsBundlesLoading(false);
    }
  };

  // Fetch farmers
  const getFarmers = async () => {
    setIsFarmersLoading(true);
    setFarmersError("");
    try {
      const response = await agentManagementApis.farmersByAgent({
        pageSize,
        pageNumber,
        startDate: "",
        endDate: "",
        state: "",
        mappingStatus: "",
        cooperativeStatus: "",
        userId: "",
        businessCode,
      });
      
      // Map agent Farmers type to admin Farmers type
      const mappedFarmers: Farmers[] = (response.data || []).map((agentFarmer: AgentFarmers) => ({
        belongToBusinessCode: businessCode || '',
        name: agentFarmer.fullName,
        location: agentFarmer.state || '',
        state: agentFarmer.state,
        lga: agentFarmer.lga,
        phoneNumber: '', // Not available in agent type
        email: null,
        userId: agentFarmer.farmerUserId,
        id: parseInt(agentFarmer.farmerUserId) || 0,
        onBoardedOn: agentFarmer.dateAdded,
        gender: '',
        cooperativeName: agentFarmer.cooperativeStatus || '',
        belongToCooperativeId: 0,
        farmerImage: '',
        Bvn: undefined,
        isNinVerified: false,
        nin: undefined,
        organizationCode: undefined,
      }));
      
      setFarmers(mappedFarmers);
      if (!mappedFarmers || mappedFarmers.length === 0) {
        setFarmersError("No farmers available");
      }
    } catch (error: any) {
      const message = error?.message || "Failed to load farmers";
      toast.error(message);
      setFarmersError(message);
    } finally {
      setIsFarmersLoading(false);
    }
  };

  useEffect(() => {
    getBundles();
    getFarmers();
  }, [pageSize, pageNumber]);

  // Handlers
  const handleBundleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const interestedBundleId = Number(e.target.value);
    setSelectedBundle(interestedBundleId);
    setFormData((prev) => ({ ...prev, interestedBundleId }));
  };

  const handleFarmerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const farmerUserId = e.target.value;
    setSelectedFarmer(farmerUserId);
    setFormData((prev) => ({ ...prev, farmerUserId }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedBundle) return toast.error("Please select a bundle");
    if (!selectedFarmer) return toast.error("Please select a farmer");

    setIsSubmitting(true);
    try {
      const params = { businessCode, env: import.meta.env.VITE_ENV };
      const response = await agentManagementApis.logSubscriptionInterest(
        params,
        formData
      );
      const {accountNumber} = response.data;

      if (accountNumber) {
        setAccountDetails(response.data);
        setShowModal(true);
        toast.success("Interest added successfully");
      } else {
        toast.error("Account details not found. Please update farmer profile.");
        navigate(`/agent/settings/farmer-profile?farmer=${selectedFarmer}`);
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.message || error?.message || "An error occurred";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 flex flex-col gap-4 min-h-[400px]">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} /> Back
      </button>

      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Input Subscription</h1>
        <p className="text-gray-600">Farmer Input subscription interest</p>

        <form
          className="flex flex-col gap-4 p-6 bg-white rounded-md shadow"
          onSubmit={handleSubmit}
        >
          {/* Bundle Select */}
          <div className="flex flex-col gap-2">
            <label htmlFor="interestedBundleId" className="text-sm font-medium">
              Select Bundle
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="interestedBundleId"
              id="interestedBundleId"
              value={selectedBundle || ""}
              onChange={handleBundleChange}
              disabled={isBundlesLoading || bundles.length === 0}
            >
              <option value="">
                {isBundlesLoading
                  ? "Loading bundles..."
                  : bundlesError
                  ? bundlesError
                  : "Select Bundle"}
              </option>
              {bundles.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          {/* Farmer Select */}
          <div className="flex flex-col gap-2">
            <label htmlFor="farmerUserId" className="text-sm font-medium">
              Select Farmer
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="farmerUserId"
              id="farmerUserId"
              value={selectedFarmer || ""}
              onChange={handleFarmerChange}
              disabled={isFarmersLoading || farmers.length === 0}
            >
              <option value="">
                {isFarmersLoading
                  ? "Loading farmers..."
                  : farmersError
                  ? farmersError
                  : "Select Farmer"}
              </option>
              {farmers.map((farmer) => (
                <option key={farmer.userId} value={farmer.userId}>
                  {farmer.name}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity Input */}
          <div className="flex flex-col gap-2">
            <label htmlFor="quantityOfInterest" className="text-sm font-medium">
              Enter Quantity of Interest
            </label>
            <input
              type="number"
              id="quantityOfInterest"
              name="quantityOfInterest"
              value={formData.quantityOfInterest}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md"
              min={0}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="bg-green-500 text-white p-2 rounded-md disabled:bg-green-300"
            disabled={
              isSubmitting || bundles.length === 0 || farmers.length === 0
            }
          >
            {isSubmitting ? "Adding..." : "Submit"}
          </button>
        </form>
      </div>

      {/* Modal */}
      {showModal && accountDetails && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-xl font-semibold">Payment Details</h2>
          <p className="text-gray-600 mb-2">
            Kindly pay the equity fee for your input interest
          </p>
          <p className="text-[#222222] text-[20px] font-medium">
            <span className="font-semibold">Amount: </span>
            {accountDetails.amount.toLocaleString("en-NG", {
              style: "currency",
              currency: "NGN",
            })}
          </p>
          <p className="text-[#222222] text-[14px] font-medium">
            <span className="font-semibold">Bank Name: </span>
            {accountDetails.bankName}
          </p>
          <p className="text-[#222222] text-[14px] font-medium">
            <span className="font-semibold">Account Number: </span>
            {accountDetails.accountNumber}
          </p>
          <p className="text-[#222222] text-[14px] font-medium">
            <span className="font-semibold">Account Name: </span>
            {accountDetails.accountName}
          </p>
        </Modal>
      )}
    </div>
  );
};

export default NewSubscription;
