import React from 'react';

import { Plus_Icon } from '@/assets/images';

interface WelcomeSectionProps {
  userName?: string;
  subtitle?: string;
  actionButtonText?: string;
  onActionClick?: () => void;
  /** When set, used instead of "Welcome back" (e.g. "Good morning") */
  greeting?: string;
}

const WelcomeSection: React.FC<WelcomeSectionProps> = ({
  userName,
  subtitle = 'Overview of your farmers, cooperatives, and farm mapping activity',
  actionButtonText = 'Add farmer',
  onActionClick,
  greeting,
}) => {
  const titleText = greeting ? `${greeting}, ${userName ?? 'User'}!` : `Welcome back, ${userName ?? 'User'}!`;
  return (
    <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
      <div className="flex flex-col gap-[6px]">
        <h1 className="text-[#1e1e1e] text-[24px] leading-[31.2px] font-medium">
          {titleText}
        </h1>
        <p className="text-[#686868] text-[16px] leading-[21.12px] font-regular max-w-[445px] overflow-hidden text-ellipsis sm:whitespace-nowrap">
          {subtitle}
        </p>
      </div>
      {onActionClick && (
        <button
          onClick={onActionClick}
          className="bg-[#059669]   justify-center border border-white rounded-[16px] px-4 py-3 shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194] flex items-center gap-2 hover:bg-[#047857] transition-colors w-full sm:w-auto"
        >
          <img src={Plus_Icon} alt="Plus Icon" className="" />
          <span className="text-white text-[14px] font-medium">{actionButtonText}</span>
        </button>
      )}
    </div>
  );
};

export default WelcomeSection;
