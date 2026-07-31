/* eslint-disable @typescript-eslint/no-explicit-any */
import { Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { Auth_Image } from "@/assets/images";
import { useAppDispatch } from "@/hooks";
import authApis from "@/services/auth/authApis";
import { sharedApis } from "@/services/shared";
import { UserModel, education, valueChainData } from "@/services/shared/type";
import {
  setBusinessCode,
  setBusinessLogo,
  setBusinessName,
  setBusinessWebsite,
  setSignage,
} from "@/states/slices/businessReducer";

const Cooperative = () => {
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
  //const [isOtp, setIsOtp] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedValueChains, setSelectedValueChains] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<Record<string, string[]>>(
    {}
  );
  const [customItems, setCustomItems] = useState<Record<string, string>>({});
  const userId = searchParams.get("pre");
  const orgCode = searchParams.get("orgCode");

  const [formData, setFormData] = useState<UserModel>({
    phoneNumber: "",
    dateOfBirth: "",
    farmerCategory: "",
    isActive: true,
    yearsInAgric: 0,
    shouldVerifyNin: false,
    pin: "",
    password: "",
    userType: "Cooperative",
    name: "",
    valueChainDto: [{ valueChainType: "", items: [""] }],
  });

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

  const handleValueChainToggle = (type: string) => {
    setSelectedValueChains((prev) =>
      prev.includes(type) ? prev.filter((v) => v !== type) : [...prev, type]
    );
  };

  const handleItemToggle = (type: string, item: string) => {
    setSelectedItems((prev) => {
      const items = prev[type] || [];
      return {
        ...prev,
        [type]: items.includes(item)
          ? items.filter((i) => i !== item)
          : [...items, item],
      };
    });
  };

  const handleCustomItemChange = (type: string, value: string) =>
    setCustomItems((prev) => ({ ...prev, [type]: value }));

  const handleAddCustomItem = (type: string) => {
    const customItem = customItems[type]?.trim();
    if (!customItem) return;
    setSelectedItems((prev) => ({
      ...prev,
      [type]: [...(prev[type] || []), customItem],
    }));
    setCustomItems((prev) => ({ ...prev, [type]: "" }));
  };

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
        roleName: "Cooperative",
      };
      if (userId) params.userId = userId;
      if (orgCode) params.orgCode = orgCode;

      const response = await sharedApis.signUp(params, formData);
      toast.success(response?.message);
      navigate(`/login`);

      //setIsOtp(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Signup failed");
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => setStep((prev) => Math.min(prev + 1, 4));
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1));

  const handleSignupSelect = (type: string) => {
    setShowSignupModal(false);

    if (type === "farmer") navigate("/signup");
    if (type === "agent") navigate("/auth/agent");

    if (type === "organization") navigate("/organization");
  };
  // if (isOtp) return <Otp email={formData.email} />;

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
              Register as a Cooperative
            </h1>
            <p className="text-gray-500 text-sm">
              Step {step} of 4 – Join Agrovesto and start smarter managing your
              farmer cooperative.
            </p>
          </div>

          {/* Progress indicator */}
          <div className="flex justify-between items-center mb-4">
            {[1, 2, 3, 4].map((num) => (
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

                  <div>
                    <label className="text-sm font-medium">
                      Cooperative Name
                    </label>
                    <input
                      name="name"
                      value={formData.name || ""}
                      onChange={handleChange}
                      placeholder="e.g. Sunshine Coop"
                      className="w-full p-2 border rounded mt-1"
                    />
                  </div>
                  <SelectField
                    label="Alias"
                    name="alias"
                    options={["Mr", "Mrs", "Miss"]}
                    onChange={handleChange}
                  />
                  <InputField
                    label="Representative First Name"
                    name="firstName"
                    onChange={handleChange}
                  />
                  <InputField
                    label="Representative Middle Name"
                    name="middleName"
                    onChange={handleChange}
                  />
                  <InputField
                    label="Representative Last Name"
                    name="lastName"
                    onChange={handleChange}
                  />
                  <InputField
                    label="Representative Phone Number"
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
                <SelectField
                  label="Farmer Category"
                  name="farmerCategory"
                  options={valueChainData.map((cat) => cat.FarmerCategory)}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedValueChains([]);
                    setSelectedItems({});
                  }}
                />

                {selectedCategory && (
                  <div>
                    {currentCategory?.ValueChainType?.map((vc) => (
                      <div key={vc.name} className="border p-3 rounded-lg mb-3">
                        <label className="flex items-center gap-2 font-medium">
                          <input
                            type="checkbox"
                            checked={selectedValueChains.includes(vc.name)}
                            onChange={() => handleValueChainToggle(vc.name)}
                          />
                          {vc.name}
                        </label>

                        {selectedValueChains.includes(vc.name) && (
                          <div className="ml-5 mt-2 space-y-2">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                              {vc.FarmerValueChainItem.map((item) => (
                                <label
                                  key={item.name}
                                  className="flex items-center gap-2"
                                >
                                  <input
                                    type="checkbox"
                                    checked={
                                      selectedItems[vc.name]?.includes(
                                        item.name
                                      ) || false
                                    }
                                    onChange={() =>
                                      handleItemToggle(vc.name, item.name)
                                    }
                                  />
                                  {item.name}
                                </label>
                              ))}
                            </div>

                            <div className="flex gap-2 mt-2">
                              <input
                                type="text"
                                placeholder="Add others..."
                                value={customItems[vc.name] || ""}
                                onChange={(e) =>
                                  handleCustomItemChange(
                                    vc.name,
                                    e.target.value
                                  )
                                }
                                className="border p-2 flex-1 rounded-md"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddCustomItem(vc.name)}
                                className="bg-green-600 text-white px-3 rounded"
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

                <SelectField
                  label="Highest Level of Education"
                  name="highestLevelOfEducation"
                  options={education.map((e) => e.Level)}
                  onChange={handleChange}
                />
                <InputField
                  label="Years in Agribusiness"
                  name="yearsInAgric"
                  type="number"
                  onChange={handleChange}
                />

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

            {step === 4 && (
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
                  <p>
                    <b>Farming Years:</b> {formData.yearsInAgric || "NA"}
                  </p>
                  <p>
                    <b>Farmer Category:</b> {formData.farmerCategory}
                  </p>
                  <p>
                    <b>Value Chains:</b>
                  </p>
                  <ul className="list-disc list-inside">
                    {formData.valueChainDto?.map((vc) => (
                      <li key={vc.valueChainType}>
                        <b>{vc.valueChainType}:</b> {vc.items.join(", ")}
                      </li>
                    ))}
                  </ul>
                  <p>
                    <b>Education:</b> {formData.highestLevelOfEducation}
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
            Not a farmer?{" "}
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
                Sign up as a Farmer
              </button>

              <button
                onClick={() => handleSignupSelect("agent")}
                className="w-full p-3 bg-blue-600 text-white rounded-lg"
              >
                Sign up as Agent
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

export default Cooperative;
