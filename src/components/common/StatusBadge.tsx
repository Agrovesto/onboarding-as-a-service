import React from 'react';

export type StatusBadgeTone = 'active' | 'inactive' | 'paid' | 'partial';

export interface StatusBadgeProps {
  /** Display label next to the status dot */
  label: string;
  /** Visual tone controlling dot color */
  tone?: StatusBadgeTone;
}

const toneDotClass: Record<StatusBadgeTone, string> = {
  active: 'bg-[#16A34A]',
  inactive: 'bg-[#9ca3af]',
  paid: 'bg-[#2563EB]',
  partial: 'bg-[#F59E0B]',
};

/**
 * Pill badge with a colored dot and label, used in data tables.
 *
 * @param props - Badge label and tone
 * @returns Inline status badge element
 */
const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone = 'active' }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-[#efeff3] bg-[#ffffff] px-[12px] py-[2px] text-[12px] font-medium text-[#686868]">
    <span className={`h-1.5 w-1.5 rounded-full ${toneDotClass[tone]}`} />
    {label}
  </span>
);

export default StatusBadge;
