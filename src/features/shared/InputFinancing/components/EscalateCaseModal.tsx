import { Flag } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Modal from '@/components/ui/modal';

export type EscalateNotifyTarget = 'agent' | 'membership-leader';

export interface EscalateCaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const OUTLINE_BUTTON_CLASS =
  'flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50';

const PRIMARY_BUTTON_CLASS =
  'flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-[#059669] bg-[#059669] px-2 py-4 text-[14px] leading-none text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50';

const NOTIFY_OPTIONS: { value: EscalateNotifyTarget; label: string }[] = [
  { value: 'agent', label: 'Notify Agent' },
  { value: 'membership-leader', label: 'Notify Membership Leader' },
];

/**
 * Radio indicator for escalate notify-target cards.
 */
const NotifyTargetRadioIndicator: React.FC<{ selected: boolean }> = ({ selected }) => {
  if (selected) {
    return (
      <span
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-[#059669]"
        aria-hidden
      >
        <span className="h-2 w-2 rounded-full bg-[#059669]" />
      </span>
    );
  }

  return <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#d1d5db]" aria-hidden />;
};

/**
 * Modal to escalate a default/active case (notify target + note).
 * Submit is stubbed until an escalate API is available.
 */
const EscalateCaseModal: React.FC<EscalateCaseModalProps> = ({ isOpen, onClose }) => {
  const [notifyTarget, setNotifyTarget] = useState<EscalateNotifyTarget>('agent');
  const [note, setNote] = useState<string>('');

  const resetForm = useCallback((): void => {
    setNotifyTarget('agent');
    setNote('');
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen, resetForm]);

  const handleClose = useCallback((): void => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const handleEscalate = useCallback((): void => {
    toast('Escalate case is not available yet.');
    handleClose();
  }, [handleClose]);

  return (
    <Modal isOpen={isOpen} onClose={handleClose} width="480px">
      <div className="px-6 pb-6 pt-4">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] border border-[#d1fae5] bg-white">
            <Flag className="h-6 w-6 text-[#059669]" />
          </div>
          <h3 className="text-[18px] font-semibold text-[#1e1e1e]">Escalate Default Case</h3>
        </div>

        <div className="mt-6">
          <div className="grid grid-cols-2 gap-3">
            {NOTIFY_OPTIONS.map((option) => {
              const isSelected = notifyTarget === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setNotifyTarget(option.value)}
                  className={`flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-left transition-colors hover:bg-[#fafafa] ${
                    isSelected ? 'text-[#059669]' : 'text-[#686868]'
                  }`}
                >
                  <NotifyTargetRadioIndicator selected={isSelected} />
                  <span className="text-[14px] font-medium">{option.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="escalate-case-note">
              Note
            </label>
            <textarea
              id="escalate-case-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Enter reason"
              rows={4}
              className="w-full resize-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none placeholder:text-[#b9b9b9] focus:border-[#059669]"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button type="button" onClick={handleClose} className={OUTLINE_BUTTON_CLASS}>
            Cancel
          </button>
          <button type="button" onClick={handleEscalate} className={PRIMARY_BUTTON_CLASS}>
            Escalate
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default EscalateCaseModal;
