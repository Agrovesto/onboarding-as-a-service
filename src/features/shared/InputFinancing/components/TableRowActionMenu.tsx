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
  /** Optional request input release handler (agent commitment-paid) */
  onRequestInputRelease?: () => void;
  /** Optional release inputs handler (agent commitment-paid) */
  onReleaseInputs?: () => void;
  /** Optional tab type */
  tabType?: 'package-configuration' | 'subscribers' | 'product-list';
  /** Optional delete action handler */
  onDelete?: () => void;
}

/**
 * Builds class names for a row-action menu item.
 *
 * @param active - Whether the Headless UI item is highlighted.
 * @returns Tailwind class string for the menu button.
 */
const MENU_ITEM_CLASS = (active: boolean): string =>
  `flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] ${
    active ? 'bg-[#f6f6f6] text-[#1e1e1e]' : 'text-[#686868]'
  }`;

/** Outline icon for the request input release menu item. */
const RequestInputReleaseIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path
      d="M2 10.5C2 9.39543 2.89543 8.5 4 8.5H7.5"
      stroke="#686868"
      strokeWidth="1"
      strokeLinecap="round"
    />
    <path
      d="M4 8.5V5.5C4 4.67157 4.67157 4 5.5 4H10.5C11.3284 4 12 4.67157 12 5.5V12.5C12 13.3284 11.3284 14 10.5 14H5.5C4.67157 14 4 13.3284 4 12.5V10.5"
      stroke="#686868"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="11.5" cy="4.5" r="1.5" stroke="#686868" strokeWidth="1" />
  </svg>
);

/** Outline package-box icon for the release inputs menu item. */
const ReleaseInputsIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M1.33594 3H5.84084C6.37128 3 6.88 3.21071 7.25507 3.58579L9.33594 5.66667" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3.33594 9H1.33594" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5.66927 5L7.0026 6.33333C7.3708 6.70153 7.3708 7.29847 7.0026 7.66667C6.63442 8.03487 6.03746 8.03487 5.66927 7.66667L4.66927 6.66667C4.09548 7.24047 3.18708 7.305 2.5379 6.81813L2.33594 6.66667" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3.33594 7.33464V10.3346C3.33594 11.5917 3.33594 12.2202 3.72646 12.6108C4.11698 13.0013 4.74552 13.0013 6.0026 13.0013H12.0026C13.2597 13.0013 13.8882 13.0013 14.2787 12.6108C14.6693 12.2202 14.6693 11.5917 14.6693 10.3346V8.33464C14.6693 7.07757 14.6693 6.44902 14.2787 6.0585C13.8882 5.66797 13.2597 5.66797 12.0026 5.66797H6.33594" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10.1693 9.33464C10.1693 9.97897 9.64694 10.5013 9.0026 10.5013C8.35827 10.5013 7.83594 9.97897 7.83594 9.33464C7.83594 8.6903 8.35827 8.16797 9.0026 8.16797C9.64694 8.16797 10.1693 8.6903 10.1693 9.33464Z" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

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
  onRequestInputRelease,
  onReleaseInputs,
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
      <Menu.Items className="absolute right-0 z-20 mt-2 w-56 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-1 shadow-lg focus:outline-none">
        {onView ? (
          <Menu.Item>
            {({ active }) => (
              <button type="button" onClick={onView} className={MENU_ITEM_CLASS(active)}>
                <Eye className="h-4 w-4" />
                View
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onReview ? (
          <Menu.Item>
            {({ active }) => (
              <button type="button" onClick={onReview} className={MENU_ITEM_CLASS(active)}>
                <FileSearch className="h-4 w-4" />
                Review
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onInitiatePayment ? (
          <Menu.Item>
            {({ active }) => (
              <button type="button" onClick={onInitiatePayment} className={MENU_ITEM_CLASS(active)}>
                <CreditCard className="h-4 w-4" />
                {initiatePaymentLabel}
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onRequestInputRelease ? (
          <Menu.Item>
            {({ active }) => (
              <button
                type="button"
                onClick={onRequestInputRelease}
                className={MENU_ITEM_CLASS(active)}
              >
                <RequestInputReleaseIcon />
                Request for Input Release
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onReleaseInputs ? (
          <Menu.Item>
            {({ active }) => (
              <button type="button" onClick={onReleaseInputs} className={MENU_ITEM_CLASS(active)}>
                <ReleaseInputsIcon />
                Release Inputs
              </button>
            )}
          </Menu.Item>
        ) : null}
        {onEdit ? (
          <Menu.Item>
            {({ active }) => (
              <button type="button" onClick={onEdit} className={MENU_ITEM_CLASS(active)}>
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
