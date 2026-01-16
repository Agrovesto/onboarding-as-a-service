/* eslint-disable react/react-in-jsx-scope */
import { API } from "@/config";
import { ApiResponse } from "@/services/admin/warehouses/types";
import { FieldDefinition } from "@/services/shared/mandetype";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { Search, ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

type BulkField = {
  label: string;
  key: string;
  fieldType: FieldDefinition["fieldType"];
  options?: string;
};

const FieldCollectionDefinition = () => {
  const navigate = useNavigate();
  const { subId } = useParams<{ subId: string }>();
  const [fields, setFields] = useState<FieldDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const businessCode = useSelector(selectBusinessCode);
  // Single field form state
  const [editing, setEditing] = useState<FieldDefinition | null>(null);
  const [label, setLabel] = useState("");
  const [keyField, setKeyField] = useState("");
  const [fieldType, setFieldType] =
    useState<FieldDefinition["fieldType"]>("text");
  const [optionsInput, setOptionsInput] = useState("");

  // Bulk form state
  const [showBulk, setShowBulk] = useState(false);
  const [bulkFields, setBulkFields] = useState<BulkField[]>([
    { label: "", key: "", fieldType: "text", options: "" },
  ]);

  const load = () => {
    setLoading(true);
    API.get<ApiResponse<FieldDefinition[]>>(
      `/api/m-and-e-activity-types/${subId}/fields`
    )
      .then((r) => setFields(r.data.data))
      .catch(() => setErr("Failed to load fields"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [subId]);

  const resetForm = () => {
    setEditing(null);
    setLabel("");
    setKeyField("");
    setFieldType("text");
    setOptionsInput("");
  };

  const onSubmit = async () => {
    if (!label.trim() || !keyField.trim())
      return alert("Label and Key are required");
    try {
      const payload = {
        label,
        key: keyField,
        fieldType,
        options: optionsInput
          ? optionsInput.split(",").map((o) => o.trim())
          : undefined,
      };

      if (editing) {
        await API.put(
          `/api/m-and-e-activity-types/${subId}/fields/${editing.id}`,
          payload
        );
      } else {
        await API.post(
          `/api/m-and-e-activity-types/single-field?businessCode=${businessCode}&id=${subId}`,
          payload
        );
      }
      resetForm();
      load();
    } catch {
      alert("Failed to save field");
    }
  };

  const onDelete = async (id: number) => {
    if (!confirm("Delete this field?")) return;
    try {
      await API.delete(`/api/m-and-e-activity-types/${subId}/fields/${id}`);
      load();
    } catch {
      alert("Failed to delete field");
    }
  };

  // Bulk handlers
  const handleBulkChange = (
    index: number,
    field: keyof BulkField,
    value: string
  ) => {
    const updated = [...bulkFields];

    if (field === "fieldType") {
      // Type assertion ensures only valid fieldType values
      updated[index][field] = value as FieldDefinition["fieldType"];
    } else {
      // label, key, options are all strings
      updated[index][field] = value as string;
    }

    setBulkFields(updated);
  };

  const addBulkField = () => {
    setBulkFields([
      ...bulkFields,
      { label: "", key: "", fieldType: "text", options: "" },
    ]);
  };

  const removeBulkField = (index: number) => {
    const updated = [...bulkFields];
    updated.splice(index, 1);
    setBulkFields(updated);
  };

  const submitBulkFields = async () => {
    try {
      const payload = bulkFields.map((f) => ({
        label: f.label,
        key: f.key,
        fieldType: f.fieldType,
        options: f.options
          ? f.options.split(",").map((o) => o.trim())
          : undefined,
      }));
      await API.post(
        `/api/m-and-e-activity-types/bulk-field?businessCode=${businessCode}&id=${subId}`,
        payload
      );
      setBulkFields([{ label: "", key: "", fieldType: "text", options: "" }]);
      setShowBulk(false);
      load();
    } catch {
      alert("Failed to save bulk fields");
    }
  };

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <h1 className="text-2xl font-semibold">
          Manage Inputs for Sub-Activity
        </h1>
        <Search className="text-gray-500" size={20} />
      </div>

      {/* Fields List */}
      {loading ? (
        <p>Loading...</p>
      ) : err ? (
        <p className="text-red-600">{err}</p>
      ) : (
        <div className="border rounded overflow-hidden mb-6">
          <div className="px-4 py-3 bg-gray-50 flex items-center justify-between">
            <div className="font-semibold">Fields ({fields.length})</div>
            <div className="flex gap-2">
              <button
                className="flex items-center gap-2 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                onClick={resetForm}
              >
                <Plus size={16} /> Add Field
              </button>
              <button
                className="flex items-center gap-2 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                onClick={() => setShowBulk(true)}
              >
                <Plus size={16} /> Bulk Add
              </button>
            </div>
          </div>

          {fields.length === 0 ? (
            <div className="p-6 text-gray-500">No fields yet.</div>
          ) : (
            <ul className="divide-y">
              {fields.map((f) => (
                <li
                  key={f.id}
                  className="p-4 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-medium">{f.label}</div>
                    <div className="text-xs text-gray-500">
                      type: {f.fieldType}{" "}
                      {f.options && `| options: ${f.options.join(", ")}`}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="px-3 py-1 rounded border hover:bg-gray-50"
                      onClick={() => {
                        setEditing(f);
                        setLabel(f.label);
                        setKeyField(f.key);
                        setFieldType(f.fieldType);
                        setOptionsInput(f.options?.join(",") || "");
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700"
                      onClick={() => onDelete(f.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Single Field Form */}
      <div className="border p-4 rounded bg-gray-50 mb-6">
        <h3 className="font-semibold mb-3">
          {editing ? "Edit Field" : "Add Field"}
        </h3>
        <div className="grid md:grid-cols-4 gap-3">
          <input
            type="text"
            className="border p-2 rounded"
            placeholder="Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <input
            type="text"
            className="border p-2 rounded"
            placeholder="Key"
            value={keyField}
            onChange={(e) => setKeyField(e.target.value)}
          />
          <select
            className="border p-2 rounded"
            value={fieldType}
            onChange={(e) =>
              setFieldType(e.target.value as FieldDefinition["fieldType"])
            }
          >
            <option value="text">text</option>
            <option value="number">number</option>
            <option value="date">date</option>
            <option value="select">select</option>
            <option value="checkbox">checkbox</option>
          </select>
          {(fieldType === "select" || fieldType === "checkbox") && (
            <input
              type="text"
              placeholder='Options (comma separated, e.g. "Yes,No")'
              className="border p-2 rounded"
              value={optionsInput}
              onChange={(e) => setOptionsInput(e.target.value)}
            />
          )}
          <div className="flex gap-2 items-center">
            <button
              onClick={onSubmit}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              {editing ? "Save changes" : "Add field"}
            </button>
            {editing && (
              <button
                onClick={resetForm}
                className="px-4 py-2 border rounded hover:bg-white"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Add Modal */}
      {showBulk && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-11/12 max-w-4xl space-y-4 overflow-y-auto max-h-[80vh]">
            <h3 className="text-lg font-semibold">Bulk Add Fields</h3>
            {bulkFields.map((f, i) => (
              <div key={i} className="grid md:grid-cols-5 gap-3 items-end mb-2">
                <input
                  type="text"
                  placeholder="Label"
                  className="border p-2 rounded"
                  value={f.label}
                  onChange={(e) =>
                    handleBulkChange(
                      i,
                      "label",
                      e.target.value as FieldDefinition["fieldType"]
                    )
                  }
                />
                <input
                  type="text"
                  placeholder="Key"
                  className="border p-2 rounded"
                  value={f.key}
                  onChange={(e) => handleBulkChange(i, "key", e.target.value)}
                />
                <select
                  className="border p-2 rounded"
                  value={f.fieldType}
                  onChange={(e) =>
                    handleBulkChange(
                      i,
                      "fieldType",
                      e.target.value as FieldDefinition["fieldType"]
                    )
                  }
                >
                  <option value="text">text</option>
                  <option value="number">number</option>
                  <option value="date">date</option>
                  <option value="select">select</option>
                  <option value="checkbox">checkbox</option>
                </select>
                {(f.fieldType === "select" || f.fieldType === "checkbox") && (
                  <input
                    type="text"
                    placeholder='Options (comma separated, e.g. "Yes,No")'
                    className="border p-2 rounded"
                    value={f.options || ""}
                    onChange={(e) =>
                      handleBulkChange(i, "options", e.target.value)
                    }
                  />
                )}
                <button
                  className="px-2 py-1 bg-red-600 text-white rounded flex items-center justify-center"
                  onClick={() => removeBulkField(i)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}

            <div className="flex gap-2">
              <button
                onClick={addBulkField}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Add Another Field
              </button>
              <button
                onClick={submitBulkFields}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save All
              </button>
              <button
                onClick={() => setShowBulk(false)}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FieldCollectionDefinition;
