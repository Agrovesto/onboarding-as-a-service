import { Menu, Transition } from '@headlessui/react';
import { Ban, CreditCard, Ellipsis, Eye, FileSearch, SquarePen } from 'lucide-react';
import React, { Fragment } from 'react';

export interface TableRowActionMenuProps {
  /** Optional view action handler */
  onView?: () => void;
  /** Optional edit action handler */
  onEdit?: () => void;
  /** Optional review action handler (agent pending-approval) */
  onReview?: () => void;
  /** Optional initiate payment action handler (agent pending-commitment) */
  onInitiatePayment?: () => void;
  /** Label for the initiate payment menu item */
  initiatePaymentLabel?: string;
  /** Optional tab type */
  tabType?: 'package-configuration' | 'subscribers' | 'product-list';
  /** Optional delete action handler */
  onDelete?: () => void;
}

/**
 * Three-dot row action menu used in Input Financing tables.
 *
 * @param props - Optional action handlers
 * @returns Dropdown action menu button
 */
const TableRowActionMenu: React.FC<TableRowActionMenuProps> = ({
  onView,
  onEdit,
  onReview,
  onInitiatePayment,
  initiatePaymentLabel = 'Initiate Payment',
  tabType,
  onDelete,
}) => (
  <Menu as="div" className="relative inline-block text-left">
    <Menu.Button className="inline-flex items-center justify-center rounded-[10px] border border-[#e8e8e8] p-2 text-[#686868] hover:bg-[#f6f6f6]">
      <Ellipsis className="h-4 w-4" />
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
      <Menu.Items className="absolute right-0 z-20 mt-2 w-44 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg focus:outline-none">
        {onView ? (
          <Menu.Item>
            {({ active }) => (
              <button
                type="button"
                onClick={onView}
                className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${
                  active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'
                }`}
              >
                <Eye className="h-4 w-4" />
                View
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onReview ? (
          <Menu.Item>
            {({ active }) => (
              <button
                type="button"
                onClick={onReview}
                className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${
                  active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'
                }`}
              >
                <FileSearch className="h-4 w-4" />
                Review
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onInitiatePayment ? (
          <Menu.Item>
            {({ active }) => (
              <button
                type="button"
                onClick={onInitiatePayment}
                className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${
                  active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'
                }`}
              >
                <CreditCard className="h-4 w-4" />
                {initiatePaymentLabel}
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onEdit ? (
          <Menu.Item>
            {({ active }) => (
              <button
                type="button"
                onClick={onEdit}
                className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${
                  active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'
                }`}
              >
                <SquarePen className="h-4 w-4" />
                Edit
              </button>
            )}
          </Menu.Item>
        ) : null}
        {tabType === 'product-list' && onDelete ? (
          <Menu.Item>
            {({ active }) => (
              <button
                type="button"
                onClick={onDelete}
                className={`flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${
                  active ? 'bg-[#f6f6f6] text-[#FF383C]' : 'text-[#FF383C]'
                }`}
              >
                <Ban className="h-4 w-4" />
                Deactivate
              </button>
            )}
          </Menu.Item>
        ) : null}
      </Menu.Items>
    </Transition>
  </Menu>
);

export default TableRowActionMenu;
