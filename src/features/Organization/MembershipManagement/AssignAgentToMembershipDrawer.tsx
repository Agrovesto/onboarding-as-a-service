/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Drawer from '@/components/ui/Drawer';
import { getAgents } from '@/services/organization';
import type { GetAgentsResponse } from '@/services/organization/type';

interface SelectedAgent {
    agentId: number;
    name: string;
}

interface AssignAgentToMembershipDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    businessCode: string;
    membershipId?: string | number;
}

const AssignAgentToMembershipDrawer = ({
    isOpen,
    onClose,
    onSuccess,
    businessCode,
    membershipId,
}: AssignAgentToMembershipDrawerProps) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingAgents, setIsLoadingAgents] = useState(false);
    const [agentsList, setAgentsList] = useState<GetAgentsResponse['data']>([]);
    const [selectedAgents, setSelectedAgents] = useState<SelectedAgent[]>([]);
    
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const resetForm = useCallback(() => {
        setSelectedAgents([]);
        setSearchTerm('');
        setIsDropdownOpen(false);
        setIsSubmitting(false);
    }, []);

    useEffect(() => {
        if (!isOpen) resetForm();
    }, [isOpen, resetForm]);

    useEffect(() => {
        if (!isOpen || !businessCode) return;

        const fetchAgents = async () => {
            setIsLoadingAgents(true);
            try {
                const response = await getAgents({ businessCode, pageSize: 100 });
                if (response.succeeded && Array.isArray(response.data)) {
                    setAgentsList(response.data);
                }
            } catch (error) {
                console.error('Failed to load agents:', error);
                toast.error('Failed to load agents list.');
            } finally {
                setIsLoadingAgents(false);
            }
        };

        void fetchAgents();
    }, [isOpen, businessCode]);

    const handleToggleAgent = (agent: GetAgentsResponse['data'][number]) => {
        setSelectedAgents((prev) => {
            const exists = prev.some((a) => a.agentId === agent.agentId);
            if (exists) {
                return prev.filter((a) => a.agentId !== agent.agentId);
            }
            return [...prev, { agentId: agent.agentId, name: agent.name }];
        });
    };

    const handleRemoveAgent = (agentId: number) => {
        setSelectedAgents((prev) => prev.filter((a) => a.agentId !== agentId));
    };

    const filteredAgents = agentsList.filter((agent) =>
        agent.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    const handleSubmit = async () => {
        if (selectedAgents.length === 0) {
            toast.error('Please select at least one agent.');
            return;
        }

        setIsSubmitting(true);
        try {
            console.log('TODO: Submit Assign Agents Payload', {
                businessCode,
                membershipId,
                agentIds: selectedAgents.map((a) => a.agentId),
            });

            toast.error('Agents assignment API is not yet implemented. This is a placeholder action.');
            onSuccess();
            onClose();
        } catch (error) {
            toast.error('Failed to assign agents. Please try again.');
            console.error('Failed to assign agents:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Helper to render dropdown list without nested ternaries
    const renderDropdownContent = () => {
        if (isLoadingAgents) {
            return (
                <div className="flex items-center justify-center p-6">
                    <Loader2 className="h-5 w-5 animate-spin text-[#059669]" />
                </div>
            );
        }

        if (filteredAgents.length === 0) {
            return (
                <p className="p-4 text-center text-[13px] text-[#686868]">
                    No agents found
                </p>
            );
        }

        return (
            <div className="py-1">
                {filteredAgents.map((agent) => {
                    const isSelected = selectedAgents.some(
                        (a) => a.agentId === agent.agentId,
                    );
                    return (
                        <div
                            key={agent.agentId}
                            onClick={() => handleToggleAgent(agent)}
                            className="flex cursor-pointer items-center gap-3.5 px-4 py-2.5 hover:bg-[#F9FAFB] transition-colors"
                        >
                            <div
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                                    isSelected
                                        ? 'border-[#059669] bg-[#059669]'
                                        : 'border-[#D0D5DD] bg-white'
                                }`}
                            >
                                {isSelected && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
                            </div>

                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#059669] text-[13px] font-semibold text-white">
                                {agent.name.charAt(0).toUpperCase()}
                            </div>

                            <span className="text-[15px] font-medium text-[#101828]">
                                {agent.name}
                            </span>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <Drawer isOpen={isOpen} onClose={onClose}>
            <div className="flex h-full flex-col px-6 pb-8">
                {/* Header Icon & Title */}
                <div className="mb-6 flex flex-col items-center gap-2 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F4ED] text-[#059669]">
                        <svg
                            className="h-6 w-6"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.8}
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-[20px] font-semibold text-[#1e1e1e]">
                        Assign Agent to Membership
                    </h2>
                    <p className="text-[14px] text-[#686868]">
                        Select from a list of agents to assign to this membership
                    </p>
                </div>

                {/* Form Body */}
                <div className="flex-1 space-y-4 overflow-y-auto">
                    <div className="relative">
                        <label className="mb-1 block text-[13px] font-medium text-[#686868]">
                            Agents
                        </label>
                        <div
                            className="flex w-full cursor-pointer items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px]"
                            onClick={() => setIsDropdownOpen((prev) => !prev)}
                        >
                            <span className="text-[#989898]">{selectedAgents.length > 0 ? `${selectedAgents.length} selected` : 'Select'}</span>
                            <ChevronDown className="h-4 w-4 text-[#686868]" />
                        </div>

                        {/* Dropdown Menu */}
                        {isDropdownOpen && (
                            <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-[16px] border border-[#EAECF0] bg-white shadow-xl">
                                <div className="p-3 pb-2 border-b border-[#F2F4F7]">
                                    <div className="flex items-center gap-2.5 rounded-[12px] border border-[#D0D5DD] px-3.5 py-2.5">
                                        <Search className="h-4 w-4 shrink-0 text-[#667085]" />
                                        <input
                                            type="text"
                                            placeholder="Search"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full bg-transparent text-[14px] text-[#101828] placeholder-[#667085] outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="max-h-56 overflow-y-auto">
                                    {renderDropdownContent()}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Selected Chips Area */}
                    {selectedAgents.length > 0 && (
                        <div className="mt-4">
                            <p className="mb-2 text-[13px] text-[#686868]">
                                Selected agents ({selectedAgents.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {selectedAgents.map((agent) => (
                                    <div
                                        key={agent.agentId}
                                        className="flex items-center gap-1.5 rounded-full border border-[#E4E4E6] bg-white px-3 py-1.5 shadow-sm"
                                    >
                                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#059669] text-[10px] text-white">
                                            {agent.name.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="text-[13px] text-[#1E1E1E]">
                                            {agent.name}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveAgent(agent.agentId)}
                                            className="ml-1 text-[#686868] hover:text-[#1E1E1E]"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="mt-6 flex gap-3 border-t border-[#E4E4E6] pt-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 rounded-[12px] border border-[#E4E4E6] bg-white py-3 text-[14px] font-medium text-[#686868]"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleSubmit()}
                        disabled={isSubmitting || selectedAgents.length === 0}
                        className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:opacity-60"
                    >
                        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        Confirm Assignment
                    </button>
                </div>
            </div>
        </Drawer>
    );
};

export default AssignAgentToMembershipDrawer;