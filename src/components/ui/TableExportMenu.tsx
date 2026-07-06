import { Menu, Transition } from '@headlessui/react';
import { ChevronDown } from 'lucide-react';
import { Fragment } from 'react';

import { Export_Icon } from '@/components/iconSvgs';

export interface TableExportMenuOption<TFormat = string | number> {
  label: string;
  format: TFormat;
}

export interface TableExportMenuProps<TFormat = string | number> {
  options: TableExportMenuOption<TFormat>[];
  onExport: (format: TFormat) => void;
  disabled?: boolean;
  exporting?: boolean;
  buttonLabel?: string;
  exportingLabel?: string;
  className?: string;
}

/**
 * Dropdown export button with format options (e.g. CSV, Excel, PDF).
 */
const TableExportMenu = <TFormat = string | number>({
  options,
  onExport,
  disabled = false,
  exporting = false,
  buttonLabel = 'Export',
  exportingLabel = 'Exporting...',
  className = 'inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb] disabled:opacity-50',
}: TableExportMenuProps<TFormat>) => (
  <Menu as="div" className="relative inline-block text-left">
    <Menu.Button disabled={disabled || exporting} className={className}>
      <Export_Icon />
      {exporting ? exportingLabel : buttonLabel}
      <ChevronDown className="h-4 w-4" />
    </Menu.Button>
    <Transition
      as={Fragment}
      enter="transition ease-out duration-100"
      enterFrom="transform opacity-0 scale-95"
      enterTo="transform opacity-100 scale-100"
      leave="transition ease-in duration-75"
      leaveFrom="transform opacity-100 scale-100"
      leaveTo="transform opacity-0 scale-95"
    >
      <Menu.Items className="absolute right-0 z-20 mt-2 w-36 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg focus:outline-none">
        {options.map((option) => (
          <Menu.Item key={String(option.format)}>
            {({ active }) => (
              <button
                type="button"
                onClick={() => onExport(option.format)}
                className={`flex w-full items-center rounded-[10px] px-3 py-2 text-left text-[13px] ${
                  active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'
                }`}
              >
                {option.label}
              </button>
            )}
          </Menu.Item>
        ))}
      </Menu.Items>
    </Transition>
  </Menu>
);

export default TableExportMenu;
