import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import settingsApis from "@/services/admin/settings/settingsApi";
import { ArrowLeft } from "lucide-react";

export default function WalletProviderParameters() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useState<any[]>([]);

  useEffect(() => {
    loadParams();
  }, []);

  const loadParams = async () => {
    const env = import.meta.env.VITE_ENV;
    const res = await settingsApis.getWalletProviderParameters(Number(id), env);
    setParams(res.data);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-4 md:px-0">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h1 className="text-2xl font-semibold">Provider Parameters</h1>

        <Button
          onClick={() =>
            navigate(`/business/wallet-providers/${id}/parameters/create`)
          }
        >
          Add Parameter
        </Button>
      </div>

      {/* ===== MOBILE VIEW (Cards) ===== */}
      <div className="space-y-4 md:hidden">
        {params.map((p) => (
          <div
            key={p.parameterId}
            className="border rounded-xl p-4 space-y-3 bg-white"
          >
            <div>
              <p className="text-xs text-gray-500">Key</p>
              <p className="font-medium">{p.key}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Value</p>
              <p className="break-all">{p.value}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Description</p>
              <p>{p.description || "-"}</p>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">
                {p.env === 0 ? "Dev" : "Prod"}
              </span>

              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  navigate(
                    `/business/wallet-providers/${id}/parameters/${p.parameterId}/edit`
                  )
                }
              >
                Edit
              </Button>
            </div>
          </div>
        ))}

        {params.length === 0 && (
          <p className="text-sm text-gray-500 text-center">
            No parameters found
          </p>
        )}
      </div>

      {/* ===== DESKTOP VIEW (Table) ===== */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border rounded-lg">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">Key</th>
              <th className="p-3 text-left">Value</th>
              <th className="p-3 text-left">Description</th>
              <th className="p-3 text-left">Env</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {params.map((p) => (
              <tr key={p.parameterId} className="border-t">
                <td className="p-3">{p.key}</td>
                <td className="p-3 break-all">{p.value}</td>
                <td className="p-3">{p.description}</td>
                <td className="p-3">{p.env === 0 ? "Dev" : "Live"}</td>
                <td className="p-3 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate(
                        `/business/wallet-providers/${id}/parameters/${p.parameterId}/edit`
                      )
                    }
                  >
                    Edit
                  </Button>
                </td>
              </tr>
            ))}

            {params.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="p-6 text-center text-sm text-gray-500"
                >
                  No parameters found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
