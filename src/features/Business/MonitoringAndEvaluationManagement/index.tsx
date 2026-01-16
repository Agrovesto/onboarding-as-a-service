/* eslint-disable react/react-in-jsx-scope */
import { API } from "@/config";
import { ApiResponse } from "@/services/admin/warehouses/types";
import { ActivityType, SubActivity } from "@/services/shared/mandetype";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { Search, ArrowLeft, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const MonitoringAndEvaluation = () => {
  const navigate = useNavigate();
  const [types, setTypes] = useState<ActivityType[]>([]);
  const [subs, setSubs] = useState<SubActivity[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);

  const [loadingTypes, setLoadingTypes] = useState(true);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [showCreateType, setShowCreateType] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [newTypeDescription, setNewTypeDescription] = useState("");
  const [newSubDescription, setNewSubDescription] = useState("");

  const [showCreateSub, setShowCreateSub] = useState(false);
  const [newSubName, setNewSubName] = useState("");

  const businessCode = useSelector(selectBusinessCode);

  // Load Activity Types on page load
  useEffect(() => {
    API.get<ApiResponse<ActivityType[]>>(
      `/api/m-and-e-activity-types?businessCode=${businessCode}`
    )
      .then((r) => setTypes(r.data.data))
      .catch(() => setError("Failed to load activity types"))
      .finally(() => setLoadingTypes(false));
  }, []);

  // Load Sub Activities when user clicks a type
  const loadSubs = (typeId: string) => {
    setSelectedTypeId(typeId);
    setLoadingSubs(true);

    API.get<ApiResponse<SubActivity[]>>(
      `/api/m-and-e-activity-types/${typeId}/sub-activities`
    )
      .then((r) => setSubs(r.data.data || []))

      .catch(() => setError("Failed to load sub-activities"))
      .finally(() => setLoadingSubs(false));
  };

  // Create New Activity Type
  const createActivityType = () => {
    if (!newTypeName.trim()) return;

    API.post(
      `/api/m-and-e-activity-types/activity-type?businessCode=${businessCode}`,
      {
        name: newTypeName,
        description: newTypeDescription || null,
      }
    )
      .then(() => {
        setShowCreateType(false);
        setNewTypeName("");
        setNewTypeDescription("");

        // reload
        API.get<ApiResponse<ActivityType[]>>(
          `/api/m-and-e-activity-types?businessCode=${businessCode}`
        ).then((r) => setTypes(r.data.data));
      })
      .catch(() => alert("Failed to create activity type"));
  };

  // Create Sub Activity
  const createSubActivity = () => {
    if (!newSubName.trim() || !selectedTypeId) return;

    API.post(
      `/api/m-and-e-activity-types/activity-type-subactivity?businessCode=${businessCode}&id=${selectedTypeId}`,
      {
        name: newSubName,
        description: newSubDescription || null,
      }
    )
      .then(() => {
        setShowCreateSub(false);
        setNewSubName("");
        setNewSubDescription("");

        loadSubs(selectedTypeId);
      })
      .catch(() => alert("Failed to create sub activity"));
  };

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-center lg:justify-between items-center mb-6 lg:flex-row flex-col gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Monitoring and Evaluation
        </h1>

        <div className="relative w-full lg:w-96">
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
      </div>

      <div className="p-4 max-w-6xl mx-auto space-y-6">
        {/* Create Activity Type Button */}
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Activity Types</h2>
          <button
            onClick={() => setShowCreateType(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg"
          >
            <Plus size={16} />
            Add Activity Type
          </button>
        </div>

        {/* Types */}
        {loadingTypes ? (
          <p>Loading activity types...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {types.map((t) => (
              <button
                key={t.id}
                onClick={() => loadSubs(t.id)}
                className={`p-4 rounded border shadow hover:shadow-md text-left ${
                  selectedTypeId === t.id ? "border-green-600" : ""
                }`}
              >
                <div className="font-semibold">{t.name}</div>
                <div className="text-xs text-gray-500">
                  Click to load sub-activities
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Sub-activities */}
        {selectedTypeId && (
          <div>
            <div className="flex justify-between mt-4">
              <h2 className="text-xl font-semibold">Sub-activities</h2>

              {/* Create Sub Activity button */}
              <button
                onClick={() => setShowCreateSub(true)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg"
              >
                <Plus size={16} />
                Add Sub-Activity
              </button>
            </div>

            {loadingSubs ? <p>Loading sub-activities...</p> : null}

            <ul className="divide-y">
              {subs?.map((s) => (
                <li
                  key={s.id}
                  className="py-3 flex flex-wrap gap-3 justify-between items-center"
                >
                  <span className="font-medium">{s.name}</span>
                  <div className="flex gap-4">
                    <button
                      onClick={() =>
                        navigate(`/business/m-and-e/field-definition/${s.id}`)
                      }
                      className="p-3 rounded-lg border shadow-sm hover:shadow bg-white"
                    >
                      Manage fields
                    </button>

                    <button
                      onClick={() =>
                        navigate(`/business/m-and-e/sub-activities/${s.id}`)
                      }
                      className="p-3 rounded-lg border shadow-sm hover:shadow bg-green-100 text-green-700"
                    >
                      View records
                    </button>
                  </div>
                </li>
              ))}
              {!loadingSubs && (subs?.length ?? 0) === 0 && (
                <li className="py-3 text-gray-500">No sub-activities found.</li>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Modal: Create Activity Type */}
      {/* Modal: Create Activity Type */}
      {showCreateType && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg w-96 space-y-4">
            <h2 className="text-lg font-semibold">Create Activity Type</h2>

            <input
              value={newTypeName}
              onChange={(e) => setNewTypeName(e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="Name"
            />

            <textarea
              value={newTypeDescription}
              onChange={(e) => setNewTypeDescription(e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="Description (optional)"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowCreateType(false)}
                className="px-4 py-2 border rounded"
              >
                Cancel
              </button>
              <button
                onClick={createActivityType}
                className="px-4 py-2 bg-green-600 text-white rounded"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Sub Activity */}
      {/* Modal: Create Sub Activity */}
      {showCreateSub && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg w-96 space-y-4">
            <h2 className="text-lg font-semibold">Create Sub-Activity</h2>

            <input
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="Name"
            />

            <textarea
              value={newSubDescription}
              onChange={(e) => setNewSubDescription(e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="Description (optional)"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowCreateSub(false)}
                className="px-4 py-2 border rounded"
              >
                Cancel
              </button>
              <button
                onClick={createSubActivity}
                className="px-4 py-2 bg-green-600 text-white rounded"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonitoringAndEvaluation;
