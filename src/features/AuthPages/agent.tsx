/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Search,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  setBusinessCode,
  setBusinessLogo,
  setBusinessName,
  setBusinessWebsite,
  setSignage,
} from "@/states/slices/businessReducer";
import { useAppDispatch } from "@/hooks";
import { sharedApis } from "@/services/shared";
import { Auth_Image } from "@/assets/images";
import authApis from "@/services/auth/authApis";
import { UserModel } from "@/services/shared/type";
import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
  WardResponse,
  Wards,
} from "@/services/admin/agents/types";

const Agent = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const bsCd = searchParams.get("bsCd") || import.meta.env.VITE_BSCD;
  const signage = searchParams.get("signage") || import.meta.env.VITE_SIGNAGE;

  dispatch(setBusinessCode(bsCd));
  dispatch(setSignage(signage));

  const [businessData, setBusinessData] = useState<any>(null);
  const [step, setStep] = useState(1);
  const [selectedTab, setSelectedTab] = useState("email");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);

  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);

  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);

  const [wards, setWards] = useState<Wards[]>([]);

  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();
  const [selectedWard, setSelectedWard] = useState<Wards>();

  const [stateSearchTerm, setStateSearchTerm] = useState("");
  const [wardSearchTerm, setWardSearchTerm] = useState("");

  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
  const userId = searchParams.get("pre");
  const orgCode = searchParams.get("orgCode");
  const [formData, setFormData] = useState<UserModel>({
    phoneNumber: "",
    dateOfBirth: "",
    isActive: true,
    shouldVerifyNin: false,
    pin: "",
    password: "",
    userType: "Agent",
    yearsInAgric: 0,
    valueChainDto: [{ valueChainType: "", items: [""] }],
  });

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

  // Load business details
  const getBusinessCode = useCallback(async () => {
    if (!bsCd || !signage) return;
    try {
      const response = await authApis.loadBusiness({
        businessCode: bsCd,
        signage,
      });
      setBusinessData(response);
      const data = response?.data;
      dispatch(setBusinessName(data?.businessName));
      dispatch(setBusinessCode(data?.businessCode));
      dispatch(setBusinessLogo(data?.businessLogo));
      dispatch(setBusinessWebsite(data?.website));
    } catch {
      toast.error("Failed to fetch business data");
    }
  }, [bsCd, signage]);

  useEffect(() => {
    getBusinessCode();
  }, [getBusinessCode]);

  // ---------- Value chain logic ----------
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const PinInput = ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (val: string) => void;
  }) => {
    const digits = value.split("").concat(Array(4 - value.length).fill(""));

    const handleChange = (index: number, val: string) => {
      if (!/^\d?$/.test(val)) return;
      const newValue = [...digits];
      newValue[index] = val;
      onChange(newValue.join("").slice(0, 4));
    };
    return (
      <div className="flex gap-2 justify-center">
        {digits.map((digit, i) => (
          <input
            key={i}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            maxLength={1}
            inputMode="numeric"
            className="w-12 h-12 border border-green-400 rounded-lg text-center text-lg focus:ring-2 focus:ring-green-500 outline-none"
          />
        ))}
      </div>
    );
  };
  //const passwordMatch = formData.password === formData.confirmPassword;

  // ---------- Submit ----------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      selectedTab === "email" &&
      formData.password !== formData.confirmPassword
    ) {
      toast.error("Passwords do not match");
      return;
    }

    if (selectedTab === "phone" && formData.pin) {
      if (formData.pin.length < 4) {
        toast.error("PIN must be 4 digits");
        return;
      }
      if (formData.pin !== formData.confirmPin) {
        toast.error("PINs do not match");
        return;
      }
    }

    try {
      setIsLoading(true);
      const params: any = {
        businessCode: bsCd,
        env: import.meta.env.VITE_ENV,
        roleName: "Agent",
      };
      if (userId) params.userId = userId;
      if (orgCode) params.orgCode = orgCode;

      const fullName = [
        formData.firstName,
        formData.middleName,
        formData.lastName,
      ]
        .filter(Boolean) // removes empty names
        .join(" ");
      const payload = {
        ...formData,
        name: fullName.trim(),
      };

      const response = await sharedApis.signUp(params, payload);
      toast.success(response?.message);
      navigate(`/login`);

      //setIsOtp(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => setStep((prev) => Math.min(prev + 1, 3));
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1));

  // if (isOtp) return <Otp email={formData.email} />;

  const handleSignupSelect = (type: string) => {
    setShowSignupModal(false);

    if (type === "farmer") navigate("/signup");

    if (type === "cooperative") navigate("/auth/cooperative");
    if (type === "organization") navigate("/organization");
  };
  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Left image */}
      <div className="hidden md:flex w-1/2">
        <img
          src={Auth_Image}
          alt="signup"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Right form */}
      <div className="w-full md:w-1/2 flex flex-col justify-center px-8 lg:px-16">
        <div className="max-w-md mx-auto bg-white p-8 rounded-2xl shadow-lg space-y-6">
          <div className="text-center">
            {businessData?.data?.businessLogo && (
              <img
                src={businessData.data.businessLogo}
                alt="logo"
                className="mx-auto w-20 mb-2 rounded-full"
              />
            )}
            <h1 className="text-2xl font-semibold text-gray-800">
              Create Your Agent Account
            </h1>
            <p className="text-gray-500 text-sm">
              Step {step} of 3 – Join Agrovesto and start earning smarter.
            </p>
          </div>

          {/* Progress indicator */}
          <div className="flex justify-between items-center mb-4">
            {[1, 2, 3].map((num) => (
              <div key={num} className="flex items-center w-full">
                <div
                  className={`w-8 h-8 flex items-center justify-center rounded-full border-2 ${
                    num <= step
                      ? "bg-green-600 border-green-600 text-white"
                      : "border-gray-300 text-gray-400"
                  }`}
                >
                  {num < step ? <CheckCircle2 size={18} /> : num}
                </div>
                {num < 4 && (
                  <div
                    className={`flex-1 h-1 ${
                      num < step ? "bg-green-600" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* FORM STEPS */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {step === 1 && (
              <>
                <div className="flex bg-gray-100 rounded-lg overflow-hidden">
                  {["email", "phone"].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setSelectedTab(tab)}
                      className={`flex-1 py-2 font-medium transition ${
                        selectedTab === tab
                          ? "bg-green-600 text-white"
                          : "text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {tab === "email" ? "Email" : "Phone"}
                    </button>
                  ))}
                </div>

                {selectedTab === "email" ? (
                  <>
                    <InputField
                      label="Email Address"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                    <PasswordField
                      label="Password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      show={showPassword}
                      toggle={() => setShowPassword(!showPassword)}
                    />
                    <PasswordField
                      label="Confirm Password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      show={showConfirmPassword}
                      toggle={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                    />
                  </>
                ) : (
                  <>
                    <InputField
                      label="Phone Number"
                      name="phoneNumber"
                      type="tel"
                      placeholder="080xxxxxxxx"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      required
                    />

                    <label className="text-sm font-medium text-gray-700 mt-2">
                      PIN
                    </label>
                    <PinInput
                      value={formData.pin || ""}
                      onChange={(val) => setFormData({ ...formData, pin: val })}
                    />

                    <label className="text-sm font-medium text-gray-700 mt-2">
                      Confirm PIN
                    </label>
                    <PinInput
                      value={formData.confirmPin || ""}
                      onChange={(val) =>
                        setFormData({ ...formData, confirmPin: val })
                      }
                    />
                  </>
                )}

                <button
                  type="button"
                  onClick={nextStep}
                  className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700"
                >
                  Continue
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(userId || orgCode) && (
                    <InputField
                      label="Organization Code"
                      name="organizationCode"
                      value={orgCode || ""}
                      readOnly
                      disabled
                    />
                  )}

                  <SelectField
                    label="Alias"
                    name="alias"
                    options={["Mr", "Mrs", "Miss"]}
                    onChange={handleChange}
                  />
                  <InputField
                    label="First Name"
                    name="firstName"
                    onChange={handleChange}
                  />
                  <InputField
                    label="Middle Name"
                    name="middleName"
                    onChange={handleChange}
                  />
                  <InputField
                    label="Last Name"
                    name="lastName"
                    onChange={handleChange}
                  />
                  <InputField
                    label="Phone Number"
                    name="phoneNumber"
                    type="tel"
                    placeholder="080xxxxxxxx"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    required
                  />

                  <SelectField
                    label="Gender"
                    name="gender"
                    options={["Male", "Female"]}
                    onChange={handleChange}
                  />
                  <InputField
                    label="Date of Birth"
                    name="dateOfBirth"
                    type="date"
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
                      value={selectedState?.state ? selectedState?.state : ""}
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
                            setFormData((prev) => ({
                              ...prev,
                              state: st.state,
                            }));
                            setIsStateDropdownOpen(false);
                            setStateSearchTerm("");
                          }}
                        >
                          {st.state}
                        </div>
                      ))}
                      {filteredStates.length === 0 && (
                        <div className="px-4 py-2 text-gray-500">
                          No state found
                        </div>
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
                            setFormData((prev) => ({
                              ...prev,
                              city: lga.name,
                            }));
                            setIsLgaDropdownOpen(false);
                            setLgaSearchTerm("");
                          }}
                        >
                          {lga.name}
                        </div>
                      ))}
                      {filteredLgas.length === 0 && (
                        <div className="px-4 py-2 text-gray-500">
                          No lga found
                        </div>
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
                        <div className="px-4 py-2 text-gray-500">
                          No ward found
                        </div>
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

                <div className="flex justify-between">
                  <button
                    onClick={prevStep}
                    type="button"
                    className="text-gray-600"
                  >
                    Back
                  </button>
                  <button
                    onClick={nextStep}
                    type="button"
                    className="bg-green-600 text-white px-4 py-2 rounded-lg"
                  >
                    Next
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h3 className="font-semibold text-lg text-gray-700">
                  Review Your Details
                </h3>
                <p className="text-gray-500 text-sm mb-3">
                  Please confirm your details before submitting.
                </p>

                <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-700 space-y-1">
                  <p>
                    <b>Email:</b> {formData.email || "NA"}
                  </p>
                  <p>
                    <b>Phone:</b> {formData.phoneNumber || "NA"}
                  </p>
                  <p>
                    <b>Full Name:</b>{" "}
                    {`${formData.firstName || ""} ${
                      formData.middleName || ""
                    } ${formData.lastName || ""}`}
                  </p>

                  <p>
                    <b>DOB:</b> {formData.dateOfBirth || "NA"}
                  </p>
                </div>

                <div className="flex justify-between mt-4">
                  <button
                    onClick={prevStep}
                    type="button"
                    className="text-gray-600"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700"
                  >
                    {isLoading ? (
                      <Loader2 className="animate-spin mx-auto" />
                    ) : (
                      "Submit"
                    )}
                  </button>
                </div>
              </>
            )}
          </form>

          <p className="text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link to="/login" className="text-green-600 font-medium">
              Log in
            </Link>
          </p>
          <p>
            Not an agent?{" "}
            <button
              onClick={() => setShowSignupModal(true)}
              className="text-green-500 underline"
            >
              Sign up
            </button>
          </p>
        </div>
      </div>
      {/* SIGNUP MODAL */}
      {showSignupModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white w-80 p-6 rounded-xl shadow-lg">
            <h2 className="text-lg font-semibold mb-4 text-center">
              Select Signup Type
            </h2>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => handleSignupSelect("farmer")}
                className="w-full p-3 bg-green-600 text-white rounded-lg"
              >
                Sign up as Farmer
              </button>
              <button
                onClick={() => handleSignupSelect("cooperative")}
                className="w-full p-3 bg-red-600 text-white rounded-lg"
              >
                Sign up as Cooperative
              </button>
              <button
                onClick={() => handleSignupSelect("organization")}
                className="w-full p-3 bg-orange-600 text-white rounded-lg"
              >
                Sign up as an Organization
              </button>
            </div>
            <button
              onClick={() => setShowSignupModal(false)}
              className="mt-4 w-full text-center text-gray-500 hover:text-gray-700 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Reusable fields
