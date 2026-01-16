import { useEffect, useState } from "react";
import { useAppSelector } from "@/hooks";
import { selectOrganizations } from "@/states/slices/authReducer";
import {
  ArrowLeft,
  Sprout,
  Wallet,
  User,
  Warehouse,
  ShoppingBag,
} from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const Settings = () => {
  const navigate = useNavigate();
  const organizations = useAppSelector(selectOrganizations);
  const orgCode = organizations?.[0]?.organizationCode;
  const userId = useAppSelector((state) => state.auths.user?.id);

  const [referralType, setReferralType] = useState<"farmer" | "agent">(
    "farmer"
  );
  const [referralLink, setReferralLink] = useState("");

  // Generate referral link based on selected type
  useEffect(() => {
    if (!orgCode || !userId) {
      setReferralLink(
        "Referral link unavailable. Missing user or organization data."
      );
      return;
    }

    let link = "";
    if (referralType === "farmer") {
      link = `${window.location.origin}/signup?orgCode=${orgCode}&userId=${userId}`;
    } else if (referralType === "agent") {
      link = `${window.location.origin}/auth/agent?orgCode=${orgCode}&userId=${userId}`;
    }

    setReferralLink(link);
  }, [orgCode, userId, referralType]);

  const handleCopy = () => {
    if (!referralLink.includes("unavailable")) {
      navigator.clipboard.writeText(referralLink);
      toast.success("Referral link copied to clipboard!");
    } else {
      toast.error("Cannot copy referral link. Missing data.");
    }
  };

  const configurationOptions = [
    {
      title: "Wallet Configuration",
      description:
        "Set up wallet providers, transaction rules, and payout settings for your organization.",
      icon: <Wallet className="w-10 h-10 text-white" />,
      bg: "bg-gradient-to-br from-yellow-600 to-green-700",
      route: "/business/settings/wallet",
      style: "card-wallet",
    },
    {
      title: "Input Financing Configuration",
      description:
        "Define how farmers access inputs, repayment terms, and subscription options.",
      icon: <Sprout className="w-10 h-10 text-green-700" />,
      bg: "bg-gradient-to-br from-green-100 to-green-200",
      route: "/business/settings/input-config",
      style: "card-input",
    },
    {
      title: "Profile Settings",
      description:
        "Manage your organization’s profile, contact details, and administrative information.",
      icon: <User className="w-10 h-10 text-blue-700" />,
      bg: "bg-gradient-to-br from-blue-100 to-blue-200",
      route: "/business/settings/profile",
      style: "card-profile",
    },
    {
      title: "Trade on Agrovesto",
      description:
        "Configure your trading preferences, market visibility, and transaction automation rules.",
      icon: <ShoppingBag className="w-10 h-10 text-orange-700" />,
      bg: "bg-gradient-to-br from-orange-100 to-yellow-200",
      route: "/business/settings/trade",
      style: "card-trade",
    },
    {
      title: "Warehousing as a Service",
      description:
        "Set up warehouse storage, inventory visibility, and commodity pricing configurations.",
      icon: <Warehouse className="w-10 h-10 text-gray-700" />,
      bg: "bg-gradient-to-br from-gray-100 to-gray-300",
      route: "/business/warehouse-management",
      style: "card-warehouse",
    },
  ];

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="min-h-screen bg-gray-50 px-6 py-10">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-3xl font-semibold text-gray-800 mb-2">
            Organization Configuration
          </h1>
          <p className="text-gray-600 mb-10">
            Choose the configuration module you want to set up for your
            organization.
          </p>

          {/* Referral Link Generator */}
          <div className="bg-white shadow-md rounded-xl p-6 mb-10 border border-green-100">
            <h2 className="text-xl font-semibold text-green-800 mb-2">
              Referral Link
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Share this link to allow others to register under your
              organization.
            </p>

            {/* Referral Type Selector */}
            <div className="flex gap-3 mb-4">
              <button
                onClick={() => setReferralType("farmer")}
                className={`px-4 py-2 rounded-lg ${
                  referralType === "farmer"
                    ? "bg-green-600 text-white"
                    : "bg-gray-200 text-gray-800"
                }`}
              >
                Farmer
              </button>
              <button
                onClick={() => setReferralType("agent")}
                className={`px-4 py-2 rounded-lg ${
                  referralType === "agent"
                    ? "bg-green-600 text-white"
                    : "bg-gray-200 text-gray-800"
                }`}
              >
                Agent
              </button>
            </div>

            <div className="flex items-center gap-3 bg-gray-100 p-3 rounded-lg">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="flex-1 bg-transparent text-sm text-gray-700 outline-none"
              />
              <button
                onClick={handleCopy}
                className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Configuration Cards */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {configurationOptions.map((option, index) => (
              <div
                key={index}
                onClick={() => navigate(option.route)}
                className={`cursor-pointer rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden ${option.bg}`}
              >
                {option.style === "card-wallet" ? (
                  <div className="relative w-full h-56 p-6 text-white flex flex-col justify-between bg-opacity-90">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-lg">
                        Agrovesto Pay
                      </span>
                      {option.icon}
                    </div>
                    <div>
                      <p className="text-sm opacity-80 mb-2">
                        Wallet Configuration
                      </p>
                      <h2 className="text-2xl font-bold tracking-widest">
                        **** **** **** 1234
                      </h2>
                    </div>
                    <p className="text-xs opacity-70">{option.description}</p>
                  </div>
                ) : (
                  <div className="w-full h-56 p-6 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <div>
                        <h2 className="text-xl font-semibold text-green-900">
                          {option.title}
                        </h2>
                        <p className="text-sm text-green-800 mt-2">
                          {option.description}
                        </p>
                      </div>
                      {option.icon}
                    </div>
                    <div className="mt-4 flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-700 rounded-full animate-pulse"></div>
                      <span className="text-sm text-green-700 font-medium">
                        Active Module
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
