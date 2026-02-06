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

const Subscribe = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [pageSize] = useState(5);
  const [pageNumber] = useState(1);

  const [selectedBundle, setSelectedBundle] = useState(0);
  const [selectedFarmer, setSelectedFarmer] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [farmers, setFarmers] = useState<Farmers[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [accountDetails, setAccountDetails] = useState<AccountDetails>();

  const [formData, setFormData] = useState<SubscriptionInterestRequest>({
    interestedBundleId: 0,
    farmerUserId: "",
    quantityOfInterest: 0,
  });

  // =========================
  // FETCH BUNDLES
  // =========================
  const getBundles = async () => {
    try {
      const response = await bundleMgtApis.getBundles({ businessCode });
      setBundles(response.data || []);
    } catch (error) {
      toast.error("Failed to load bundles");
    }
  };

  // =========================
  // FETCH FARMERS
  // =========================
  const getFarmers = async () => {
    try {
      const response = await agentManagementApis.farmersByAgent({
        pageSize,
        pageNumber,
        userId: "", 
        businessCode,
        startDate: "",
        endDate: "",
        state: "",
        mappingStatus: "",
        cooperativeStatus: "",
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
    } catch (error) {
      toast.error("Failed to load farmers");
    }
  };

  // =========================
  // FETCH ONCE businessCode IS AVAILABLE
  // =========================
  useEffect(() => {
    if (!businessCode) return;

    const fetchAll = async () => {
      setIsLoading(true);
      await Promise.all([getBundles(), getFarmers()]);
      setIsLoading(false);
    };

    fetchAll();
  }, [businessCode, pageNumber, pageSize]);

  // =========================
  // HANDLE INPUTS
  // =========================
  const handleBundleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const interestedBundleId = Number(e.target.value);
    setSelectedBundle(interestedBundleId);

    setFormData((prev) => ({
      ...prev,
      interestedBundleId,
    }));
  };

  const handleFarmerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const farmerUserId = e.target.value;
    setSelectedFarmer(farmerUserId);

    setFormData((prev) => ({
      ...prev,
      farmerUserId,
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: Number(e.target.value) });
  };

  // =========================
  // HANDLE SUBMIT
  // =========================
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedBundle) return toast.error("Please select a bundle");
    if (!selectedFarmer) return toast.error("Please select a farmer");

    setIsSubmitting(true);

    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV,
      };

      const response = await agentManagementApis.logSubscriptionInterest(
        params,
        formData
      );

      if (response.succeeded) {
        setAccountDetails(response.data);
        setShowModal(true);
        toast.success("Interest added successfully");
      } else {
        toast.error("Account details not found");
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================
  // LOADING FALLBACK
  // =========================
  if (isLoading || !businessCode) {
    return (
      <div className="p-6 flex justify-center items-center min-h-[200px]">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  // =========================
  // MAIN UI
  // =========================
  return (
    <div className="p-6 flex flex-col gap-4">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Input Subscription</h1>
        <p className="text-gray-600">Farmer Input subscription interest</p>

        <form
          className="flex flex-col gap-4 p-6 bg-white"
          onSubmit={handleSubmit}
        >
          {/* Select Bundle */}
          <div className="flex flex-col gap-2">
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500"
              value={selectedBundle || ""}
              onChange={handleBundleChange}
            >
              <option value="">Select Bundle</option>
              {(bundles || []).map((bundle) => (
                <option key={bundle.id} value={bundle.id}>
                  {bundle.name}
                </option>
              ))}
            </select>
          </div>

          {/* Select Farmer */}
          <div className="flex flex-col gap-2">
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500"
              value={selectedFarmer || ""}
              onChange={handleFarmerChange}
            >
              <option value="">Select Farmer</option>
              {(farmers || []).map((farmer) => (
                <option key={farmer.userId} value={farmer.userId}>
                  {farmer.name}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">
              Enter Quantity of interest
            </label>
            <input
              type="number"
              name="quantityOfInterest"
              value={formData.quantityOfInterest}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-green-500 text-white p-2 rounded-md"
          >
            {isSubmitting ? "Adding..." : "Submit"}
          </button>
        </form>
      </div>

      {/* MODAL */}
      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-xl font-semibold">Payment Details</h2>
          <p className="text-gray-600">
            Kindly pay the equity fee for your input interest
          </p>

          <p className="text-[#222222] text-[20px] font-medium">
            <span className="font-semibold">Amount: </span>
            {accountDetails?.amount.toLocaleString("en-NG", {
              style: "currency",
              currency: "NGN",
            })}
          </p>

          <p className="text-[14px] font-medium">
            <span className="font-semibold">Bank Name:</span>{" "}
            {accountDetails?.bankName}
          </p>

          <p className="text-[14px] font-medium">
            <span className="font-semibold">Account Number:</span>{" "}
            {accountDetails?.accountNumber}
          </p>

          <p className="text-[14px] font-medium">
            <span className="font-semibold">Account Name:</span>{" "}
            {accountDetails?.accountName}
          </p>
        </Modal>
      )}
    </div>
  );
};

export default Subscribe;
