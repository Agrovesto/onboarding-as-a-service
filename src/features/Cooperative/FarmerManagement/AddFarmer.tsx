import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import toast from "react-hot-toast";
import {
  Bank,
  BankResponse,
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
import { API } from "@/config";
import { ApiResponse } from "@/services/admin/warehouses/types";
import {
  education,
  NINVerificationResponse,
  valueChainData,
} from "@/services/shared/type";
const AddFarmer = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);

  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);

  const [wards, setWards] = useState<Wards[]>([]);

  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();
  const [selectedWard, setSelectedWard] = useState<Wards>();
  const [stateSearchTerm, setStateSearchTerm] = useState("");
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { cooperativeId } = useParams();
  const [selectedGender, setSelectedGender] = useState("");
  const [wardSearchTerm, setWardSearchTerm] = useState("");

  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
  const [selectedAlias, setSelectedAlias] = useState("");
  const NIN_LENGTH = 11;
  const [isVerifying, setIsVerifying] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    middleName: "",
    phoneNumber: "",
    email: "",
    dateOfBirth: "",
    pin: "",
    password: "",
    location: "",
    state: "",
    lga: "",
    bvn: "",
    nin: "",
    gender: "",
    bankAccount: "",
    bankName: "",
    userType: "Farmer",
    accountName: "",
    alias: "",
    ward: "",
    photo: "",
    farmerCategory: "",
    yearsInAgric: "",
    highestLevelOfEducation: "",
    selectedTypes: [] as string[],
    selectedItems: {} as Record<string, string[]>,
  });
  const nameEnquiry = async (params: {
    env: string;
    accountNumber: string;
    bankCode: string;
  }) => {
    const response = await API.get<ApiResponse<any>>(
      `api/lov/resolve-user-account/${params.accountNumber}/${params.bankCode}?env=${params.env}`
    );
    return response.data;
  };
  useEffect(() => {
    const { bankAccount, bankName } = formData;

    if (bankAccount.length === 10 && bankName) {
      setIsVerifying(true);
      nameEnquiry({
        env: import.meta.env.VITE_ENV,
        accountNumber: bankAccount,
        bankCode: bankName,
      })
        .then((data) => {
          if (data?.data.data.accountName) {
            setFormData((prev) => ({
              ...prev,
              accountName: data?.data.data.accountName,
            }));
          } else {
            setFormData((prev) => ({
              ...prev,
              accountName: "",
            }));
          }
        })
        .catch(() => {
          setFormData((prev) => ({
            ...prev,
            accountName: "",
          }));
        })
        .finally(() => {
          setIsVerifying(false);
        });
    } else {
      setFormData((prev) => ({
        ...prev,
        accountName: "",
      }));
    }
  }, [formData.bankAccount, formData.bankName]);

  //fetch banks
  const getBanks = async () => {
    try {
      const response: BankResponse = await sharedApis.getBanks();
      setBanks(response.data);
    } catch (error) {
      console.error("Error fetching banks:", error);
    }
  };
  const getStates = async () => {
    try {
      const response: StatesResponse = await sharedApis.getStates();
      setStates(response.data);
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  };
  useEffect(() => {
    getBanks();
    getStates();
  }, []);

  const filteredBanks = banks?.length
    ? banks.filter((bank: Bank) =>
        bank.bankname.toLowerCase().includes(stateSearchTerm.toLowerCase())
      )
    : [];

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

  const checkInternetConnection = async (): Promise<boolean> => {
    try {
      const response = await fetch("https://www.agrovesto.com/", {
        method: "HEAD",
        cache: "no-store",
      });
      return response.ok;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const isOnline = await checkInternetConnection();
    const payload = {
      ...formData,
      valueChainSelections: Object.entries(formData.selectedItems).map(
        ([type, items]) => ({
          valueChainType: type,
          items,
        })
      ),
    };
    const params = {
      businessCode: businessCode,
      env: import.meta.env.VITE_ENV,
      cooperativeId: 0,
    };
    if (isOnline) {
      try {
        setIsLoading(true);
        const response = await agentManagementApis.createFarmer(
          params,
          payload
        );
        toast.success(response?.message);
        navigate(`/cooperative/cooperative-management`);
      } catch (error: any) {
        toast.error(error.response?.data?.message || "Unable to submit data:");
      } finally {
        setIsLoading(false);
      }
    } else {
      // Push to localStorage queue
      const existingQueue = JSON.parse(
        localStorage.getItem("offlineFarmerQueue") || "[]"
      );
      existingQueue.push(formData);
      localStorage.setItem("offlineFarmerQueue", JSON.stringify(existingQueue));
      toast.success(
        "No internet. Form saved and will be submitted when online."
      );
    }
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

    if (name === "nin" && value.length === NIN_LENGTH) {
      verifyNIN(value);
    }
  };

  const verifyNIN = async (nin: string) => {
    try {
      setIsLoading(true);
      const response = await API.get<ApiResponse<NINVerificationResponse>>(
        `api/lov/nin/${nin}`
      );
      const data = response.data.data;
      if (response.data.succeeded) {
        setFormData((prev) => ({
          ...prev,
          firstName: data.firstname || "",
          middleName: data.middlename || "",
          lastName: data.surname || "",
          gender:
            data.gender === "m" ? "Male" : data.gender === "f" ? "Female" : "",

          phoneNumber: data.telephoneno || "",
          dateOfBirth: data.birthdate ? parseDateToISO(data.birthdate) : "",
          photo: data.photo ? `data:image/jpeg;base64,${data.photo}` : "",
        }));
      } else {
        toast.error(response.data.message || "NIN verification failed");
      }
    } catch (error: any) {
      console.error("NIN verification error:", error);
      toast.error(
        error.response?.data?.message ||
          "Error verifying NIN. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };
  const formatInputDate = (date: string) => {
    if (!date) return "";
    const dateObj = new Date(date);
    return dateObj.toISOString().split("T")[0];
  };
  const handleAliasChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const alias = e.target.value;
    setSelectedAlias(alias);
    setFormData((prev) => ({
      ...prev,
      alias,
    }));
  };
  const parseDateToISO = (input: string) => {
    const [day, month, year] = input.split("-");
    if (!day || !month || !year) return "";
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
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
          <div className="flex flex-col gap-2">
            <label className="block font-semibold">Farmer Category</label>
            <select
              value={formData.farmerCategory}
              onChange={(e) => {
                const category = e.target.value;
                setFormData({
                  ...formData,
                  farmerCategory: category,
                  selectedTypes: [],
                  selectedItems: {},
                });
              }}
              className="border p-2 w-full mt-1"
            >
              <option value="">Select</option>
              {valueChainData.map((cat) => (
                <option key={cat.FarmerCategory} value={cat.FarmerCategory}>
                  {cat.FarmerCategory}
                </option>
              ))}
            </select>
          </div>
          {formData.farmerCategory && (
            <>
              <label className="block font-semibold mt-4">
                Select Value Chain Type(s)
              </label>
              {valueChainData
                .find((cat) => cat.FarmerCategory === formData.farmerCategory)
                ?.ValueChainType.map((type) => (
                  <div key={type.name} className="flex items-center gap-2 mt-1">
                    <input
                      type="checkbox"
                      value={type.name}
                      checked={formData.selectedTypes.includes(type.name)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const value = e.target.value;
                        setFormData((prev) => {
                          const updatedTypes = checked
                            ? [...prev.selectedTypes, value]
                            : prev.selectedTypes.filter((t) => t !== value);

                          const updatedItems = { ...prev.selectedItems };
                          if (!checked) delete updatedItems[value];

                          return {
                            ...prev,
                            selectedTypes: updatedTypes,
                            selectedItems: updatedItems,
                          };
                        });
                      }}
                    />
                    <label>{type.name}</label>
                  </div>
                ))}
            </>
          )}
          {formData.selectedTypes.map((type) => {
            const items =
              valueChainData
                .find((cat) => cat.FarmerCategory === formData.farmerCategory)
                ?.ValueChainType.find((t) => t.name === type)
                ?.FarmerValueChainItem || [];

            const selected = formData.selectedItems[type] || [];

            return (
              <div key={type} className="mt-4">
                <label className="font-semibold block mb-2">
                  Select {type} Items
                </label>

                {/* Render Checkboxes */}
                <div className="flex flex-col gap-2">
                  {items.map((item) => (
                    <label key={item.name} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        value={item.name}
                        checked={selected.includes(item.name)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          const value = e.target.value;
                          setFormData((prev) => {
                            const updatedItems = new Set(
                              prev.selectedItems[type] || []
                            );
                            if (checked) {
                              updatedItems.add(value);
                            } else {
                              updatedItems.delete(value);
                            }

                            return {
                              ...prev,
                              selectedItems: {
                                ...prev.selectedItems,
                                [type]: Array.from(updatedItems),
                              },
                            };
                          });
                        }}
                      />
                      {item.name}
                    </label>
                  ))}

                  {/* “Other” option input */}
                  <input
                    type="text"
                    placeholder="Other (specify)"
                    value={
                      selected.find((i) => !items.some((x) => x.name === i)) ||
                      ""
                    }
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData((prev) => {
                        const knownItems = items.map((x) => x.name);
                        const updated = (prev.selectedItems[type] || []).filter(
                          (i) => knownItems.includes(i)
                        );

                        if (value) updated.push(value);

                        return {
                          ...prev,
                          selectedItems: {
                            ...prev.selectedItems,
                            [type]: updated,
                          },
                        };
                      });
                    }}
                    className="border p-2 rounded w-full"
                  />
                </div>
              </div>
            );
          })}
 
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
          <div className="flex flex-col gap-2">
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
          )}
          {formData.photo ? (
            <img
              src={formData.photo}
              alt="NIN"
              className="w-32 h-32 object-cover rounded border"
            />
          ) : (
            <div className="w-32 h-32 flex items-center justify-center bg-gray-100 text-sm text-gray-500 rounded border">
              No image
            </div>
          )}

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
              value={formatInputDate(formData.dateOfBirth)}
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

          <div className="flex flex-col gap-2">
            <label htmlFor="pin" className="text-sm font-medium">
              Set Farmer Pin
            </label>
            <input
              type="text"
              id="pin"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Set pin for farmer to login"
              name="pin"
              value={formData.pin}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">
              Set default Password
            </label>
            <input
              type="text"
              id="password"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter default password for farmer to login"
              name="password"
              value={formData.password}
              onChange={handleChange}
            />
          </div>
          <div className="relative">
            <label
              htmlFor="bank"
              className="block text-sm font-medium text-primary50 mb-1"
            >
              Select bank
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <input
                type="text"
                id="bank"
                value={selectedBank ? selectedBank?.bankname : ""}
                className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                  searchTerm ? "text-gray-800" : "text-gray-500"
                }`}
                placeholder="Search or select bank"
                readOnly
              />
              <ChevronDown className="text-gray-400" />
            </div>
            {isDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                      placeholder="Search banks..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                {filteredBanks.map((bank: Bank) => (
                  <div
                    key={bank.id}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedBank(bank);
                      setFormData((prev) => ({
                        ...prev,
                        bankName: bank?.bankcode,
                      }));
                      setIsDropdownOpen(false);
                      setSearchTerm("");
                    }}
                  >
                    {bank.bankname}
                  </div>
                ))}
                {filteredBanks.length === 0 && (
                  <div className="px-4 py-2 text-gray-500">No banks found</div>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="bankAccount" className="text-sm font-medium">
              Bank Account
            </label>
            <input
              type="text"
              id="bankAccount"
              name="bankAccount"
              maxLength={10}
              className="w-full p-2 border border-gray-300 rounded-md"
              value={formData.bankAccount}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  bankAccount: e.target.value,
                }))
              }
            />
          </div>
          {/* Spinner or Account Name */}
          {isVerifying && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm text-gray-600">
                Verifying account...
              </span>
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
          )}

          {/* Show Account Name after verification */}
          {formData.accountName && !isVerifying && (
            <div className="flex flex-col gap-2 mt-2">
              <label htmlFor="accountName" className="text-sm font-medium">
                Account Name
              </label>
              <input
                type="text"
                id="accountName"
                className="w-full p-2 border border-gray-300 rounded-md bg-gray-100"
                value={formData.accountName}
                readOnly
              />
            </div>
          )}
          <button
            type="submit"
            className="bg-green-500 text-white p-2 rounded-md"
            disabled={isLoading}
          >
            {isLoading ? "Processing..." : "Add Farmer"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddFarmer;
