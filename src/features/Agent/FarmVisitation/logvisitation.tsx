/* eslint-disable @typescript-eslint/no-explicit-any */
import { ArrowLeft } from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { API } from "@/config";
import { Farmers } from "@/services/admin/farmers/types";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";
import { VisitationLogRequest, VisitationType } from "@/services/admin/farmvisitation/types";
import { agentManagementApis } from "@/services/agent";
import type { Farmers as AgentFarmersType } from "@/services/agent/type";
import { selectBusinessCode } from "@/states/slices/businessReducer";
const Logvisitation = () => {
  const navigate = useNavigate();

  const [pageSize] = useState(5);
  const [pageNumber] = useState(1);
  const [selectedType, setSelectedType] = useState(0);
  const [selectedfarmer, setSelectedFarmer] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const businessCode = useSelector(selectBusinessCode);
  const [visitationTypes, setTypes] = useState<VisitationType[]>([]);
const [imageFile, setImageFile] = useState<File | null>(null);
const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [formData, setFormData] = useState<VisitationLogRequest>({
    farmActivityId: 0,
    farmerUserId: "",
    description: "",
    recommendation: "",
    farmerTransportCost: 0,
    farmerLabourCost:0,
    inputCost:0,
    inputType:"",
    otherCost:0,
    totalCost: 0,
    supportingImageUrl: "",
  });
  const getTypes = async () => {
    try {
      const params = {
        businessCode: businessCode
      };
      const response = await farmvisitationApis.getVisitationTypes(params);
      setTypes(response.data);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getTypes();
  }, []);

  const handleVisitationTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const farmActivityId = Number(e.target.value);
    setSelectedType(farmActivityId);
    setFormData((prev) => ({
      ...prev,
      farmActivityId,
    }));
  };

const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (file) {
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }
};

  const getFarmers = async () => {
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

    const mappedFarmers: Farmers[] = (response.data || []).map(
      (agentFarmer: AgentFarmersType) => ({
        belongToBusinessCode: businessCode || "",
        name: agentFarmer.fullName,
        location: agentFarmer.state || "",
        state: agentFarmer.state,
        lga: agentFarmer.lga,
        phoneNumber: "",
        email: null,
        userId: agentFarmer.farmerUserId,
        id: parseInt(agentFarmer.farmerUserId, 10) || 0,
        onBoardedOn: agentFarmer.dateAdded,
        gender: "",
        cooperativeName: agentFarmer.cooperativeStatus || "",
        belongToCooperativeId: 0,
        farmerImage: "",
        Bvn: undefined,
        isNinVerified: false,
        nin: undefined,
        organizationCode: undefined,
      })
    );

    setFarmers(mappedFarmers);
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
    if (!selectedType)
      return toast.error("Please select a visitation type");
    if (!selectedfarmer)
      return toast.error("Please select a farmer to log activity for");

    setIsLoading(true);
    try {

      //supporting-image
       let imageUrl = "";

    if (imageFile) {
      const imageFormData = new FormData();
      imageFormData.append("file", imageFile);

      const imageRes = await API.post("/api/lov/supporting-image", imageFormData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      imageUrl = imageRes.data.imageUrl;
    }
      const params = {
        businessCode
      };
      formData.supportingImageUrl= imageUrl;
      await farmvisitationApis.logVisitation(params, formData);
      toast.success("Visitation successfully saved");
      navigate("/agent/farm-visitation");
    } catch (error: any) {
      toast.error(error.response.data?.message || "an error occurred");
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
        <h1 className="text-2xl font-semibold">Farm Visitation</h1>
        <p className="text-gray-600">Log Visitation activity for farmer</p>
        <form
          className="flex flex-col gap-4 p-6 bg-white"
          onSubmit={handleSubmit}
        >
          <div className="flex flex-col gap-2 ">
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="farmActivityId"
              id="farmActivityId"
              value={selectedType || ""}
              onChange={handleVisitationTypeChange}
            >
              <option value="">Select Activity Type</option>
              {visitationTypes.map((type) => (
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
            <label htmlFor="description" className="text-sm font-medium">
              Describe Visitation
            </label>
            <input
              type="text"
              id="description"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Descrip the activity carried out on the farm"
              name="description"
              value={formData.description}
              onChange={handleChange}
            />
          </div>
 <div className="flex flex-col gap-2">
                  <label htmlFor="farmerTransportCost" className="text-sm font-medium">
                  Farmer transportation cost
                  </label>
                  <input
                    type="number"
                    name="farmerTransportCost"
                    value={formData.farmerTransportCost}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>
                 <div className="flex flex-col gap-2">
                  <label htmlFor="farmerLabourCost" className="text-sm font-medium">
                    Cost of labour
                  </label>
                  <input
                    type="number"
                    name="farmerLabourCost"
                    value={formData.farmerLabourCost}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>
 <div className="flex flex-col gap-2">
            <label htmlFor="inputType" className="text-sm font-medium">
              Input applied
            </label>
            <input
              type="text"
              id="inputType"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="e.g fertilizer"
              name="inputType"
              value={formData.inputType}
              onChange={handleChange}
            />
          </div>
                 <div className="flex flex-col gap-2">
                  <label htmlFor="inputCost" className="text-sm font-medium">
                  Cost of applied input
                  </label>
                  <input
                    type="number"
                    name="inputCost"
                    value={formData.inputCost}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>

                 <div className="flex flex-col gap-2">
                  <label htmlFor="otherCost" className="text-sm font-medium">
                  Other cost
                  </label>
                  <input
                    type="number"
                    name="otherCost"
                    value={formData.otherCost}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="recommendation" className="text-sm font-medium">
              Recommendation
            </label>
            <input
              type="text"
              id="recommendation"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter Recommendation to be considered by the business"
              name="recommendation"
              value={formData.recommendation}
              onChange={handleChange}
            />
          </div>
<div className="flex flex-col gap-2">
  <label htmlFor="image" className="text-sm font-medium">Snap Image</label>
  <input
    type="file"
    accept="image/*"
    capture="environment"
    onChange={handleImageChange}
    className="w-full p-2 border border-gray-300 rounded-md"
  />

  {previewUrl && (
    <div className="mt-2">
      <p className="text-sm text-gray-500">Image Preview:</p>
      <img
        src={previewUrl}
        alt="Preview"
        className="w-full max-w-sm rounded-lg shadow-md border"
      />
    </div>
  )}
</div>



          <button
            type="submit"
            className="bg-green-500 text-white p-2 rounded-md"
            disabled={isLoading}
          >
            {isLoading ? "Adding..." : "Submit Log"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Logvisitation;
