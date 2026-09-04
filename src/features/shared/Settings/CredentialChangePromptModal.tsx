import { KeyRound, X } from 'lucide-react';

type CredentialChangePromptModalProps = {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * Dashboard prompt shown when login returns requiresCredentialChange.
 * Matches Figma "Change Your Password or PIN" modal.
 *
 * @param isOpen - Whether the modal is visible
 * @param onCancel - Dismiss without navigating
 * @param onConfirm - Navigate to Settings Security
 */
const CredentialChangePromptModal = ({
  isOpen,
  onCancel,
  onConfirm,
}: CredentialChangePromptModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
      <div
        className="relative w-full max-w-[539px] overflow-hidden rounded-[16px] border border-[#d5d5d9] bg-white shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="credential-change-prompt-title"
      >
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-4 top-4 text-[#989898] hover:text-[#686868]"
          aria-label="Close"
        >
          <X className="size-6" />
        </button>

        <div className="flex flex-col items-center gap-6 px-4 pb-8 pt-[68px]">
          <div className="flex size-[55px] items-center justify-center rounded-[16px] border border-[#008f62] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.1),0px_0px_0px_7.5px_rgba(34,255,185,0.05)]">
            <KeyRound className="size-7 text-[#059669]" strokeWidth={2} fill="#059669" />
          </div>

          <div className="w-full text-center">
            <h2
              id="credential-change-prompt-title"
              className="text-[16px] font-semibold leading-[1.2] text-[#1e1e1e]"
            >
              Change Your Password or PIN
            </h2>
            <p className="mt-2 text-[13px] font-normal leading-[1.2] text-[#686868]">
              Your current password or PIN was just a placeholder.
              <br />
              Create a new one that keeps your account safe and yours alone.
            </p>
          </div>
        </div>

        <div className="flex gap-2 border-t border-[#efeff3] p-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex h-10 flex-1 items-center justify-center rounded-[16px] border border-[#e8e8e8] bg-white px-4 text-[14px] font-medium text-[#414141] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] hover:bg-[#f8f8f8]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex flex-1 items-center justify-center rounded-[16px] border border-white bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194] hover:bg-[#047857]"
          >
            Set new password or PIN
          </button>
        </div>
      </div>
    </div>
  );
};

export default CredentialChangePromptModal;
