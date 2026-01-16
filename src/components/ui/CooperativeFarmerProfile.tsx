import { useEffect, useRef, useState } from "react";
import { FarmerDetailDto } from "@/services/shared/type";
import { sharedApis } from "@/services/shared";
import PrintFarmerDetail from "./PrintFarmerDetail";
import { Pin } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  farmerUserId: string;
  onClose: () => void;
  isOpen: boolean;
}

export default function CooperativeFarmerProfileModal({
  farmerUserId,
  onClose,
  isOpen,
}: Props) {
  const [data, setData] = useState<FarmerDetailDto | null>(null);
  const [activeTab, setActiveTab] = useState<"info" | "plots" | "visits">(
    "info"
  );
  const printRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          const res = await sharedApis.farmerDetail({ userId: farmerUserId });

          setData(res.data);
        } catch (err) {
          console.error("Failed to load farmer details", err);
        }
      };
      fetchData();
    }
  }, [farmerUserId, isOpen]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-4">
      <div className="bg-white max-w-4xl w-full rounded-lg shadow-lg overflow-y-auto max-h-[90vh] p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-2 right-4 text-gray-500 hover:text-black text-2xl"
          aria-label="Close modal"
        >
          &times;
        </button>

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Farmer Profile</h2>
        </div>

        <div className="flex space-x-2 border-b pb-2 mb-4">
          <button
            onClick={() => setActiveTab("info")}
            className={`px-4 py-1 rounded ${
              activeTab === "info" ? "bg-green-500 text-white" : "bg-gray-300"
            }`}
          >
            Profile
          </button>

          <button
            onClick={() => setActiveTab("plots")}
            className={`px-4 py-1 rounded ${
              activeTab === "plots" ? "bg-green-500 text-white" : "bg-gray-300"
            }`}
          >
            Farm Plots
          </button>
          <button
            onClick={() => setActiveTab("visits")}
            className={`px-4 py-1 rounded ${
              activeTab === "visits" ? "bg-green-500 text-white" : "bg-gray-300"
            }`}
          >
            Visit Logs
          </button>
          <button
            onClick={() =>
              navigate(
                `/cooperative/cooperative-management/farm-detail?farmerId=${data?.farmer.id}`
              )
            }
            className="px-4 py-1 rounded bg-gray-300"
          >
            View Farm Layout
            <Pin size={30} />
          </button>
        </div>

        {data ? (
          <PrintFarmerDetail ref={printRef} data={data} activeTab={activeTab} />
        ) : (
          <p>Loading...</p>
        )}
      </div>
    </div>
  );
}
