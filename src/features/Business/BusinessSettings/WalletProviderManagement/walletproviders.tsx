import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import settingsApis from "@/services/admin/settings/settingsApi";
import { WalletProviders } from "@/services/admin/settings/types";
import { ArrowLeft } from "lucide-react";

export default function WalletProvidersManagement() {
  const [providers, setProviders] = useState<WalletProviders[]>([]);
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] =
    useState<WalletProviders | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    const res = await settingsApis.getWalletProviders();
    setProviders(res.data);
  };
  const filteredProviders = providers.filter((p) => {
    if (statusFilter === "active") return p.status === 0;
    if (statusFilter === "inactive") return p.status === 1;
    return true;
  });

  const toggleStatus = async (provider: WalletProviders) => {
    console.log("deactivating", provider.status);
    await settingsApis.toggleWalletProviderStatus(
      provider.providerId,
      provider.status === 0 ? 1 : 0
    );

    setProviders((prev) =>
      prev.map((p) =>
        p.providerId === provider.providerId
          ? { ...p, status: provider.status === 1 ? 0 : 1 }
          : p
      )
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Wallet Providers</h1>

        <Button onClick={() => navigate("/business/wallet-providers/create")}>
          Add Provider
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={statusFilter === "all" ? "default" : "outline"}
            onClick={() => setStatusFilter("all")}
          >
            All
          </Button>

          <Button
            size="sm"
            variant={statusFilter === "active" ? "default" : "outline"}
            onClick={() => setStatusFilter("active")}
          >
            Active
          </Button>

          <Button
            size="sm"
            variant={statusFilter === "inactive" ? "default" : "outline"}
            onClick={() => setStatusFilter("inactive")}
          >
            Inactive
          </Button>
        </div>
        <table className="w-full border-collapse">
          <thead className="bg-muted hidden md:table-header-group">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">Name</th>
              <th className="px-4 py-3 text-left text-sm font-medium hidden md:table-cell">
                Code
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium">
                Status
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium">
                Total Parameters
              </th>
              <th className="px-4 py-3 text-right text-sm font-medium">
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredProviders.map((provider) => (
              <tr
                key={provider.providerId}
                className="border-t hover:bg-muted/40 block md:table-row"
              >
                {/* Name */}
                <td className="px-4 py-3 font-medium block md:table-cell">
                  {provider.name}
                </td>

                {/* Code (hidden on mobile) */}
                <td className="px-4 py-3 hidden md:table-cell">
                  {provider.code}
                </td>

                {/* Status */}
                <td className="px-4 py-3 block md:table-cell">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium
            ${
              provider.status === 0
                ? "bg-green-100 text-green-700"
                : "bg-gray-100 text-gray-600"
            }`}
                  >
                    {provider.status === 0 ? "Active" : "Disabled"}
                  </span>
                </td>

                {/* Total Parameters */}
                <td className="px-4 py-3 block md:table-cell">
                  {provider.walletProviderParameters?.length ?? 0}
                </td>

                {/* Actions */}
                <td className="px-4 py-3 block md:table-cell md:text-right space-y-2 md:space-y-0 md:space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full md:w-auto"
                    onClick={() =>
                      navigate(
                        `/business/wallet-providers/${provider.providerId}`
                      )
                    }
                  >
                    View
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    className={`w-full md:w-auto ${
                      provider.status === 1 ? "text-green-600" : "text-red-600"
                    }`}
                    onClick={() => {
                      setSelectedProvider(provider);
                      setConfirmOpen(true);
                    }}
                  >
                    {provider.status === 1 ? "Activate" : "Disable"}
                  </Button>
                </td>
              </tr>
            ))}

            {providers.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-muted-foreground"
                >
                  No wallet providers found
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {confirmOpen && selectedProvider && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-md rounded-xl bg-white p-6 space-y-4">
              <h2 className="text-lg font-semibold">
                {selectedProvider.status === 0
                  ? "Deactivate Provider"
                  : "Activate Provider"}
              </h2>

              <p className="text-sm text-muted-foreground">
                Are you sure you want to{" "}
                {selectedProvider.status === 0 ? "deactivate" : "activate"}{" "}
                <span className="font-medium">{selectedProvider.name}</span>?
              </p>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setConfirmOpen(false);
                    setSelectedProvider(null);
                  }}
                >
                  Cancel
                </Button>

                <Button
                  className={
                    selectedProvider.status === 0
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-green-600 hover:bg-green-700"
                  }
                  onClick={async () => {
                    await toggleStatus(selectedProvider);
                    setConfirmOpen(false);
                    setSelectedProvider(null);
                  }}
                >
                  Confirm
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
