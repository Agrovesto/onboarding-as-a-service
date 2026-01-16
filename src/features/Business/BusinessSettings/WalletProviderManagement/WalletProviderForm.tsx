import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import settingsApis from "@/services/admin/settings/settingsApi";
import { ArrowLeft } from "lucide-react";

export default function WalletProviderForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    name: "",
    code: "",
    status: 0,
  });

  useEffect(() => {
    if (isEdit) loadProvider();
  }, []);

  const loadProvider = async () => {
    const res = await settingsApis.getWalletProviderById(Number(id));
    setForm({
      name: res.data.name,
      code: res.data.code,
      status: res.data.status,
    });
  };

  const submit = async () => {
    // if (isEdit) {
    //   await settingsApis.updateWalletProvider(Number(id), form);
    // } else {
    await settingsApis.createWalletProvider(form);
    // }
    navigate("/business/wallet-providers");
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
        {isEdit ? "Edit Provider" : "Create Provider"}
      </h1>

      <div className="space-y-4">
        <div>
          <label className="text-sm">Name</label>
          <input
            className="w-full border rounded px-3 py-2"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>

        <div>
          <label className="text-sm">Code</label>
          <input
            className="w-full border rounded px-3 py-2"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
          />
        </div>

        <div>
          <label className="text-sm">Status</label>
          <select
            className="w-full border rounded px-3 py-2"
            value={form.status}
            onChange={(e) =>
              setForm({ ...form, status: Number(e.target.value) })
            }
          >
            <option value={0}>Active</option>
            <option value={2}>Inactive</option>
          </select>
        </div>

        <Button onClick={submit}> Create</Button>
        {/* 
        <Button onClick={submit}>{isEdit ? "Update" : "Create"}</Button> */}
      </div>
    </div>
  );
}
