import React from 'react';

export interface OverviewCardProps {
  /** Card label shown below the icon */
  title: string;
  /** Formatted metric value */
  value: string;
  /** Icon rendered at the top of the card */
  icon: React.ReactNode;
  /** When set, value is replaced with `--` */
  error?: string | null;
  /** When true, value is replaced with `...` */
  loading?: boolean;
}

/**
 * Reusable overview metric card used across organization dashboard modules.
 *
 * @param props - Card display props
 * @returns A bordered stat card with icon, title, and value
 */
const OverviewCard: React.FC<OverviewCardProps> = ({
  title,
  value,
  icon,
  error = null,
  loading = false,
}) => {
  const displayValue = loading ? '...' : error ? '--' : value;

  return (
    <div className="rounded-[14px] border border-[#e4e4e6] bg-white p-4">
      <div className="mb-3">{icon}</div>
      <p className="text-[13px] text-[#7a7a7a]">{title}</p>
      <p className="mt-1 text-[20px] font-semibold leading-none text-[#1e1e1e]">{displayValue}</p>
    </div>
  );
};

export default OverviewCard;
