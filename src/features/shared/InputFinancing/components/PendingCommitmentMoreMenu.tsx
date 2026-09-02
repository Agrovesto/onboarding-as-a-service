import { Menu, Transition } from '@headlessui/react';
import { ChevronDown, CloudUpload, Download, FileText } from 'lucide-react';
import React, { Fragment } from 'react';

export interface PendingCommitmentMoreMenuProps {
  /** Downloads the commission letter for the subscription. */
  onDownloadCommissionLetter: () => void;
  /** Downloads the mandate form for the subscription. */
  onDownloadMandateForm?: () => void;
  /** Opens the upload commission letter modal. */
  onUploadCommissionLetter: () => void;
  /** Downloads the payment invoice / commitment payment receipt. */
  onPaymentInvoice: () => void;
  /** Disables download while a letter request is in flight. */
  isDownloadingLetter?: boolean;
  /** Disables payment invoice while a receipt request is in flight. */
  isDownloadingInvoice?: boolean;
  /** Disables download while a mandate form request is in flight. */
  isDownloadingMandateForm?: boolean;

}

const MENU_ITEM_CLASS =
  'flex w-full items-center gap-2 rounded-[8px] p-2 text-left text-[13px] text-[#686868]';

/**
 * More actions dropdown for pending-commitment subscriber detail (agent and organization).
 * Matches Figma: Upload / Download Commission Letter, Payment Invoice.
 *
 * @param props - Action handlers and loading state.
 * @returns More button with dropdown menu.
 */
const PendingCommitmentMoreMenu: React.FC<PendingCommitmentMoreMenuProps> = ({
  onDownloadCommissionLetter,
  onDownloadMandateForm,
  onUploadCommissionLetter,
  onPaymentInvoice,
  isDownloadingLetter = false,
  isDownloadingInvoice = false,
  isDownloadingMandateForm = false,
}) => (
  <Menu as="div" className="relative inline-block text-left">
    <Menu.Button
      type="button"
      className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#e7e7eb] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#f6f6f6]"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8.16406 8.0013H7.9974M8.33073 8.0013C8.33073 8.18537 8.18146 8.33464 7.9974 8.33464C7.81333 8.33464 7.66406 8.18537 7.66406 8.0013C7.66406 7.81724 7.81333 7.66797 7.9974 7.66797C8.18146 7.66797 8.33073 7.81724 8.33073 8.0013Z" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.5 8.0013H11.3333M11.6667 8.0013C11.6667 8.18537 11.5174 8.33464 11.3333 8.33464C11.1493 8.33464 11 8.18537 11 8.0013C11 7.81724 11.1493 7.66797 11.3333 7.66797C11.5174 7.66797 11.6667 7.81724 11.6667 8.0013Z" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4.83594 8.0013H4.66927M5.0026 8.0013C5.0026 8.18537 4.85336 8.33464 4.66927 8.33464C4.48518 8.33464 4.33594 8.18537 4.33594 8.0013C4.33594 7.81724 4.48518 7.66797 4.66927 7.66797C4.85336 7.66797 5.0026 7.81724 5.0026 8.0013Z" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14.6693 7.9987C14.6693 4.3168 11.6845 1.33203 8.0026 1.33203C4.3207 1.33203 1.33594 4.3168 1.33594 7.9987C1.33594 11.6806 4.3207 14.6654 8.0026 14.6654C11.6845 14.6654 14.6693 11.6806 14.6693 7.9987Z" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      More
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
      <Menu.Items className="absolute right-0 z-20 mt-2 w-[240px] origin-top-right rounded-[14px] border border-[#686868] bg-white p-[10px] shadow-lg focus:outline-none">
        <Menu.Item>
          {({ active }) => (
            <button
              type="button"
              onClick={onUploadCommissionLetter}
              className={`${MENU_ITEM_CLASS} ${active ? 'bg-[#f6f6f6]' : ''}`}
            >
              <CloudUpload className="h-4 w-4 shrink-0" />
              Upload Commission Letter
            </button>
          )}
        </Menu.Item>
        <Menu.Item>
          {({ active }) => (
            <button
              type="button"
              onClick={onDownloadCommissionLetter}
              disabled={isDownloadingLetter}
              className={`${MENU_ITEM_CLASS} ${active ? 'bg-[#f6f6f6]' : ''} disabled:opacity-50`}
            >
              <Download className="h-4 w-4 shrink-0" />
              {isDownloadingLetter ? 'Downloading…' : 'Download Commission Letter'}
            </button>
          )}
        </Menu.Item>
        <Menu.Item>
          {({ active }) => (
            <button
              type="button"
              onClick={onDownloadMandateForm}
              disabled={isDownloadingMandateForm}
              className={`${MENU_ITEM_CLASS} ${active ? 'bg-[#f6f6f6]' : ''} disabled:opacity-50`}
            >
              <Download className="h-4 w-4 shrink-0" />
              {isDownloadingMandateForm ? 'Downloading…' : 'Download Mandate Form'}
            </button>
          )}
        </Menu.Item>
        <Menu.Item>
          {({ active }) => (
            <button
              type="button"
              onClick={onPaymentInvoice}
              disabled={isDownloadingInvoice}
              className={`${MENU_ITEM_CLASS} ${active ? 'bg-[#f6f6f6]' : ''} disabled:opacity-50`}
            >
              <FileText className="h-4 w-4 shrink-0" />
              {isDownloadingInvoice ? 'Downloading…' : 'Payment Invoice'}
            </button>
          )}
        </Menu.Item>
      </Menu.Items>
    </Transition>
  </Menu>
);

export default PendingCommitmentMoreMenu;
