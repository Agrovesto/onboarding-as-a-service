import { Dialog, Transition } from '@headlessui/react';
import { Search, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import {
  getAgents,
  OrganizationAssignAgentToFarmer,
  OrganizationChangeFarmerAgents,
} from '@/services/organization';
import type { GetAgentsResponse } from '@/services/organization/type';

type OrganizationAgentListRow = GetAgentsResponse['data'][number];

export type OrganizationFarmerAgentModalMode = 'assign' | 'change';

interface SelectOrganizationFarmerAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string | null;
  farmerUserId: string;
  mode: OrganizationFarmerAgentModalMode;
  /** Agent numeric ids that cannot be selected (e.g. already assigned, or all except the one being replaced). */
  excludeAgentIds: number[];
  onSuccess?: () => void | Promise<void>;
}

const SelectOrganizationFarmerAgentModal = ({
  isOpen,
  onClose,
  businessCode,
  farmerUserId,
  mode,
  excludeAgentIds,
  onSuccess,
}: SelectOrganizationFarmerAgentModalProps) => {
  const [rows, setRows] = useState<OrganizationAgentListRow[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(false);
  const [listError, setListError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedAgentIds, setSelectedAgentIds] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const excludeSet = useMemo(
    () => new Set(excludeAgentIds.filter((id) => Number.isFinite(id))),
    [excludeAgentIds],
  );

  const loadAgents = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setListError('Business code is required.');
      setRows([]);
      return;
    }
    setListLoading(true);
    setListError(null);
    try {
      const response = await getAgents({ businessCode });
      const chunk = Array.isArray(response.data) ? response.data : [];
      // Some environments return succeeded=false while still returning valid data.
      // Prefer rendering returned rows whenever present.
      if (chunk.length > 0) {
        setRows(chunk);
        setListError(null);
        return;
      }
      if (!response.succeeded) {
        setListError(response.message ?? 'Failed to load agents.');
        setRows([]);
        return;
      }
      setRows([]);
    } catch (error: unknown) {
      console.error('getAgents failed', error);
      setListError('Failed to load agents.');
      setRows([]);
    } finally {
      setListLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    if (!isOpen) return;
    void loadAgents();
  }, [isOpen, loadAgents]);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setSelectedAgentIds([]);
      setListError(null);
    }
  }, [isOpen]);

  const toggleAgentSelection = (agentId: number): void => {
    setSelectedAgentIds((current) =>
      current.includes(agentId)
        ? current.filter((id) => id !== agentId)
        : [...current, agentId],
    );
  };

  const selectableRows = useMemo(
    () => rows.filter((row) => !excludeSet.has(row.agentId)),
    [rows, excludeSet],
  );

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return selectableRows;
    return selectableRows.filter((row) => {
      const hay = [row.name, String(row.agentId), row.userId].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [selectableRows, searchTerm]);

  const handleSubmit = async (): Promise<void> => {
    if (selectedAgentIds.length === 0) {
      toast.error('Please select at least one agent.');
      return;
    }
    if (!businessCode || !farmerUserId) {
      toast.error('Missing business or farmer information.');
      return;
    }

    setIsSubmitting(true);
    try {
      const agentIds = selectedAgentIds;
      const result =
        mode === 'assign'
          ? await OrganizationAssignAgentToFarmer({
            businessCode,
            farmerUserId,
            agentIds,
          })
          : await OrganizationChangeFarmerAgents({
            businessCode,
            farmerUserId,
            agentIds,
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
      console.error('Organization agent assign/change failed', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const message = axiosError.response?.data?.message;
      toast.error(message ?? 'Request failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = mode === 'assign' ? 'Assign agent' : 'Change agent';
  const submitLabel = mode === 'assign' ? 'Assign' : 'Save';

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

                <div className="px-4 pt-6 pb-2">
                  <Dialog.Title as="h3" className="text-[#1e1e1e] text-[20px] font-semibold text-center mb-2">
                    {title}
                  </Dialog.Title>
                  <p className="text-[#686868] text-[15px] text-center mb-4">
                    {mode === 'assign'
                      ? 'Choose one or more agents to link to this farmer.'
                      : 'Choose one or more agents for this farmer.'}
                  </p>
                  {selectedAgentIds.length > 0 ? (
                    <p className="text-center text-[13px] text-[#059669]">
                      {selectedAgentIds.length} agent{selectedAgentIds.length === 1 ? '' : 's'} selected
                    </p>
                  ) : null}
                </div>

                <div className="border-t border-[#e4e4e6] bg-[#fcfcfc] p-4 space-y-3">
                  <label className="block text-[#686868] text-[14px]" htmlFor="org-agent-search">
                    Search by name, id, or user id
                  </label>
                  <div className="relative">
                    <input
                      id="org-agent-search"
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
                      <p className="p-4 text-center text-[13px] text-[#686868]">Loading agents…</p>
                    )}
                    {!listLoading && listError && (
                      <p className="p-4 text-center text-[13px] text-[#D14343]">{listError}</p>
                    )}
                    {!listLoading && !listError && filteredRows.length === 0 && (
                      <p className="p-4 text-center text-[13px] text-[#686868]">
                        {selectableRows.length === 0
                          ? 'No agents available to select.'
                          : 'No agents match your search.'}
                      </p>
                    )}
                    {!listLoading &&
                      !listError &&
                      filteredRows.map((row) => {
                        const isSelected = selectedAgentIds.includes(row.agentId);
                        return (
                        <button
                          key={row.agentId}
                          type="button"
                          onClick={() => toggleAgentSelection(row.agentId)}
                          className={`flex w-full items-start gap-3 border-b border-[#efeff3] px-3 py-3 text-left text-[13px] last:border-b-0 hover:bg-[#f1f1f3] ${
                            isSelected ? 'bg-[#ecfdf5]' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleAgentSelection(row.agentId)}
                            onClick={(event) => event.stopPropagation()}
                            className="mt-1 h-4 w-4 rounded border-[#e4e4e6] text-[#059669] focus:ring-[#059669]"
                            aria-label={`Select ${row.name}`}
                          />
                          <span className="flex flex-col items-start gap-0.5">
                            <span className="font-medium text-[#1e1e1e]">{row.name}</span>
                            <span className="text-[#686868]">
                              ID {row.agentId}
                              {row.userId ? ` · ${row.userId}` : ''}
                            </span>
                          </span>
                        </button>
                        );
                      })}
                  </div>
                </div>

                <div className="flex gap-3 p-4 border-t border-[#EFEFF3]">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={selectedAgentIds.length === 0 || isSubmitting}
                    className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        Saving…
                      </>
                    ) : (
                      submitLabel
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

export default SelectOrganizationFarmerAgentModal;
