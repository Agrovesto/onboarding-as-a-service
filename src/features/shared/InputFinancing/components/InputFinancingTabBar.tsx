import React from 'react';

export interface InputFinancingTabItem<T extends string> {
  id: T;
  label: string;
}

export interface InputFinancingTabBarProps<T extends string> {
  /** Tab definitions */
  items: InputFinancingTabItem<T>[];
  /** Currently active tab id */
  activeTab: T;
  /** Called when a tab is selected */
  onTabChange: (tabId: T) => void;
  /** Use compact styling for nested sub-tabs */
  variant?: 'primary' | 'secondary';
}

/**
 * Reusable underline tab bar for Input Financing main and sub-tabs.
 *
 * @param props - Tab items, active state, and change handler
 * @returns Horizontal tab navigation
 */
function InputFinancingTabBar<T extends string>({
  items,
  activeTab,
  onTabChange,
  variant = 'primary',
}: InputFinancingTabBarProps<T>): React.ReactElement {
  const isPrimary = variant === 'primary';

  return (
    <div
      className="flex w-full overflow-x-auto whitespace-nowrap bg-white items-center px-2 sm:px-4 gap-1 sm:gap-3 border-y border-[#e4e4e6] scrollbar-none [ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item) => {
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            className={`shrink-0 px-3 sm:px-4 py-3 sm:py-5 font-medium transition-colors ${
              isPrimary ? 'text-sm sm:text-[16px]' : 'text-xs sm:text-[14px]'
            } ${
              isActive
                ? 'border-b-2 border-[#059669] text-[#059669]'
                : 'text-[#989898] hover:text-[#505050]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export default InputFinancingTabBar;