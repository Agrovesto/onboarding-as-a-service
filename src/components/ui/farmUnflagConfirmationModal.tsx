import { Button } from "@/components/ui/button";

interface UnflagConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  farmerName?: string;
}

const UnflagConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  farmerName,
}: UnflagConfirmationModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-50">
      <div className="bg-white p-6 rounded-lg shadow-md max-w-md w-full">
        <h2 className="text-lg font-semibold text-red-600 mb-2">
          Confirm Unflag
        </h2>
        <p className="text-sm text-gray-700 mb-4">
          You are about to unflag the farm of{" "}
          <strong>{farmerName ?? "this farmer"}</strong>. By doing so, you
          confirm that this farm's location is correct and not duplicated or
          overlapping. This action will be recorded and visible to the admin.
        </p>
        <div className="flex justify-end gap-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={onConfirm}
          >
            Yes, Unflag
          </Button>
        </div>
      </div>
    </div>
  );
};

export default UnflagConfirmationModal;
