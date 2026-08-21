import React from 'react';

/**
 * Orange warning icon used in approve/decline input release request confirmation modals.
 */
const InputReleaseRequestWarningIcon: React.FC = () => (
  <div className="mx-auto mb-6 flex h-[71px] w-[71px] items-center justify-center rounded-[16px] border border-[#f5d0a8] bg-[#fff7ed]">
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path
        d="M16 4L28 26H4L16 4Z"
        stroke="#F97316"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M16 12V18" stroke="#F97316" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16" cy="22" r="1" fill="#F97316" />
    </svg>
  </div>
);

export default InputReleaseRequestWarningIcon;
