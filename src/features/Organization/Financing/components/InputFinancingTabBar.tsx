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
      className={`flex items-center gap-3 border-b border-[#e4e4e6] ${
        isPrimary ? 'mb-0' : 'mb-4'
      }`}
    >
      {items.map((item) => {
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            className={`px-4 py-2 font-medium ${
              isPrimary ? 'text-[16px]' : 'text-[14px]'
            } ${
              isActive
                ? 'border-b-2 border-[#059669] text-[#059669]'
                : 'text-[#989898]'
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
