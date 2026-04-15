import { Dialog, Transition } from '@headlessui/react';
import { Search, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Link_Farmer_To_Coop_Icon } from '@/assets/images';
import { getOrganizationMemberships, OrganizationAssignMembershipToFarmer } from '@/services/organization';
import type { GetOrganizationMembershipsResponse } from '@/services/organization/type';

type OrganizationMembershipRow = GetOrganizationMembershipsResponse['data'][number];

interface LinkOrganizationMembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string | null;
  farmerId: number;
  /** Numeric cooperative / membership ids already assigned to this farmer. */
  existingMembershipIds: number[];
  onSuccess?: () => void | Promise<void>;
}

const LinkOrganizationMembershipModal = ({
  isOpen,
  onClose,
  businessCode,
  farmerId,
  existingMembershipIds,
  onSuccess,
}: LinkOrganizationMembershipModalProps) => {
  const [rows, setRows] = useState<OrganizationMembershipRow[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(false);
  const [listError, setListError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isLinking, setIsLinking] = useState<boolean>(false);

  const existingSet = useMemo(
    () => new Set(existingMembershipIds.filter((id) => Number.isFinite(id))),
    [existingMembershipIds],
  );


  // load memberships
  const loadMemberships = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setListError('Business code is required.');
      setRows([]);
      return;
    }
    setListLoading(true);
    setListError(null);
    try {
      const pageSize = 50;
      let pageNumber = 1;
      let totalPages = 1;
      const aggregated: OrganizationMembershipRow[] = [];
      const maxPages = 20;

      do {
        const response = await getOrganizationMemberships({
          businessCode,
          pageNumber,
          pageSize,
        });
        if (!response.succeeded) {
          setListError(response.message || 'Failed to load memberships.');
          setRows([]);
          return;
        }
        const chunk = Array.isArray(response.data) ? response.data : [];
        aggregated.push(...chunk);
        totalPages = response.totalPages && response.totalPages > 0 ? response.totalPages : 1;
        pageNumber += 1;
      } while (pageNumber <= totalPages && pageNumber <= maxPages);

      setRows(aggregated);
    } catch (error: unknown) {
      console.error('getOrganizationMemberships failed', error);
      setListError('Failed to load memberships.');
      setRows([]);
    } finally {
      setListLoading(false);
    }
  }, [businessCode]);

  // load memberships when modal opens
  useEffect(() => {
    if (!isOpen) return;
    void loadMemberships();
  }, [isOpen, loadMemberships]);

  // reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setSelectedId(null);
      setListError(null);
    }
  }, [isOpen]);

  // filter memberships
  const availableRows = useMemo(
    () => rows.filter((row) => !existingSet.has(row.id)),
    [rows, existingSet],
  );

  // filter memberships by search term
  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return availableRows;
    return availableRows.filter((row) => {
      const hay = [
        row.name,
        String(row.id),
        row.userId,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [availableRows, searchTerm]);


  // handle link membership to farmer
  const handleLink = async (): Promise<void> => {
    if (selectedId == null) {
      toast.error('Please select a membership.');
      return;
    }
    if (!businessCode) {
      toast.error('Business code is required.');
      return;
    }
    if (!Number.isFinite(farmerId) || farmerId <= 0) {
      toast.error('Farmer id is missing.');
      return;
    }

    setIsLinking(true);
    try {
      const result = await OrganizationAssignMembershipToFarmer({
        businessCode,
        cooperativeIds: [String(selectedId)],
        farmerId,
      });
      if (!result.succeeded) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      onClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (error: unknown) {
      console.error('OrganizationAssignMembershipToFarmer failed', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const message = axiosError.response?.data?.message;
      toast.error(message ?? 'Failed to link farmer to membership.');
    } finally {
      setIsLinking(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-40" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-[539px] transform overflow-hidden rounded-[16px] bg-white text-left align-middle shadow-xl transition-all">
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute top-4 right-4 text-[#686868] hover:text-[#1e1e1e] transition-colors"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="px-[16px] py-[24px]">
                  <div className="flex justify-center my-[24px]">
                    <img src={Link_Farmer_To_Coop_Icon} alt="" className="w-16 h-16" />
                  </div>
                  <Dialog.Title
                    as="h3"
                    className="text-[#1e1e1e] text-[20px] font-semibold text-center mb-2"
                  >
                    Link Farmer to Membership
                  </Dialog.Title>
                  <p className="text-[#686868] text-[16px] text-center mb-6">
                    Select a membership to associate with this farmer.
                  </p>
                </div>

                <div className="border-t border-[#e4e4e6] bg-[#fcfcfc] p-4 space-y-3">
                  <label className="block text-[#686868] text-[14px]" htmlFor="org-membership-search">
                    Search by name, id, or user id
                  </label>
                  <div className="relative">
                    <input
                      id="org-membership-search"
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 pl-9 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]"
                      placeholder="Search…"
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                  </div>

                  <div className="max-h-56 overflow-auto rounded-[12px] border border-[#e4e4e6] bg-white">
                    {listLoading && (
                      <p className="p-4 text-center text-[13px] text-[#686868]">Loading memberships…</p>
                    )}
                    {!listLoading && listError && (
                      <p className="p-4 text-center text-[13px] text-[#D14343]">{listError}</p>
                    )}
                    {!listLoading && !listError && filteredRows.length === 0 && (
                      <p className="p-4 text-center text-[13px] text-[#686868]">
                        {availableRows.length === 0
                          ? 'No memberships available to link (all may already be assigned).'
                          : 'No memberships match your search.'}
                      </p>
                    )}
                    {!listLoading &&
                      !listError &&
                      filteredRows.map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => setSelectedId(row.id)}
                          className={`flex w-full flex-col items-start gap-0.5 border-b border-[#efeff3] px-3 py-3 text-left text-[13px] last:border-b-0 hover:bg-[#f1f1f3] ${selectedId === row.id ? 'bg-[#ecfdf5]' : ''
                            }`}
                        >
                          <span className="font-medium text-[#1e1e1e]">{row.name}</span>
                          <span className="text-[#686868]">
                            ID {row.id}
                            {row.userId ? ` · ${row.userId}` : ''}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="flex gap-3 p-4 border-t border-[#EFEFF3]">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isLinking}
                    className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLink()}
                    disabled={selectedId == null || isLinking}
                    className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isLinking ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        Linking…
                      </>
                    ) : (
                      'Link membership'
                    )}
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default LinkOrganizationMembershipModal;
