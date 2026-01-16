import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { API } from "@/config";
import { Input, Textarea } from "@headlessui/react";

interface FieldDefinition {
  mandESubActivityId: number;
  label: string;
  key: string;
  type: string;
  optionsJson?: string;
  isRequired: boolean;
  order: number;
  belongToBusinessCode: string;
}

interface FieldDefinitionFormProps {
  subActivityId: number;
  businessCode: string;
}

const defaultField = (
  subActivityId: number,
  businessCode: string
): FieldDefinition => ({
  mandESubActivityId: subActivityId,
  label: "",
  key: "",
  type: "text",
  optionsJson: "",
  isRequired: false,
  order: 0,
  belongToBusinessCode: businessCode,
});

export const FieldDefinitionForm = ({
  subActivityId,
  businessCode,
}: FieldDefinitionFormProps) => {
  const [fields, setFields] = useState<FieldDefinition[]>([
    defaultField(subActivityId, businessCode),
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFieldChange = (
    index: number,
    key: keyof FieldDefinition,
    value: any
  ) => {
    const updated = [...fields];
    (updated[index][key] as any) = value;
    setFields(updated);
  };

  const addField = () => {
    setFields([...fields, defaultField(subActivityId, businessCode)]);
  };

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const submitFields = async () => {
    setLoading(true);
    setError(null);

    try {
      const endpoint =
        fields.length === 1
          ? `/api/m-and-e-field-definitions`
          : `/api/m-and-e-field-definitions/bulk`;

      const payload = fields.length === 1 ? fields[0] : fields;

      await API.post(endpoint, payload);
      alert("Field(s) created successfully!");
      setFields([defaultField(subActivityId, businessCode)]);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create fields");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-white rounded-lg shadow space-y-4">
      {fields.map((f, index) => (
        <div
          key={index}
          className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end"
        >
          <div className="md:col-span-2">
            <Input
              placeholder="Label"
              value={f.label}
              onChange={(e) =>
                handleFieldChange(index, "label", e.target.value)
              }
            />
          </div>
          <div className="md:col-span-1">
            <Input
              placeholder="Key"
              value={f.key}
              onChange={(e) => handleFieldChange(index, "key", e.target.value)}
            />
          </div>
          <div className="md:col-span-1">
            <select
              className="w-full p-2 border rounded"
              value={f.type}
              onChange={(e) => handleFieldChange(index, "type", e.target.value)}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
              <option value="select">Select</option>
              <option value="checkbox">Checkbox</option>
              <option value="textarea">Textarea</option>
            </select>
          </div>
          {f.type === "select" && (
            <div className="md:col-span-2">
              <Textarea
                placeholder='Options JSON, e.g. ["Option1","Option2"]'
                value={f.optionsJson}
                onChange={(e) =>
                  handleFieldChange(index, "optionsJson", e.target.value)
                }
              />
            </div>
          )}
          <div className="flex gap-2 md:col-span-1">
            <Button
              type="button"
              onClick={() => removeField(index)}
              variant="destructive"
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </div>
      ))}

      <div className="flex gap-4">
        <Button
          type="button"
          onClick={addField}
          variant="secondary"
          className="flex items-center gap-2"
        >
          <Plus size={16} /> Add Field
        </Button>
        <Button type="button" onClick={submitFields} disabled={loading}>
          {loading ? "Saving..." : "Save Fields"}
        </Button>
      </div>

      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
};
