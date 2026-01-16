import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import settingsApis from "@/services/admin/settings/settingsApi";
import { WalletProviders } from "@/services/admin/settings/types";
import { ArrowLeft } from "lucide-react";

export default function WalletProviderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState<WalletProviders | null>(null);

  useEffect(() => {
    loadProvider();
  }, []);

  const loadProvider = async () => {
    const res = await settingsApis.getWalletProviderById(Number(id));
    setProvider(res.data);
  };

  if (!provider) return <p>Loading...</p>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold">Provider Details</h1>

        <div className="space-x-2">
          {/* <Button
            variant="outline"
            onClick={() =>
              navigate(`/business/wallet-providers/${provider.providerId}/edit`)
            }
          >
            Edit
          </Button> */}

          <Button
            onClick={() =>
              navigate(
                `/business/wallet-providers/${provider.providerId}/parameters`
              )
            }
          >
            View Parameters
          </Button>
        </div>
      </div>

      <div className="border rounded-xl p-6 space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">Name</p>
          <p className="font-medium">{provider.name}</p>
        </div>

        <div>
          <p className="text-sm text-muted-foreground">Code</p>
          <p className="font-medium">{provider.code}</p>
        </div>

        <div>
          <p className="text-sm text-muted-foreground">Status</p>
          <p className="font-medium">
            {provider.status === 0 ? "Active" : "Inactive"}
          </p>
        </div>
      </div>
    </div>
  );
}