const InputField = ({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-medium text-gray-700">{label}</label>
    <input
      {...props}
      className="border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-green-500 outline-none"
    />
  </div>
);

const SelectField = ({
  label,
  options,
  ...props
}: {
  label: string;
  options: string[];
} & React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-medium text-gray-700">{label}</label>
    <select
      {...props}
      className="border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-green-500 outline-none"
    >
      <option value="">Select</option>
      {options.map((opt) => (
        <option key={opt}>{opt}</option>
      ))}
    </select>
  </div>
);

const PasswordField = ({
  label,
  show,
  toggle,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  show: boolean;
  toggle: () => void;
}) => (
  <div className="flex flex-col gap-1 relative">
    <label className="text-sm font-medium text-gray-700">{label}</label>
    <input
      {...props}
      type={show ? "text" : "password"}
      className="border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-green-500 outline-none pr-10"
    />
    <button
      type="button"
      onClick={toggle}
      className="absolute right-3 top-8 text-gray-500"
    >
      {show ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  </div>
);

// const Otp = ({ email }: { email: string | undefined }) => {
//   const [otp, setOtp] = useState(["", "", "", ""]);
//   const [loading, setLoading] = useState(false);
//   const handleChange = (i: number, v: string) => {
//     if (!/^\d?$/.test(v)) return;
//     const newOtp = [...otp];
//     newOtp[i] = v;
//     setOtp(newOtp);
//   };
//   const handleSubmit = (e: React.FormEvent) => {
//     e.preventDefault();
//     setLoading(true);
//     setTimeout(() => {
//       toast.success("OTP verified!");
//       setLoading(false);
//     }, 1000);
//   };
//   return (
//     <div className="flex flex-col items-center justify-center min-h-screen px-4">
//       <div className="max-w-sm w-full text-center space-y-6">
//         <h2 className="text-xl font-semibold text-green-700">
//           Verify Your Email
//         </h2>
//         <p className="text-gray-500">
//           Enter the 4-digit code sent to <b>{email}</b>
//         </p>
//         <form onSubmit={handleSubmit} className="space-y-6">
//           <div className="flex justify-center gap-3">
//             {otp.map((val, i) => (
//               <input
//                 key={i}
//                 value={val}
//                 onChange={(e) => handleChange(i, e.target.value)}
//                 maxLength={1}
//                 inputMode="numeric"
//                 className="w-12 h-12 border border-green-400 rounded-lg text-center text-lg focus:ring-2 focus:ring-green-500 outline-none"
//               />
//             ))}
//           </div>
//           <button
//             disabled={otp.includes("") || loading}
//             type="submit"
//             className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
//           >
//             {loading ? <Loader2 className="animate-spin mx-auto" /> : "Verify"}
//           </button>
//         </form>
//       </div>
//     </div>
//   );
// };

export default Agent;
