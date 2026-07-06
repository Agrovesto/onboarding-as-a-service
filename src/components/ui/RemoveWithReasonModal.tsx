import { useEffect, useState } from 'react';

import { Remove_Icon } from '../iconSvgs';

import Modal from '@/components/ui/modal';
import type { DeleteWithReasonPayload } from '@/services/organization/type';

export interface RemoveWithReasonModalProps {
  isOpen: boolean;
  /** Header text, e.g. "Remove inventory" or "Remove sub-warehouse". */
  title: string;
  /** Full sentence shown above the form, e.g. 'Remove "SKU-1"? This cannot be undone.' */
  description: string;
  /** Optional label for the force-delete checkbox. */
  forceDeleteLabel?: string;
  /** Optional placeholder for the reason field. */
  reasonPlaceholder?: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: (payload: DeleteWithReasonPayload) => void;
}

const MAX_REASON_LENGTH = 500;

/**
 * Generic two-field confirmation dialog for destructive endpoints that
 * require a justification (e.g. `DELETE /delete-inventory`, `/delete-sublocation`).
 *
 * Captures the required `reason` and optional `forceDelete` flag before
 * invoking `onConfirm` with the resolved payload.
 */
const RemoveWithReasonModal = ({
  isOpen,
  title,
  description,
  forceDeleteLabel = 'Force delete (bypass safety checks)',
  reasonPlaceholder = 'Why is this being removed?',
  isSubmitting = false,
  onCancel,
  onConfirm,
}: RemoveWithReasonModalProps) => {
  const [reason, setReason] = useState('');
  const [forceDelete, setForceDelete] = useState(false);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setReason('');
      setForceDelete(false);
      setShowError(false);
    }
  }, [isOpen]);

  const trimmedReason = reason.trim();
  const reasonInvalid = trimmedReason.length === 0;

  const handleSubmit = (): void => {
    if (reasonInvalid) {
      setShowError(true);
      return;
    }
    onConfirm({ forceDelete, reason: trimmedReason });
  };

  return (
    <Modal isOpen={isOpen} onClose={onCancel} width="539px">
      <div className="px-6 pb-6 pt-4">
        <div className="flex items-center justify-center gap-2 mb-4" >
          <Remove_Icon />
        </div>
        <div className="flex flex-col text-center">
          <h3 className="text-[18px] font-semibold text-[#1e1e1e]">{title}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#686868]">{description}</p>
        </div>

        <div className="mt-4 flex flex-col gap-1">
          <label
            htmlFor="remove-with-reason-input"
            className="text-[14px] font-medium text-[#1e1e1e]"
          >
            Reason <span className="text-[#D14343]">*</span>
          </label>
          <textarea
            id="remove-with-reason-input"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (showError) {
                setShowError(false);
              }
            }}
            maxLength={MAX_REASON_LENGTH}
            rows={3}
            placeholder={reasonPlaceholder}
            className={`mt-1 w-full resize-none rounded-[10px] border px-3 py-2 text-[13px] text-[#1e1e1e] outline-none placeholder:text-[#b0b0b0] focus:border-[#059669] ${showError && reasonInvalid ? 'border-[#D14343]' : 'border-[#e4e4e6]'
              }`}
            disabled={isSubmitting}
          />
          <div className="flex items-center justify-between text-[11px] text-[#9ca3af]">
            <span>
              {showError && reasonInvalid ? (
                <span className="text-[#D14343]">Please provide a reason.</span>
              ) : (
                'Required'
              )}
            </span>
            <span>
              {trimmedReason.length}/{MAX_REASON_LENGTH}
            </span>
          </div>
        </div>

        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-[13px] text-[#1e1e1e]">
          <input
            type="checkbox"
            checked={forceDelete}
            onChange={(event) => setForceDelete(event.target.checked)}
            disabled={isSubmitting}
            className="h-4 w-4 rounded border-[#e4e4e6] text-[#059669] focus:ring-[#059669]"
          />
          <span>{forceDeleteLabel}</span>
        </label>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className=" w-full rounded-[10px] border border-[#e4e4e6] px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f6f6f6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className=" w-full rounded-[10px] bg-[#D14343] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#b93535] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Removing...' : 'Remove'}
          </button>
        </div>
      </div>
    </Modal >
  );
};

export default RemoveWithReasonModal;
