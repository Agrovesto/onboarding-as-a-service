import { Remove_Icon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  /** Label shown on the confirm button while the action is running. */
  submittingText?: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Centered confirmation modal for destructive actions (remove/delete/deactivate).
 * Shows a warning icon, centered copy and two equal-width outline buttons.
 */
const ConfirmDeleteModal = ({
  isOpen,
  title,
  description,
  confirmText = 'Remove',
  cancelText = 'Cancel',
  submittingText = 'Removing...',
  isSubmitting = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onCancel} width="539px">
      <div className="px-6 pb-2 pt-8 text-center">
        <div className="mb-4 flex items-center justify-center">
          <Remove_Icon />
        </div>

        <h3 className="text-[16px] font-medium leading-[1.2] text-[#1e1e1e]">{title}</h3>
        <p className="mx-auto mt-3 max-w-[420px] text-[14px] leading-relaxed text-[#686868]">
          {description}
        </p>
      </div>

      <div className="mt-8 border-t border-[#efeff3] px-8 py-6">
        <div className="flex flex-col gap-4 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#ef4444] hover:bg-[#fff1f2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? submittingText : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmDeleteModal;
