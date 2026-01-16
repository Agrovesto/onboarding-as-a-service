import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import toast from "react-hot-toast";
import {
  Cities,
  CitiesResponse,
  States,
  WardResponse,
  Wards,
  StatesResponse,
} from "@/services/admin/agents/types";

import { agentManagementApis } from "@/services/agent";
import { sharedApis } from "@/services/shared";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import cooperativeApis from "@/services/admin/cooperatives/cooperativeApis";
import { education, UserModel, valueChainData } from "@/services/shared/type";
// src/utils/networkUtils.ts
export const checkInternetConnection = async (): Promise<boolean> => {
  return navigator.onLine;
};

export const onInternetReconnect = (callback: () => void) => {
  window.addEventListener("online", callback);
  return () => window.removeEventListener("online", callback);
};

const AdminAddFarmer = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [customItems, setCustomItems] = useState<Record<string, string>>({});

  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);

  const [wards, setWards] = useState<Wards[]>([]);

  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();
  const [selectedWard, setSelectedWard] = useState<Wards>();
  const [stateSearchTerm, setStateSearchTerm] = useState("");

  const [selectedGender, setSelectedGender] = useState("");
  const [wardSearchTerm, setWardSearchTerm] = useState("");
  const { cooperativeId: routeCooperativeId } = useParams();
  const [cooperativeId, setCooperativeId] = useState<string | null>(
    routeCooperativeId || null
  );
  const [cooperatives, setCooperatives] = useState<any[]>([]);
  const [isCoopDropdownOpen, setIsCoopDropdownOpen] = useState(false);
  const [coopSearchTerm, setCoopSearchTerm] = useState("");

  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
  const [selectedAlias, setSelectedAlias] = useState("");
  //const NIN_LENGTH = 11;
  const [nin, setNin] = useState("");
  const [verifyNin, setVerifyNin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedValueChains, setSelectedValueChains] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<Record<string, string[]>>(
    {}
  );

  const [formData, setFormData] = useState<UserModel>({
    phoneNumber: "",
    dateOfBirth: "",
    farmerCategory: "",
    isActive: true,
    yearsInAgric: 0,
    shouldVerifyNin: false,
    userType: "Farmer",
    valueChainDto: [{ valueChainType: "", items: [""] }],
  });
  useEffect(() => {
    if (!routeCooperativeId) {
      const fetchCooperatives = async () => {
        try {
          const response = await cooperativeApis.getCooperatives({
            businessCode,
          });
          setCooperatives(response.data || []);
        } catch (error) {
          console.error("Error fetching cooperatives:", error);
        }
      };
      fetchCooperatives();
    }
  }, [routeCooperativeId, businessCode]);

  // Save whenever data changes
  useEffect(() => {
    localStorage.setItem("customValueChains", JSON.stringify(valueChainData));
  }, [valueChainData]);

  //fetch banks

  const getStates = async () => {
    try {
      const response: StatesResponse = await sharedApis.getStates();
      setStates(response.data);
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  };
  useEffect(() => {
    getStates();
  }, []);

  const filteredStates = states?.length
    ? states.filter((state: States) =>
        state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
      )
    : [];

  const filteredLgas = cities?.length
    ? cities.filter((lga: Cities) =>
        lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
      )
    : [];

  const filteredWards = wards?.length
    ? wards.filter((ward: Wards) =>
        ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
      )
    : [];

  const getWards = async () => {
    try {
      const response: WardResponse = await sharedApis.getWards(
        Number(selectedLga?.lgaId)
      );
      setWards(response.data);
    } catch (error) {
      console.error("Error fetching wards:", error);
    }
  };

  useEffect(() => {
    if (selectedLga) {
      getWards();
    }
  }, [selectedLga]);

  const getCities = async () => {
    try {
      const response: CitiesResponse = await sharedApis.getCities(
        Number(selectedState?.stateId)
      );
      setCities(response.data);
    } catch (error) {
      console.error("Error fetching cities:", error);
    }
  };

  useEffect(() => {
    if (selectedState) {
      getCities();
    }
  }, [selectedState]);
  const handleGenderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gender = e.target.value;
    setSelectedGender(gender);
    setFormData((prev) => ({
      ...prev,
      gender,
    }));
  };

  const handleSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    const isOnline = await checkInternetConnection();
    console.log("online state", isOnline);
    if (!verifyNin && nin) {
      // Ask admin if they want to verify
      setShowVerificationModal(true);
      return;
    }

    // Proceed directly when no NIN entered
    await handleSubmitWithVerification(false);
  };

  useEffect(() => {
    const params = {
      businessCode: businessCode,
      env: import.meta.env.VITE_ENV,
      cooperativeId: cooperativeId as string,
    };

    const tryResubmitQueue = async () => {
      const queueData = localStorage.getItem("offlineFarmerQueue");
      const checkOnlineStatus = await checkInternetConnection();

      if (!checkOnlineStatus || !queueData) return;

      toast.success("Network detected. Syncing saved forms.");
      let queue = JSON.parse(queueData);
      if (!Array.isArray(queue) || queue.length === 0) return;

      setIsLoading(true);
      const successfulSubmissions: any[] = [];

      for (let i = 0; i < queue.length; i++) {
        try {
          const form = queue[i];
          console.log("submitting form sync");
          await agentManagementApis.createFarmer(params, form);
          successfulSubmissions.push(i); // mark for removal
        } catch (err) {
          console.error(
            "Submission failed for one entry, will retry later.",
            err
          );
          // Stop processing further to retry later
          break;
        }
      }

      // Remove successfully submitted items from queue
      if (successfulSubmissions.length > 0) {
        queue = queue.filter((_, idx) => !successfulSubmissions.includes(idx));
        localStorage.setItem("offlineFarmerQueue", JSON.stringify(queue));
        toast.success(
          `${successfulSubmissions.length} offline form(s) submitted`
        );
      }

      setIsLoading(false);
    };

    window.addEventListener("online", tryResubmitQueue);
    tryResubmitQueue(); // Run immediately if online

    return () => {
      window.removeEventListener("online", tryResubmitQueue);
    };
  }, []);

  const [queuedCount, setQueuedCount] = useState(0);

  useEffect(() => {
    const checkQueue = () => {
      const queue = JSON.parse(
        localStorage.getItem("offlineFarmerQueue") || "[]"
      );
      setQueuedCount(queue.length);
    };

    checkQueue();
    window.addEventListener("storage", checkQueue);

    return () => window.removeEventListener("storage", checkQueue);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // if (name === "nin" && value.length === NIN_LENGTH) {
    //   verifyNIN(value);
    // }
  };
  const handleNinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNin(e.target.value);
  };

  const handleVerifyConfirm = async () => {
    setLoading(true);
    try {
      // You can still call your NIN verification API here if needed
      // toast.loading("Verifying NIN...");
      // const res = await API.get<ApiResponse<NINVerificationResponse>>(
      //   `api/lov/nin/${nin}`
      // );
      // toast.dismiss();
      // toast.success("NIN verified and details prepopulated!");

      setVerifyNin(true);
      setShowVerificationModal(false);

      // Proceed with form submission and include shouldVerifyNin = true
      handleSubmitWithVerification(true);
    } catch (error: any) {
      toast.dismiss();
      toast.error(error.response?.data?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSkipVerification = () => {
    setVerifyNin(false);
    setShowVerificationModal(false);

    // Proceed with form submission and include shouldVerifyNin = false
    handleSubmitWithVerification(false);
  };

  // New wrapper around handleSubmit to include verification flag
  const handleSubmitWithVerification = async (shouldVerify: boolean) => {
    const payloadWithVerify = {
      ...formData,
      nin,
      shouldVerifyNin: shouldVerify,
    };
    await handleSubmitCustom(payloadWithVerify);
  };

  // Extracted core submit logic to reuse
  const handleSubmitCustom = async (payload: any) => {
    const isOnline = await checkInternetConnection();

    const params = {
      businessCode,
      env: import.meta.env.VITE_ENV,
      cooperativeId: cooperativeId ?? 0,
    };

    if (isOnline) {
      try {
        setIsLoading(true);

        const response = await agentManagementApis.createFarmer(
          params,
          payload
        );
        toast.success(response?.message);
        navigate(`/business/cooperative-and-farmer-management`);
      } catch (error: any) {
        toast.error(error.response?.data?.message || "Unable to submit data");
      } finally {
        setIsLoading(false);
      }
    } else {
      const existingQueue = JSON.parse(
        localStorage.getItem("offlineFarmerQueue") || "[]"
      );
      existingQueue.push(payload);
      localStorage.setItem("offlineFarmerQueue", JSON.stringify(existingQueue));
      toast.success(
        "No internet. Form saved and will be submitted when online."
      );
    }
  };

  const handleValueChainToggle = (type: string) => {
    const updated = selectedValueChains.includes(type)
      ? selectedValueChains.filter((v) => v !== type)
      : [...selectedValueChains, type];
    setSelectedValueChains(updated);
  };

  // Handle toggling of individual item
  const handleItemToggle = (valueChainType: string, item: string) => {
    const currentItems = selectedItems[valueChainType] || [];
    const updatedItems = currentItems.includes(item)
      ? currentItems.filter((i) => i !== item)
      : [...currentItems, item];

    setSelectedItems((prev) => ({
      ...prev,
      [valueChainType]: updatedItems,
    }));
  };

  const handleCustomItemChange = (valueChainType: string, value: string) => {
    setCustomItems((prev) => ({
      ...prev,
      [valueChainType]: value,
    }));
  };
  // Add custom item to selected list
  const handleAddCustomItem = (valueChainType: string) => {
    const customItem = customItems[valueChainType]?.trim();
    if (!customItem) return;

    setSelectedItems((prev) => ({
      ...prev,
      [valueChainType]: [...(prev[valueChainType] || []), customItem],
    }));

    setCustomItems((prev) => ({
      ...prev,
      [valueChainType]: "",
    }));
  };

  // 🔁 Keep formData.valueChainDto in sync automatically
  useEffect(() => {
    if (!selectedCategory) return;

    const dto = selectedValueChains.map((vc) => ({
      valueChainType: vc,
      items: selectedItems[vc] || [],
    }));

    setFormData((prev) => ({
      ...prev,
      farmerCategory: selectedCategory,
      valueChainDto: dto,
    }));
  }, [selectedCategory, selectedValueChains, selectedItems]);
  const currentCategory = valueChainData.find(
    (c) => c.FarmerCategory === selectedCategory
  );

  const handleAliasChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const alias = e.target.value;
    setSelectedAlias(alias);
    setFormData((prev) => ({
      ...prev,
      alias,
    }));
  };

  return (
    <div className="flex flex-col gap-4 lg:p-6 p-0 pt-2 lg:pt-0">
      <div className="flex bg-white rounded-lg p-4 gap-2 flex-col">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={18} />
          Back
        </button>
        <h1 className="lg:text-2xl font-semibold text-[24px]">Add Farmer</h1>
        {queuedCount > 0 && (
          <p className="text-sm text-yellow-600">
            {queuedCount} offline form(s) waiting to sync
          </p>
        )}

        <form
          className="flex flex-col gap-4 p-6 bg-white"
          onSubmit={handleSubmit}
        >
          {!routeCooperativeId && (
            <div className="relative">
              <label
                htmlFor="cooperative"
                className="block text-sm font-medium text-primary50 mb-1"
              >
                Select Cooperative
              </label>
              <div
                className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
                onClick={() => setIsCoopDropdownOpen(!isCoopDropdownOpen)}
              >
                <input
                  type="text"
                  id="cooperative"
                  name="cooperative"
                  value={
                    cooperatives.find((c) => c.id === cooperativeId)?.name || ""
                  }
                  className="w-full py-2 bg-transparent focus:outline-none"
                  placeholder="Search or select cooperative"
                  readOnly
                />
                <ChevronDown className="text-gray-400" />
              </div>

              {isCoopDropdownOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                  <div className="sticky top-0 bg-white p-2 border-b border-gray-200">
                    <div className="relative">
                      <input
                        type="text"
                        value={coopSearchTerm}
                        onChange={(e) => setCoopSearchTerm(e.target.value)}
                        className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                        placeholder="Search cooperatives..."
                      />
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    </div>
                  </div>

                  {cooperatives
                    .filter((c) =>
                      c.name
                        .toLowerCase()
                        .includes(coopSearchTerm.toLowerCase())
                    )
                    .map((coop) => (
                      <div
                        key={coop.id}
                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => {
                          setCooperativeId(coop.id);
                          setIsCoopDropdownOpen(false);
                          setCoopSearchTerm("");
                        }}
                      >
                        {coop.name}
                      </div>
                    ))}

                  {cooperatives.length === 0 && (
                    <div className="px-4 py-2 text-gray-500">
                      No cooperative found
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {/* Farmer Category */}
          <div className="mb-4">
            <label className="block font-medium mb-1">Farmer Category</label>
            <select
              className="w-full border rounded p-2"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedValueChains([]);
                setSelectedItems({});
              }}
            >
              <option value="">Select Category</option>
              {valueChainData.map((cat) => (
                <option key={cat.FarmerCategory} value={cat.FarmerCategory}>
                  {cat.FarmerCategory}
                </option>
              ))}
            </select>
          </div>

          {/* Value Chain and Items */}
          {selectedCategory && (
            <div>
              <h3 className="font-semibold text-lg mb-2">Select Value Chain</h3>
              {currentCategory?.ValueChainType?.map((vc) => (
                <div key={vc.name} className="mb-4 border p-3 rounded-lg">
                  <label className="flex items-center space-x-2 font-medium">
                    <input
                      type="checkbox"
                      checked={selectedValueChains.includes(vc.name)}
                      onChange={() => handleValueChainToggle(vc.name)}
                    />
                    <span>{vc.name}</span>
                  </label>

                  {/* Items under each value chain */}
                  {selectedValueChains.includes(vc.name) && (
                    <div className="ml-6 mt-2">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {vc.FarmerValueChainItem.map((item) => (
                          <label
                            key={item.name}
                            className="flex items-center space-x-2"
                          >
                            <input
                              type="checkbox"
                              checked={
                                selectedItems[vc.name]?.includes(item.name) ||
                                false
                              }
                              onChange={() =>
                                handleItemToggle(vc.name, item.name)
                              }
                            />
                            <span>{item.name}</span>
                          </label>
                        ))}
                      </div>

                      {/* ➕ Add custom item field */}
                      <div className="mt-3 flex items-center space-x-2">
                        <input
                          type="text"
                          placeholder="Add custom item..."
                          className="border rounded p-2 flex-1"
                          value={customItems[vc.name] || ""}
                          onChange={(e) =>
                            handleCustomItemChange(vc.name, e.target.value)
                          }
                        />
                        <button
                          type="button"
                          onClick={() => handleAddCustomItem(vc.name)}
                          className="bg-green-600 text-white px-3 py-1 rounded"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="block font-semibold">
              Highest Level Of Education
            </label>
            <select
              value={formData.farmerCategory}
              onChange={(e) => {
                const education = e.target.value;
                setFormData({
                  ...formData,
                  highestLevelOfEducation: education,
                });
              }}
              className="border p-2 w-full mt-1"
            >
              <option value="">Select</option>
              {education.map((cat) => (
                <option key={cat.Level} value={cat.Level}>
                  {cat.Level}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="yearsInAgric" className="text-sm font-medium">
              Years in Agribusiness
            </label>
            <input
              type="number"
              id="yearsInAgric"
              className="w-full p-2 border border-gray-300 rounded-md"
              name="yearsInAgric"
              value={formData.yearsInAgric}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="alias" className="text-sm font-medium">
              Title
            </label>
            <select
              id="alias"
              name="alias"
              value={selectedAlias}
              onChange={handleAliasChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="">Select a Title</option>
              {["Mr", "Mrs", "Miss"].map((aka) => (
                <option key={aka} value={aka}>
                  {aka}
                </option>
              ))}
            </select>
          </div>
          {/* <div className="flex flex-col gap-2">
            <label htmlFor="nin" className="text-sm font-medium">
              Nin
            </label>
            <input
              type="text"
              id="nin"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter nin"
              name="nin"
              pattern="\d{11}"
              value={formData.nin}
              onChange={handleChange}
            />
          </div>
          {isLoading && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm text-gray-600">Verifying nin...</span>
              <svg
                className="animate-spin h-5 w-5 text-gray-500"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                ></path>
              </svg>
            </div>
          )} */}
          <div>
            <label htmlFor="nin" className="block text-sm font-medium">
              NIN
            </label>
            <input
              id="nin"
              value={nin}
              onChange={handleNinChange}
              className="border border-gray-300 rounded-md p-2 w-full"
              placeholder="Enter farmer's NIN"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="firstName" className="text-sm font-medium">
              First Name
            </label>
            <input
              type="text"
              id="firstName"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter first name as it appears on your NIN"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="middleName" className="text-sm font-medium">
              Middle Name
            </label>
            <input
              type="text"
              id="middleName"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter middle name as it appears on your NIN"
              name="middleName"
              value={formData.middleName}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="lastName" className="text-sm font-medium">
              Last Name
            </label>
            <input
              type="text"
              id="lastName"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter last name as it appears on your NIN"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              type="text"
              id="email"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter email"
              name="email"
              value={formData.email}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="phoneNumber" className="text-sm font-medium">
              Phone Number
            </label>
            <input
              type="text"
              id="phoneNumber"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter phone number"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="dateOfBirth" className="text-sm font-medium">
              Date of Birth
            </label>
            <input
              type="date"
              id="dateOfBirth"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="dd-MMM-yyyy (e.g., 02-Mar-2024)"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="gender" className="text-sm font-medium">
              Select Gender
            </label>
            <select
              id="gender"
              name="gender"
              value={selectedGender}
              onChange={handleGenderChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="">Select a gender</option>
              {["Male", "Female"].map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="pin" className="text-sm font-medium">
              Pin
            </label>
            <input
              type="text"
              id="pin"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter pin"
              name="pin"
              value={formData.pin}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              type="text"
              id="password"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter password"
              name="password"
              value={formData.password}
              onChange={handleChange}
            />
          </div>
          <div className="relative">
            <label
              htmlFor="state"
              className="block text-sm font-medium text-primary50 mb-1"
            >
              Select state
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
            >
              <input
                type="text"
                id="state"
                name="state"
                value={selectedState?.state ? selectedState.state : ""}
                className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                  stateSearchTerm ? "text-gray-800" : "text-gray-500"
                }`}
                placeholder="Search or select state"
                readOnly
              />
              <ChevronDown className="text-gray-400" />
            </div>

            {isStateDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      value={stateSearchTerm}
                      onChange={(e) => setStateSearchTerm(e.target.value)}
                      className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                      placeholder="Search states..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                {filteredStates.map((st) => (
                  <div
                    key={st.state}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedState(st);
                      setFormData((prev) => ({ ...prev, state: st.state }));
                      setIsStateDropdownOpen(false);
                      setStateSearchTerm("");
                    }}
                  >
                    {st.state}
                  </div>
                ))}
                {filteredStates.length === 0 && (
                  <div className="px-4 py-2 text-gray-500">No state found</div>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <label
              htmlFor="lga"
              className="block text-sm font-medium text-primary50 mb-1"
            >
              Select Lga
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
            >
              <input
                type="text"
                id="lga"
                name="lga"
                value={selectedLga?.name ? selectedLga.name : ""}
                className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                  stateSearchTerm ? "text-gray-800" : "text-gray-500"
                }`}
                placeholder="Search or select lga"
                readOnly
              />
              <ChevronDown className="text-gray-400" />
            </div>

            {isLgaDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      value={lgaSearchTerm}
                      onChange={(e) => setLgaSearchTerm(e.target.value)}
                      className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                      placeholder="Search lga..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                {filteredLgas.map((lga) => (
                  <div
                    key={lga.name}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedLga(lga);
                      setFormData((prev) => ({ ...prev, city: lga.name }));
                      setIsLgaDropdownOpen(false);
                      setLgaSearchTerm("");
                    }}
                  >
                    {lga.name}
                  </div>
                ))}
                {filteredLgas.length === 0 && (
                  <div className="px-4 py-2 text-gray-500">No lga found</div>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <label
              htmlFor="ward"
              className="block text-sm font-medium text-primary50 mb-1"
            >
              Select Ward
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
            >
              <input
                type="text"
                id="ward"
                name="ward"
                value={selectedWard?.name ? selectedWard.name : ""}
                className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                  stateSearchTerm ? "text-gray-800" : "text-gray-500"
                }`}
                placeholder="Search or select ward"
                readOnly
              />
              <ChevronDown className="text-gray-400" />
            </div>

            {isWardDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      value={wardSearchTerm}
                      onChange={(e) => setWardSearchTerm(e.target.value)}
                      className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                      placeholder="Search lga..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                {filteredWards.map((wd) => (
                  <div
                    key={wd.name}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedWard(wd);
                      setFormData((prev) => ({ ...prev, ward: wd.name }));
                      setIsWardDropdownOpen(false);
                      setWardSearchTerm("");
                    }}
                  >
                    {wd.name}
                  </div>
                ))}
                {filteredWards.length === 0 && (
                  <div className="px-4 py-2 text-gray-500">No ward found</div>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="location" className="text-sm font-medium">
              Location
            </label>
            <input
              type="text"
              id="location"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter location"
              name="location"
              value={formData.location}
              onChange={handleChange}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="bvn" className="text-sm font-medium">
              Bvn
            </label>
            <input
              type="text"
              id="bvn"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter bvn"
              name="bvn"
              value={formData.bvn}
              pattern="\d{11}"
              onChange={handleChange}
            />
          </div>

          <button
            type="submit"
            className="bg-green-500 text-white p-2 rounded-md"
            disabled={isLoading}
          >
            {isLoading ? "Processing..." : "Add Farmer"}
          </button>
          {/* Modal Section */}
          {showVerificationModal && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
              <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
                <h2 className="text-lg font-semibold mb-2">
                  NIN Verification Fee
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Verifying this NIN will attract a small fee deducted from your
                  wallet. Do you want to proceed with NIN verification?
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    className="px-4 py-2 rounded-md border text-gray-700 hover:bg-gray-100"
                    onClick={handleSkipVerification}
                  >
                    No, Skip
                  </button>
                  <button
                    type="button"
                    className="px-4 py-2 rounded-md bg-green-600 text-white hover:bg-green-700"
                    onClick={handleVerifyConfirm}
                    disabled={loading}
                  >
                    Yes, Verify
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AdminAddFarmer;
