import React from 'react';

import { Arrow_Up_Right_Icon } from '@/assets/images';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  icon_title_vertical?: boolean;
  icon_bg_color?: string;
  footer?: React.ReactNode;
  onSeeMore?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  icon_title_vertical = false,
  icon_bg_color,
  footer,
  onSeeMore,
}) => {
  return (
    <div className="bg-[#fefefe] border border-[#e4e4e6] rounded-[16px] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)] w-full h-[164px] flex flex-col relative overflow-hidden">
      {/* Header with Icon and Title */}
      <div className={`px-4 py-3 flex ${icon_title_vertical ? 'flex-col items-start gap-2' : 'items-center gap-2'}`}>

        <div className={`w-7 h-7 rounded-full flex items-center justify-center ${icon_bg_color ?? 'bg-[#f1f1f3]'}`}>
          {icon}
        </div>

        <span className="text-[#686868] text-[13px] font-medium overflow-hidden text-ellipsis whitespace-nowrap">
          {title}
        </span>
      </div>

      {/* Value */}
      <div className="px-4 flex-1 flex items-center">
        <span className="text-[#212121] text-[20px] font-semibold leading-[1.2]">
          {value}
        </span>
      </div>

      {/* Footer */}
      <div className={`px-4  bg-white flex items-center justify-between ${footer || onSeeMore ? 'py-3 border-t border-[#e4e4e6]' : ''}`}>
        {footer && (
          <div className="flex items-center justify-between w-full gap-2">
            {footer}
          </div>
        )}
        {onSeeMore && (
          <button
            onClick={onSeeMore}
            className="flex items-center justify-between w-full gap-2 text-[#686868] text-[13px] font-regular hover:text-[#059669] transition-colors"
          >
            <span>See more</span>
            <img src={Arrow_Up_Right_Icon} alt="Arrow Up Right" className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default StatCard;
