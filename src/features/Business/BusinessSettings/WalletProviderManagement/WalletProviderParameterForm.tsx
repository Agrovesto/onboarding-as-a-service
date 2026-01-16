import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import settingsApis from "@/services/admin/settings/settingsApi";
import { ArrowLeft } from "lucide-react";

export default function WalletProviderParameterForm() {
  const { id, paramId } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(paramId);

  console.log("paramId:", paramId, "isEdit:", isEdit, "id:", id);
  const [form, setForm] = useState({
    key: "",
    value: "",
    description: "",
    env: 0,
  });

  useEffect(() => {
    if (isEdit) loadParam();
  }, []);

  const loadParam = async () => {
    const res = await settingsApis.getWalletProviderParameterById(
      Number(paramId)
    );
    setForm(res.data);
  };

  const submit = async () => {
    if (isEdit) {
      await settingsApis.EditWalletParameterValue(
        //Number(id),
        Number(paramId),
        form
      );
    } else {
      await settingsApis.createWalletProviderParameter(form);
    }

    navigate(`/business/wallet-providers/${id}/parameters`);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <h1 className="text-2xl font-semibold">
        {isEdit ? "Edit Parameter" : "Create Parameter"}
      </h1>

      <div className="space-y-4">
        <input
          placeholder="Key"
          className="w-full border px-3 py-2"
          value={form.key}
          onChange={(e) => setForm({ ...form, key: e.target.value })}
        />

        <input
          placeholder="Value"
          className="w-full border px-3 py-2"
          value={form.value}
          onChange={(e) => setForm({ ...form, value: e.target.value })}
        />

        <input
          placeholder="Description"
          className="w-full border px-3 py-2"
          value={form.description}
          onChange={(e) =>
            setForm({
              ...form,
              description: e.target.value,
            })
          }
        />

        <select
          className="w-full border px-3 py-2"
          value={form.env}
          onChange={(e) => setForm({ ...form, env: Number(e.target.value) })}
        >
          <option value="Demo">Dev</option>
          <option value="Live">Live</option>
        </select>

        <Button onClick={submit}>{isEdit ? "Update" : "Create"}</Button>
      </div>
    </div>
  );
}
