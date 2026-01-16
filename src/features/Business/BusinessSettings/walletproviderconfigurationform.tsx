import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { Input, Label } from "@headlessui/react";

export default function CreateWalletProviderForm() {
  const [provider, setProvider] = useState({
    code: "",
    name: "",
    status: 1,
  });

  const [parameters, setParameters] = useState([
    { key: "", value: "", description: "", env: 0 },
  ]);

  const addParameter = () => {
    setParameters([
      ...parameters,
      { key: "", value: "", description: "", env: 0 },
    ]);
  };

  const removeParameter = (index: number) => {
    setParameters(parameters.filter((_, i) => i !== index));
  };

  const updateParameter = (
    index: number,
    field: string,
    value: string | number
  ) => {
    const updated = [...parameters];
    // @ts-ignore
    updated[index][field] = value;
    setParameters(updated);
  };

  const submit = async () => {
    const payload = {
      providerId: 0,
      code: provider.code,
      name: provider.name,
      status: provider.status,
      walletProviderParameters: parameters.map((p) => ({
        parameterId: 0,
        key: p.key,
        value: p.value,
        description: p.description,
        providerId: 0,
        env: p.env,
      })),
    };

    console.log("Submitting payload", payload);

    // await fetch('/api/wallet-providers', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(payload)
    // })
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold">Create Wallet Provider</h1>

      <Card className="rounded-2xl shadow">
        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Provider Code</Label>
              <Input
                value={provider.code}
                onChange={(e) =>
                  setProvider({ ...provider, code: e.target.value })
                }
                placeholder="e.g PAYSTACK"
              />
            </div>

            <div>
              <Label>Provider Name</Label>
              <Input
                value={provider.name}
                onChange={(e) =>
                  setProvider({ ...provider, name: e.target.value })
                }
                placeholder="Paystack Wallet"
              />
            </div>
          </div>

          <div className="w-1/2">
            <Label>Status</Label>
            <Select
              value={String(provider.status)}
              onValueChange={(v) =>
                setProvider({ ...provider, status: Number(v) })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Active</SelectItem>
                <SelectItem value="0">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow">
        <CardContent className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium">Wallet Provider Parameters</h2>
            <Button variant="outline" onClick={addParameter}>
              <Plus className="w-4 h-4 mr-2" /> Add Parameter
            </Button>
          </div>

          {parameters.map((param, index) => (
            <div
              key={index}
              className="grid grid-cols-6 gap-4 items-end border p-4 rounded-xl"
            >
              <div className="col-span-1">
                <Label>Key</Label>
                <Input
                  value={param.key}
                  onChange={(e) =>
                    updateParameter(index, "key", e.target.value)
                  }
                />
              </div>

              <div className="col-span-2">
                <Label>Value</Label>
                <Input
                  value={param.value}
                  onChange={(e) =>
                    updateParameter(index, "value", e.target.value)
                  }
                />
              </div>

              <div className="col-span-2">
                <Label>Description</Label>
                <Input
                  value={param.description}
                  onChange={(e) =>
                    updateParameter(index, "description", e.target.value)
                  }
                />
              </div>

              <div className="col-span-1">
                <Label>Env</Label>
                <Select
                  value={String(param.env)}
                  onValueChange={(v) =>
                    updateParameter(index, "env", Number(v))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Dev</SelectItem>
                    <SelectItem value="1">Live</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="ghost"
                className="col-span-6 text-red-500"
                onClick={() => removeParameter(index)}
              >
                <Trash2 className="w-4 h-4 mr-2" /> Remove
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button size="lg" onClick={submit}>
          Create Wallet Provider
        </Button>
      </div>
    </div>
  );
}
