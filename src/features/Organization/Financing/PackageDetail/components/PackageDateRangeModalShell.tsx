import type { ReactNode } from 'react';

import Modal from '@/components/ui/modal';

export interface PackageDateRangeModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  children: ReactNode;
  isSubmitting: boolean;
  onSave: () => void;
  saveLabel: string;
  /** Optional API/validation error shown inside the modal (for long backend messages). */
  errorMessage?: string | null;
}

const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/**
 * Shared layout for package date-range edit modals (commitment vs repayment).
 */
const PackageDateRangeModalShell: React.FC<PackageDateRangeModalShellProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  isSubmitting,
  onSave,
  saveLabel,
  errorMessage = null,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} width="539px">
    <div className="px-6 pb-6 pt-4">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <div className="flex items-center justify-center">
          <svg width="71" height="71" viewBox="0 0 71 71" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <g filter="url(#filter0_dd_7119_206907)">
              <rect x="7.5332" y="7.5332" width="55" height="55" rx="16" fill="white" />
              <rect x="8.0332" y="8.0332" width="54" height="54" rx="15.5" stroke="#008F62" />
              <path d="M35.0332 37.5332C34.7499 37.5332 34.5124 37.4374 34.3207 37.2457C34.129 37.054 34.0332 36.8165 34.0332 36.5332C34.0332 36.2499 34.129 36.0124 34.3207 35.8207C34.5124 35.629 34.7499 35.5332 35.0332 35.5332C35.3165 35.5332 35.554 35.629 35.7457 35.8207C35.9374 36.0124 36.0332 36.2499 36.0332 36.5332C36.0332 36.8165 35.9374 37.054 35.7457 37.2457C35.554 37.4374 35.3165 37.5332 35.0332 37.5332ZM30.3207 37.2457C30.129 37.054 30.0332 36.8165 30.0332 36.5332C30.0332 36.2499 30.129 36.0124 30.3207 35.8207C30.5124 35.629 30.7499 35.5332 31.0332 35.5332C31.3165 35.5332 31.554 35.629 31.7457 35.8207C31.9374 36.0124 32.0332 36.2499 32.0332 36.5332C32.0332 36.8165 31.9374 37.054 31.7457 37.2457C31.554 37.4374 31.3165 37.5332 31.0332 37.5332C30.7499 37.5332 30.5124 37.4374 30.3207 37.2457ZM39.0332 37.5332C38.7499 37.5332 38.5124 37.4374 38.3207 37.2457C38.129 37.054 38.0332 36.8165 38.0332 36.5332C38.0332 36.2499 38.129 36.0124 38.3207 35.8207C38.5124 35.629 38.7499 35.5332 39.0332 35.5332C39.3165 35.5332 39.554 35.629 39.7457 35.8207C39.9374 36.0124 40.0332 36.2499 40.0332 36.5332C40.0332 36.8165 39.9374 37.054 39.7457 37.2457C39.554 37.4374 39.3165 37.5332 39.0332 37.5332ZM35.0332 41.5332C34.7499 41.5332 34.5124 41.4374 34.3207 41.2457C34.129 41.054 34.0332 40.8165 34.0332 40.5332C34.0332 40.2499 34.129 40.0124 34.3207 39.8207C34.5124 39.629 34.7499 39.5332 35.0332 39.5332C35.3165 39.5332 35.554 39.629 35.7457 39.8207C35.9374 40.0124 36.0332 40.2499 36.0332 40.5332C36.0332 40.8165 35.9374 41.054 35.7457 41.2457C35.554 41.4374 35.3165 41.5332 35.0332 41.5332ZM30.3207 41.2457C30.129 41.054 30.0332 40.8165 30.0332 40.5332C30.0332 40.2499 30.129 40.0124 30.3207 39.8207C30.5124 39.629 30.7499 39.5332 31.0332 39.5332C31.3165 39.5332 31.554 39.629 31.7457 39.8207C31.9374 40.0124 32.0332 40.2499 32.0332 40.5332C32.0332 40.8165 31.9374 41.054 31.7457 41.2457C31.554 41.4374 31.3165 41.5332 31.0332 41.5332C30.7499 41.5332 30.5124 41.4374 30.3207 41.2457ZM39.0332 41.5332C38.7499 41.5332 38.5124 41.4374 38.3207 41.2457C38.129 41.054 38.0332 40.8165 38.0332 40.5332C38.0332 40.2499 38.129 40.0124 38.3207 39.8207C38.5124 39.629 38.7499 39.5332 39.0332 39.5332C39.3165 39.5332 39.554 39.629 39.7457 39.8207C39.9374 40.0124 40.0332 40.2499 40.0332 40.5332C40.0332 40.8165 39.9374 41.054 39.7457 41.2457C39.554 41.4374 39.3165 41.5332 39.0332 41.5332ZM28.0332 45.5332C27.4832 45.5332 27.0124 45.3374 26.6207 44.9457C26.229 44.554 26.0332 44.0832 26.0332 43.5332V29.5332C26.0332 28.9832 26.229 28.5124 26.6207 28.1207C27.0124 27.729 27.4832 27.5332 28.0332 27.5332H29.0332V25.5332H31.0332V27.5332H39.0332V25.5332H41.0332V27.5332H42.0332C42.5832 27.5332 43.054 27.729 43.4457 28.1207C43.8374 28.5124 44.0332 28.9832 44.0332 29.5332V43.5332C44.0332 44.0832 43.8374 44.554 43.4457 44.9457C43.054 45.3374 42.5832 45.5332 42.0332 45.5332H28.0332ZM28.0332 43.5332H42.0332V33.5332H28.0332V43.5332Z" fill="#059669" />
            </g>
            <defs>
              <filter id="filter0_dd_7119_206907" x="0.000867844" y="0.000867844" width="70.0647" height="70.0647" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                <feFlood floodOpacity="0" result="BackgroundImageFix" />
                <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                <feMorphology radius="7.53234" operator="dilate" in="SourceAlpha" result="effect1_dropShadow_7119_206907" />
                <feOffset />
                <feComposite in2="hardAlpha" operator="out" />
                <feColorMatrix type="matrix" values="0 0 0 0 0.133333 0 0 0 0 1 0 0 0 0 0.725556 0 0 0 0.05 0" />
                <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_7119_206907" />
                <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                <feOffset />
                <feGaussianBlur stdDeviation="2" />
                <feComposite in2="hardAlpha" operator="out" />
                <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
                <feBlend mode="normal" in2="effect1_dropShadow_7119_206907" result="effect2_dropShadow_7119_206907" />
                <feBlend mode="normal" in="SourceGraphic" in2="effect2_dropShadow_7119_206907" result="shape" />
              </filter>
            </defs>
          </svg>
        </div>
        <h2 className="text-[18px] font-semibold text-[#1e1e1e]">{title}</h2>
        <p className="text-[13px] text-[#686868]">{description}</p>
      </div>

      <div className="space-y-4 border-y border-[#efeff3] bg-[#fcfcfc] py-6">{children}</div>

      {errorMessage != null && errorMessage.trim() !== '' ? (
        <div
          role="alert"
          className="mt-4 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3 py-3 text-left text-[13px] leading-5 text-[#b91c1c]"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:opacity-50"
        >
          Go back
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isSubmitting}
          className="flex-1 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
        >
          {saveLabel}
        </button>
      </div>
    </div>
  </Modal>
);

export { FIELD_INPUT_CLASS };
export default PackageDateRangeModalShell;
