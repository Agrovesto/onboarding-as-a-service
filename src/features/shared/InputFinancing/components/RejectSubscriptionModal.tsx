import { useEffect, useState } from 'react';

import Modal from '@/components/ui/modal';

export interface RejectSubscriptionModalProps {
  isOpen: boolean;
  subscriberName: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: (rejectionReason: string) => void;
}

const MAX_REASON_LENGTH = 500;

const RejectSubscriptionModal: React.FC<RejectSubscriptionModalProps> = ({
  isOpen,
  subscriberName,
  isSubmitting = false,
  onCancel,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setReason('');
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
    onConfirm(trimmedReason);
  };

  return (
    <Modal isOpen={isOpen} onClose={onCancel} width='539px'>
      <div className='px-6 pb-6 pt-4'>
        <div className='text-center'>
          <h3 className='text-[18px] font-semibold text-[#1e1e1e]'>Reject Subscription</h3>
          <p className='mt-2 text-[14px] leading-relaxed text-[#686868]'>
            Reject subscription request for {subscriberName || 'this subscriber'}?
          </p>
        </div>

        <div className='mt-5 flex flex-col gap-1'>
          <label htmlFor='reject-subscription-reason' className='text-[14px] font-medium text-[#1e1e1e]'>
            Reason <span className='text-[#D14343]'>*</span>
          </label>
          <textarea
            id='reject-subscription-reason'
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (showError) {
                setShowError(false);
              }
            }}
            maxLength={MAX_REASON_LENGTH}
            rows={4}
            placeholder='Enter rejection reason'
            className={`mt-1 w-full resize-none rounded-[10px] border px-3 py-2 text-[13px] text-[#1e1e1e] outline-none placeholder:text-[#b0b0b0] focus:border-[#059669] ${
              showError && reasonInvalid ? 'border-[#D14343]' : 'border-[#e4e4e6]'
            }`}
            disabled={isSubmitting}
          />
          <div className='flex items-center justify-between text-[11px] text-[#9ca3af]'>
            <span>
              {showError && reasonInvalid ? (
                <span className='text-[#D14343]'>Please provide a reason.</span>
              ) : (
                'Required'
              )}
            </span>
            <span>{trimmedReason.length}/{MAX_REASON_LENGTH}</span>
          </div>
        </div>

        <div className='mt-6 flex items-center gap-3'>
          <button
            type='button'
            onClick={onCancel}
            disabled={isSubmitting}
            className='w-full rounded-[10px] border border-[#e4e4e6] px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f6f6f6] disabled:cursor-not-allowed disabled:opacity-60'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={handleSubmit}
            disabled={isSubmitting}
            className='w-full rounded-[10px] border border-[#ff383c] bg-[#ff383c] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#e43337] disabled:cursor-not-allowed disabled:opacity-60'
          >
            {isSubmitting ? 'Rejecting...' : 'Reject'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default RejectSubscriptionModal;
