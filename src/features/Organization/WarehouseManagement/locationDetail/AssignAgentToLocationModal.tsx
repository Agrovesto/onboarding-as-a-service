import { Dialog, Transition } from '@headlessui/react';
import { Loader2, Search, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { assignAgentLocation, getAgents, reassignPrimaryAgent } from '@/services/organization';
import type { GetAgentsResponse } from '@/services/organization/type';

type AgentListRow = GetAgentsResponse['data'][number];

export type AssignAgentToLocationModalIntent = 'assignToLocation' | 'changePrimaryAtLocation';

export interface AssignAgentToLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string;
  /** Warehouse location id (used in assign payload and reassign query `id`). */
  locationId: number;
  /** Called after a successful assign or primary change; use to refetch location details. */
  onSuccess: () => void;
  intent: AssignAgentToLocationModalIntent;
  /**
   * When `intent` is `changePrimaryAtLocation`, the agent row matching this user id (trimmed,
   * case-insensitive) is highlighted and cannot be selected.
   */
  lockedAgentUserId?: string;
  /** Signed-in user id for `reassignPrimaryAgent` (`performedByUserId`). */
  performedByUserId: string;
}

function isAgentRowLockedByUserId(row: AgentListRow, lockedUserId: string | undefined): boolean {
  const locked = lockedUserId?.trim().toLowerCase() ?? '';
  if (locked === '') {
    return false;
  }
  return row.userId.trim().toLowerCase() === locked;
}

/**
 * Modal to pick an organization agent and assign them to a warehouse location, or to change the
 * location's primary agent.
 *
 * @param props - Open state, callbacks, `businessCode`, `locationId`, `intent`, and optional lock.
 * @returns Headless UI dialog; renders nothing when `isOpen` is false (handled by Transition).
 */
