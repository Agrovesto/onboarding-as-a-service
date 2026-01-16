/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { agentManagementApis } from "@/services/agent";
import { Farmers } from "@/services/admin/farmers/types";
import { AccountDetails, SubscriptionInterestRequest } from "@/services/agent/type";
import { Bundle } from "@/services/admin/bundlemgt/types";
import bundleMgtApis from "@/services/admin/bundlemgt/bundleMgtApis";
import Modal from "@/components/ui/modal";
const NewSubscription = () => {
  const navigate = useNavigate();

  const [pageSize] = useState(5);
  const [pageNumber] = useState(1);
  const [selectedBundle, setSelectedBundle] = useState(0);
  const [selectedfarmer, setSelectedFarmer] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const businessCode = useSelector(selectBusinessCode);
  const [bundles, setBundles] = useState<Bundle[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [accountDetails, setAccountDetails] = useState<AccountDetails>();
  const [formData, setFormData] = useState<SubscriptionInterestRequest>({
    interestedBundleId: 0,
    farmerUserId: "",
    quantityOfInterest: 0,
  });

  const getBundles = async () => {
    const response = await bundleMgtApis.getBundles({
      businessCode,
    });
    setBundles(response.data);
    setIsLoading(false);
  };

  useEffect(() => {
    getBundles();
  }, [pageSize, pageNumber]);

  const handleBundleChanage = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const interestedBundleId = Number(e.target.value);
    setSelectedBundle(interestedBundleId);
    setFormData((prev) => ({
      ...prev,
      interestedBundleId,
    }));
  };


  const getFarmers = async () => {
    const response = await agentManagementApis.farmersByCooperative({
      pageSize,
      pageNumber,
      
        cooperativeId:0,
        //businessCode: businessCode
    });
    setFarmers(response.data);
  };

  useEffect(() => {
    getFarmers();
  }, [pageSize, pageNumber]);

  const handleFarmerChange = async (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const farmerUserId = e.target.value;
    setSelectedFarmer(farmerUserId);
    setFormData((prev) => ({
      ...prev,
      farmerUserId,
    }));


  };
  // handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  
    if (!selectedBundle)
      return toast.error("Please select a bundle");
    if (!selectedfarmer)
      return toast.error("Please select a farmer");
  
    setIsLoading(true);
  
    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV
      };
      const response = await agentManagementApis.logSubscriptionInterest(params, formData);
      
      const accountNumber = response?.data?.accountNumber;
  
      if (accountNumber) {
        setAccountDetails(response.data);
        setShowModal(true);
        toast.success("Interest added successfully");
      } 
      else if (!accountNumber) {
        toast.error("Account details not found. Please update farmer profile.");
        navigate(`/agent/settings/farmer-profile?farmer=${selectedfarmer}`);
      } 
      else {
        toast.error("Could not submit interest");
      }
  
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || "An error occurred";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };
  
  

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
          <div className="flex flex-col gap-2 ">
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="interestedBundleId"
              id="interestedBundleId"
              value={selectedBundle || ""}
              onChange={handleBundleChanage}
            >
              <option value="">Select Bundle</option>
              {bundles.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2 ">
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="farmerUserId"
              id="farmerUserId"
              value={selectedfarmer || ""}
              onChange={handleFarmerChange}
            >
              <option value="">Select Farmer</option>
              {farmers.map((farmer) => (
                <option key={farmer.userId} value={farmer.userId}>
                  {farmer.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="quantityOfInterest" className="text-sm font-medium">
              Enter Quantity of interest
            </label>
            <input
              type="number"
              id="quantityOfInterest"
              className="w-full p-2 border border-gray-300 rounded-md"

              name="quantityOfInterest"
              value={formData.quantityOfInterest}
              onChange={handleChange}
            />
          </div>


          <button
            type="submit"
            className="bg-green-500 text-white p-2 rounded-md"
            disabled={isLoading}
          >
            {isLoading ? "Adding..." : "Submit"}
          </button>
        </form>
      </div>
      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-xl font-semibold">Payment Details</h2>
          <p className="text-gray-600" >  Kindly pay the equity fee for your input interest</p>
          <p className="text-[#222222] text-[20px] font-medium">
            <span className="font-semibold">  Amount:  </span>{" "}

            {accountDetails?.amount.toLocaleString("en-NG", {
              style: "currency",
              currency: "NGN",
            })}</p>

          <p className="text-[#222222] text-[14px] font-medium">
            <span className="font-semibold">Bank Name:</span>{" "}
            {accountDetails?.bankName}
          </p>
          <p className="text-[#222222] text-[14px] font-medium">

            <span className="font-semibold">  Account Number: </span>{" "}
            {accountDetails?.accountNumber}</p>
          <p className="text-[#222222] text-[14px] font-medium">

            <span className="font-semibold">    Account Name:  </span>{" "}

            {accountDetails?.accountName}</p>

        </Modal>
      )}

    </div>
  );
};
export default NewSubscription;
