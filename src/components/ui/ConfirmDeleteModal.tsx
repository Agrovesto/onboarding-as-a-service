import Modal from '@/components/ui/modal';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const ConfirmDeleteModal = ({
  isOpen,
  title,
  description,
  confirmText = 'Remove',
  cancelText = 'Cancel',
  isSubmitting = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onCancel} width="420px">
      <div className="px-6 pb-6 pt-4">
        <h3 className="text-[18px] font-semibold text-[#1e1e1e]">{title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#686868]">{description}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-[10px] border border-[#e4e4e6] px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f6f6f6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="rounded-[10px] bg-[#D14343] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#b93535] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Removing...' : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmDeleteModal;