const AssignAgentToLocationModal = ({
  isOpen,
  onClose,
  businessCode,
  locationId,
  onSuccess,
  intent,
  lockedAgentUserId,
  performedByUserId,
}: AssignAgentToLocationModalProps) => {
  const [agents, setAgents] = useState<AgentListRow[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAgents = useCallback(async (): Promise<void> => {
    if (!businessCode.trim()) {
      setListError('Business code is required.');
      setAgents([]);
      return;
    }
    setListLoading(true);
    setListError(null);
    try {
      const agentsRes = await getAgents({ businessCode });
      const agentChunk = Array.isArray(agentsRes.data) ? agentsRes.data : [];
      if (agentChunk.length > 0) {
        setAgents(agentChunk);
        setListError(null);
      } else if (!agentsRes.succeeded) {
        setListError(
          agentsRes.message.trim() !== '' ? agentsRes.message : 'Failed to load agents.',
        );
        setAgents([]);
      } else {
        setAgents([]);
      }
    } catch (e) {
      console.error('AssignAgentToLocationModal load failed', e);
      setListError('Failed to load agents.');
      setAgents([]);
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
      setSelectedAgentId(null);
      setListError(null);
    }
  }, [isOpen]);

  const filteredAgents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter((row) => {
      const hay = [row.name, String(row.agentId), row.userId].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [agents, searchTerm]);

  const selectedRow = useMemo(
    () => agents.find((a) => a.agentId === selectedAgentId) ?? null,
    [agents, selectedAgentId],
  );

  const selectedRowIsLocked = useMemo(
    () =>
      selectedRow != null &&
      intent === 'changePrimaryAtLocation' &&
      isAgentRowLockedByUserId(selectedRow, lockedAgentUserId),
    [intent, lockedAgentUserId, selectedRow],
  );

  const dialogCopy = useMemo(() => {
    if (intent === 'changePrimaryAtLocation') {
      return {
        title: 'Change primary agent',
        description:
          'Search for an agent, then select the new primary for this warehouse location. The current primary cannot be re-selected.',
        submitIdle: 'Change primary',
        submitBusy: 'Updating…',
        successFallback: 'Primary agent updated for this location.',
      };
    }
    return {
      title: 'Assign agent',
      description: 'Search for an agent, then assign them to this warehouse location.',
      submitIdle: 'Assign agent',
      submitBusy: 'Assigning…',
      successFallback: 'Agent assigned to this location.',
    };
  }, [intent]);

  const handleSubmit = async (): Promise<void> => {
    if (selectedAgentId == null || selectedRow == null) {
      toast.error('Please select an agent.');
      return;
    }
    if (selectedRowIsLocked) {
      toast.error('Choose a different agent than the current primary.');
      return;
    }
    if (intent === 'changePrimaryAtLocation') {
      const actor = performedByUserId.trim();
      if (actor === '') {
        toast.error('Your session is missing a user id. Sign in again, then retry.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (intent === 'assignToLocation') {
        const result = await assignAgentLocation(
          { businessCode, userId: selectedRow.userId.trim() },
          { locationId },
        );
        if (!result.succeeded) {
          toast.error(result.message.trim() !== '' ? result.message : 'Assignment failed.');
          return;
        }
        toast.success(
          result.message.trim() !== '' ? result.message : dialogCopy.successFallback,
        );
      } else {
        const result = await reassignPrimaryAgent(
          { businessCode, id: locationId },
          {
            newPrimaryAgentUserId: String(selectedRow.agentId),
          },
        );
        if (!result.succeeded) {
          toast.error(
            result.message.trim() !== '' ? result.message : 'Could not change primary agent.',
          );
          return;
        }
        toast.success(
          result.message.trim() !== '' ? result.message : dialogCopy.successFallback,
        );
      }
      onClose();
      onSuccess();
    } catch (e) {
      const label = intent === 'assignToLocation' ? 'assignAgentLocation' : 'reassignPrimaryAgent';
      console.error(`${label} failed`, e);
      const msg =
        e &&
        typeof e === 'object' &&
        'response' in e &&
        (e as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(typeof msg === 'string' ? msg : 'Request failed. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit =
    selectedAgentId != null &&
    selectedRow != null &&
    !selectedRowIsLocked &&
    !isSubmitting &&
    (intent === 'assignToLocation' || performedByUserId.trim() !== '');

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
          <div className="fixed inset-0 bg-black/40" />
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
                  className="absolute right-4 top-4 text-[#686868] transition-colors hover:text-[#1e1e1e]"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="px-4 pb-2 pt-6">
                  <Dialog.Title
                    as="h3"
                    className="mb-2 text-center text-[20px] font-semibold text-[#1e1e1e]"
                  >
                    {dialogCopy.title}
                  </Dialog.Title>
                  <p className="mb-4 text-center text-[15px] text-[#686868]">
                    {dialogCopy.description}
                  </p>
                </div>

                <div className="space-y-3 border-t border-[#e4e4e6] bg-[#fcfcfc] p-4">
                  <label className="block text-[14px] text-[#686868]" htmlFor="warehouse-assign-agent-search">
                    Search agents
                  </label>
                  <div className="relative">
                    <input
                      id="warehouse-assign-agent-search"
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full rounded-[12px] border border-[#e4e4e6] bg-white py-2 pl-9 pr-4 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                      placeholder="Search by name, id, or user id…"
                      autoComplete="off"
                    />
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9b9b9]" />
                  </div>

                  <div className="max-h-56 overflow-auto rounded-[12px] border border-[#e4e4e6] bg-white">
                    {listLoading && (
                      <div className="flex items-center justify-center gap-2 p-6 text-[13px] text-[#686868]">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Loading agents…
                      </div>
                    )}
                    {!listLoading && listError && (
                      <p className="p-4 text-center text-[13px] text-[#D14343]">{listError}</p>
                    )}
                    {!listLoading && !listError && filteredAgents.length === 0 && (
                      <p className="p-4 text-center text-[13px] text-[#686868]">
                        {agents.length === 0
                          ? 'No agents available.'
                          : 'No agents match your search.'}
                      </p>
                    )}
                    {!listLoading &&
                      !listError &&
                      filteredAgents.map((row) => {
                        const locked =
                          intent === 'changePrimaryAtLocation' &&
                          isAgentRowLockedByUserId(row, lockedAgentUserId);
                        const selected = selectedAgentId === row.agentId;
                        if (locked) {
                          return (
                            <div
                              key={row.agentId}
                              role="listitem"
                              aria-disabled
                              className="flex cursor-not-allowed flex-col items-start gap-0.5 border-b border-[#efeff3] bg-[#fef3c7]/90 px-3 py-3 text-left text-[13px] last:border-b-0"
                            >
                              <span className="font-medium text-[#92400e]">{row.name}</span>
                              <span className="text-[#78716c]">
                                ID {row.agentId}
                                {row.userId ? ` · ${row.userId}` : ''}
                              </span>
                              <span className="mt-1 text-[12px] font-medium text-[#b45309]">
                                Current primary agent
                              </span>
                            </div>
                          );
                        }
                        return (
                          <button
                            key={row.agentId}
                            type="button"
                            onClick={() => setSelectedAgentId(row.agentId)}
                            className={`flex w-full flex-col items-start gap-0.5 border-b border-[#efeff3] px-3 py-3 text-left text-[13px] last:border-b-0 hover:bg-[#f1f1f3] ${selected ? 'bg-[#ecfdf5]' : ''
                              }`}
                          >
                            <span className="font-medium text-[#1e1e1e]">{row.name}</span>
                            <span className="text-[#686868]">
                              ID {row.agentId}
                              {row.userId ? ` · ${row.userId}` : ''}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="flex gap-3 border-t border-[#efeff3] p-4">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="flex-1 rounded-[16px] border border-[#e4e4e6] bg-white px-4 py-[10px] text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#f1f1f3] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={!canSubmit}
                    className="flex flex-1 items-center justify-center gap-2 rounded-[16px] bg-[#059669] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {dialogCopy.submitBusy}
                      </>
                    ) : (
                      dialogCopy.submitIdle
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

export default AssignAgentToLocationModal;
