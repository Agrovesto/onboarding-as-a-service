import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import settingsApis from "@/services/admin/settings/settingsApi";
import {
  OrganizationConfig,
  WalletProvider,
} from "@/services/admin/settings/types";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { sharedApis } from "@/services/shared";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";

const walletProvidersOptions = [
  { name: "FCMB Wallet", defaultWalletProvider: "FCMB" },
  { name: "Sterling Wallet", defaultWalletProvider: "CafeOne" },
];

const Wallet = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [orgConfig, setOrgConfig] = useState<OrganizationConfig | null>(null);
  const [activeWalletDetails, setActiveWalletDetails] = useState<any | null>(
    null
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProvider, setNewProvider] = useState<WalletProvider>({
    defaultWalletProvider: "",
    currency: "",
    isDefault: false,
  });
  const [loading, setLoading] = useState(false);

  // Fetch org config on mount
  useEffect(() => {
    fetchOrgConfig();
  }, []);

  const fetchOrgConfig = async () => {
    try {
      const { data } = await settingsApis.getOrgConfig();
      setOrgConfig(data);

      // Fetch details of the active wallet provider
      const defaultWallet = data.walletProviderConfiguration.find(
        (p) => p.isDefault
      );
      if (defaultWallet) getUserWallet(defaultWallet.defaultWalletProvider);
    } catch (error) {
      console.error("Error fetching configuration:", error);
    }
  };
  const getUserWallet = async (providerCode: string) => {
    try {
      const params = {
        env: import.meta.env.VITE_ENV,
        userId: "",
        businessCode: businessCode,
        providerCode: providerCode,
      };
      const response = await sharedApis.getUserWallet(params);
      setActiveWalletDetails(response.data.data);
    } catch (error) {
      console.error("Error fetching account details:", error);
    }
  };
  useEffect(() => {
    getUserWallet(null as any);
  }, []);

  const handleAddProvider = async () => {
    if (!newProvider.defaultWalletProvider || !newProvider.currency) return;

    const payload = {
      walletProviderConfiguration: [
        {
          defaultWalletProvider: newProvider.defaultWalletProvider,
          currency: newProvider.currency,
          isDefault: newProvider.isDefault,
        },
      ],
      inputFinancingConfig: [],
    };

    try {
      setLoading(true);
      await settingsApis.submitOrgConfig(payload);
      toast.success("Wallet configuration saved!");
      setShowAddModal(false);
      setNewProvider({
        defaultWalletProvider: "",
        currency: "",
        isDefault: false,
      });
      fetchOrgConfig();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Unable to submit data");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDefault = async (provider: WalletProvider) => {
    if (!orgConfig) return;

    const updatedProviders = orgConfig.walletProviderConfiguration.map((p) => ({
      ...p,
      isDefault: p.defaultWalletProvider === provider.defaultWalletProvider,
    }));

    try {
      setLoading(true);
      await settingsApis.submitOrgConfig({
        walletProviderConfiguration: updatedProviders,
        inputFinancingConfig: [],
      });
      toast.success("Default wallet updated successfully!");
      await fetchOrgConfig();

      // Fetch details of the new active wallet
      const newActive = updatedProviders.find((p) => p.isDefault);
      if (newActive) {
        console.log("details");
      } //fetchWalletDetails(newActive.defaultWalletProvider);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Unable to update default wallet"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md min-h-screen">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200 mb-6"
      >
        <ArrowLeft size={18} /> Back
      </button>

      <h1 className="text-3xl font-semibold text-gray-800 mb-6">
        Wallet Configuration
      </h1>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {orgConfig?.walletProviderConfiguration?.map((provider, idx) => (
          <Card
            key={idx}
            className={`border rounded-2xl p-4 transition ${
              provider.isDefault
                ? "border-green-500 shadow-sm"
                : "border-gray-300"
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-lg font-semibold">
                {provider.defaultWalletProvider}
              </h2>
              <Switch
                checked={provider.isDefault}
                onCheckedChange={() => handleToggleDefault(provider)}
                disabled={loading}
              />
            </div>
            <p className="text-gray-600 mt-1">Currency: {provider.currency}</p>
            {provider.isDefault && activeWalletDetails && (
              <div className="mt-2 text-green-700 font-medium">
                <p>Balance: {activeWalletDetails.balance}</p>
                <p>Account Number: {activeWalletDetails.accountNumber}</p>
              </div>
            )}
          </Card>
        ))}
      </div>

      <Button onClick={() => setShowAddModal(true)}>Add Wallet Provider</Button>

      {/* Add Wallet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Add Wallet Provider</h3>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Wallet Provider</label>
                <select
                  value={newProvider.defaultWalletProvider}
                  onChange={(e) =>
                    setNewProvider({
                      ...newProvider,
                      defaultWalletProvider: e.target.value,
                    })
                  }
                  className="mt-1 w-full border rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">-- Select Provider --</option>
                  {walletProvidersOptions.map((p) => (
                    <option
                      key={p.defaultWalletProvider}
                      value={p.defaultWalletProvider}
                    >
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Currency</label>
                <select
                  value={newProvider.currency}
                  onChange={(e) =>
                    setNewProvider({ ...newProvider, currency: e.target.value })
                  }
                  className="mt-1 w-full border rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">-- Select Currency --</option>
                  <option value="NGN">Nigerian Naira (₦)</option>
                  <option value="USD">US Dollar ($)</option>
                  <option value="GHS">Ghanaian Cedi (₵)</option>
                  <option value="KES">Kenyan Shilling (KSh)</option>
                </select>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <Switch
                  checked={newProvider.isDefault}
                  onCheckedChange={(checked) =>
                    setNewProvider({ ...newProvider, isDefault: checked })
                  }
                />
                <label className="text-sm text-gray-700">
                  Set as Default Wallet
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button variant="outline" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddProvider}
                disabled={
                  !newProvider.defaultWalletProvider ||
                  !newProvider.currency ||
                  loading
                }
              >
                {loading ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Wallet;
