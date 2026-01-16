/* eslint-disable react/react-in-jsx-scope */
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Camera,
  MapPin,
  ArrowLeft,
  Sprout,
  Wallet,
  User,
  Eye,
} from "lucide-react";
import toast from "react-hot-toast";
import settingsApis from "@/services/admin/settings/settingsApi";
import InputSubscriptionForm from "@/components/ui/inputSubscriptionForm";
import { InputFinancingConfig, Scheme } from "@/services/admin/settings/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import CooperativeFarmerProfileModal from "@/components/ui/CooperativeFarmerProfile";

const FarmerSettings = () => {
  const { farmerId } = useParams();
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [configurations, setConfigurations] = useState<InputFinancingConfig[]>([]);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [wallets, setWallet] = useState<any>([]);
const [viewModalOpen, setViewModalOpen] = useState(false);
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [schemeRes, configRes] = await Promise.all([
          settingsApis.getInputSchemes({ businessCode }),
          settingsApis.getOrgConfig(),
        ]);
        setSchemes(schemeRes.data);
        setConfigurations(configRes.data.inputFinancingConfig);
      } catch (err: any) {
        toast.error(err.response?.data?.message || "Failed to load settings");
      }
    };
    const fetchWalletData  = async () => {
      try {
        const [walletRes] = await Promise.all([
          settingsApis.retreieveUserWallet( { businessCode, userId: farmerId, env: import.meta.env.VITE_ENV },),
    
        ]);
        setWallet(walletRes.data);
      } catch (err: any) {
        toast.error(err.response?.data?.message || "Failed to load settings");
      }
    };
    fetchData();
    fetchWalletData();
  }, [businessCode]);

  const handleWalletSetup = async () => {
    try {
      setLoadingWallet(true);
      await settingsApis.createFarmerWallet(
        { businessCode, userId: farmerId, env: import.meta.env.VITE_ENV },
        null
      );
      toast.success("Wallet setup completed");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Unable to setup wallet");
    } finally {
      setLoadingWallet(false);
    }
  };

  const handleSubmit = async (payload: any) => {
    try {
      const params = { businessCode, userId: payload.farmerId };
      await settingsApis.logInputSubscription(params, payload);
      toast.success("Subscription logged successfully!");
      setSubscriptionModalOpen(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Unable to submit configuration");
    }
  };
const handleViewProfile = () => setViewModalOpen(true);
  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      {/* Header */}
      <div className="max-w-5xl mx-auto text-center mt-8">
        <h1 className="text-3xl font-semibold text-gray-800 mb-2">
          Farmer Settings
        </h1>
        <p className="text-gray-600 mb-10">
          Manage all configurations and activities related to this farmer.
        </p>

        {/* --- WALLET CARD --- */}
        <div className="max-w-md mx-auto mb-8">
          <div className="relative bg-gradient-to-r from-green-700 to-emerald-500 text-white rounded-2xl shadow-xl p-6 overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
            <div className="flex justify-between items-center mb-6">
              <span className="text-sm opacity-90">Wallet Balance</span>
              <Wallet className="w-6 h-6 opacity-80" />
            </div>
            <h2 className="text-3xl font-bold mb-2">₦ {wallets?.walletBalance}</h2>
            <div className="flex justify-between text-sm opacity-90">
              <span>{wallets?.accountName}</span>
              <span>Farmer ID: {farmerId}</span>
            </div>
            <button
              onClick={handleWalletSetup}
              disabled={loadingWallet}
              className="mt-6 w-full bg-white text-green-700 font-semibold py-2 rounded-lg hover:bg-gray-100 transition"
            >
              {loadingWallet ? "Setting up..." : "Setup Wallet"}
            </button>
          </div>
        </div>

        {/* --- INPUT SUBSCRIPTION CARD --- */}
        <div className="bg-white shadow-md rounded-xl p-6 mb-8 text-left">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Sprout className="w-6 h-6 text-green-700" />
              <h2 className="text-xl font-semibold text-gray-800">
                Input Subscription
              </h2>
            </div>
            <button
              onClick={() => setSubscriptionModalOpen(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
            >
              Subscribe
            </button>
          </div>
          <p className="text-gray-600">
            Subscribe this farmer to input packages and manage repayment terms.
          </p>
        </div>

        {/* --- PROFILE SECTION --- */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Profile Card */}
          <div
            onClick={() =>
              navigate(`/cooperative/settings/farmer-profile?farmer=${farmerId}`)
            }
            className="cursor-pointer bg-gradient-to-br from-purple-100 to-purple-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center gap-4">
              <User className="w-10 h-10 text-purple-700" />
              <div>
                <h3 className="font-semibold text-gray-800">Profile</h3>
                <p className="text-sm text-gray-700">
                  Edit or update farmer profile information and contact details.
                </p>
              </div>
            </div>
          </div>

          {/* Capture Farmer Image */}
          <div
            onClick={() =>
              navigate(`/cooperative/cooperative-management/capture-image/${farmerId}`)
            }
            className="cursor-pointer bg-gradient-to-br from-blue-100 to-blue-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center gap-4">
              <Camera className="w-10 h-10 text-blue-700" />
              <div>
                <h3 className="font-semibold text-gray-800">Capture Image</h3>
                <p className="text-sm text-gray-700">
                  Take or upload the farmer’s image for profile verification.
                </p>
              </div>
            </div>
          </div>

          {/* Capture Farm Coordinates */}
          <div
            onClick={() =>
              navigate(`/cooperative/cooperative-management/capture-coordinates/${farmerId}`)
            }
            className="cursor-pointer bg-gradient-to-br from-red-100 to-red-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center gap-4">
              <MapPin className="w-10 h-10 text-red-700" />
              <div>
                <h3 className="font-semibold text-gray-800">Capture Coordinates</h3>
                <p className="text-sm text-gray-700">
                  Record the GPS coordinates of the farmer’s farmland for mapping.
                </p>
              </div>
            </div>
          </div>

          {/* View Farmer Details */}
          <div
           onClick={handleViewProfile}
            className="cursor-pointer bg-gradient-to-br from-orange-100 to-yellow-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center gap-4">
              <Eye className="w-10 h-10 text-orange-700" />
              <div>
                <h3 className="font-semibold text-gray-800">View Details</h3>
                <p className="text-sm text-gray-700">
                  View farmer’s full record, activities, and performance.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
 <CooperativeFarmerProfileModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        farmerUserId={farmerId!}
      />

      {/* ✅ Input Subscription Modal */}
      <InputSubscriptionForm
        isSubscriptionFormOpen={subscriptionModalOpen}
        onClose={() => setSubscriptionModalOpen(false)}
        businessCode={businessCode}
        selectedFarmer={{ userId: farmerId!, name: "" }}
        schemes={schemes}
        configurations={configurations}
        onSubmit={handleSubmit}
        defaultSubscribedBy="agent"
      />
    </div>
  );
};

export default FarmerSettings;
