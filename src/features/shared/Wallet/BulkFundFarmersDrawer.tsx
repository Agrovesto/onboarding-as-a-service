/* eslint-disable @typescript-eslint/no-unnecessary-condition */

import { ChevronDown, Lock, Pencil, Search, Wallet2, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';


import { Payment1Icon, TruckIcon, UserGroup02Icon, Money02Icon, WalletCardsIcon, Wallet02Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import TablePagination from '@/components/ui/TablePagination';
import { AgentWalletListItem } from '@/services/agent/type';

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

export interface AgentAllocationItem {
    id: number;
    agentName: string;
    location: string;
    farmersCount: number;
    projectType: string;
    avatarUrl?: string;
}

interface FetchEligibleAgentsPayload {
    projectTypes: string[];
    search: string;
}

interface FetchEligibleAgentsResponse {
    items: AgentAllocationItem[];
    totalEligibleFarmers: number;
}

interface InitiateBulkDisbursementPayload {
    sourceWalletCode: number | string;
    agentAllocations: Array<{ agentId: number; amountPerFarmer: number }>;
    projectTypes: string[];
}

interface InitiateBulkDisbursementResponse {
    reference: string;
    totalAmount: number;
    totalFarmers: number;
}

interface ConfirmBulkDisbursementPayload {
    reference: string;
    sourceWalletCode: number | string;
    pin: string;
}

interface ConfirmBulkDisbursementResponse {
    updatedSourceBalance: number;
    referenceId: string;
}

type AmountType = 'same' | 'individual';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ */
/*  Mock API                                                          */
/* ------------------------------------------------------------------ */

const mockBulkFundFarmersApis = {
    fetchEligibleAgents: async (
        payload: FetchEligibleAgentsPayload,
    ): Promise<FetchEligibleAgentsResponse> => {
        await wait(400);
        const query = payload.search.trim().toLowerCase();
        const items = DUMMY_AGENTS.filter((a) => {
            const matchesProject =
                payload.projectTypes.length === 0 || payload.projectTypes.includes(a.projectType);
            const matchesSearch =
                !query || a.agentName.toLowerCase().includes(query) || a.location.toLowerCase().includes(query);
            return matchesProject && matchesSearch;
        });
        return {
            items,
            totalEligibleFarmers: DUMMY_AGENTS.reduce((sum, a) => sum + a.farmersCount, 0),
        };
    },

    initiate: async (
        payload: InitiateBulkDisbursementPayload,
    ): Promise<InitiateBulkDisbursementResponse> => {
        await wait(600);
        let totalAmount = 0;
        let totalFarmers = 0;

        payload.agentAllocations.forEach((alloc) => {
            const agent = DUMMY_AGENTS.find((a) => a.id === alloc.agentId);
            if (agent) {
                totalFarmers += agent.farmersCount;
                totalAmount += alloc.amountPerFarmer * agent.farmersCount;
            }
        });

        return {
            reference: `BFD-${Date.now()}`,
            totalAmount,
            totalFarmers,
        };
    },

    confirm: async (
        payload: ConfirmBulkDisbursementPayload,
    ): Promise<ConfirmBulkDisbursementResponse> => {
        await wait(800);
        return {
            updatedSourceBalance: 0,
            referenceId: `BFDX ${payload.reference.slice(-8)}`,
        };
    },
};

export const DUMMY_AGENTS: AgentAllocationItem[] = [
    { id: 1, agentName: 'Oliver Bennett', location: 'Kaduna South', farmersCount: 489, projectType: 'Rice Farming' },
    { id: 2, agentName: 'Gabriel Martinez', location: 'Kaduna South', farmersCount: 104, projectType: 'Cassava Farming' },
    { id: 3, agentName: 'Lucas Davis', location: 'Kaduna South', farmersCount: 104, projectType: 'Poultry' },
    { id: 4, agentName: 'Jackson Lee', location: 'Kaduna South', farmersCount: 104, projectType: 'Rice Farming' },
    { id: 5, agentName: 'Caleb Wilson', location: 'Kaduna South', farmersCount: 104, projectType: 'Cassava Farming' },
    { id: 6, agentName: 'Mason Davis', location: 'Plateau North', farmersCount: 118, projectType: 'Poultry' },
];

const PAGE_SIZE = 5;

const formatCurrency = (value: number): string =>
    `₦${value.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

interface BulkFundFarmersDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    wallets: AgentWalletListItem[];
}

interface StatCardProps {
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string; color?: string; width?: number; height?: number }>;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon }) => (
    <div className="flex flex-col justify-between rounded-[16px] border border-[#e4e4e6] bg-white p-4 shadow-sm transition-all">
        <div>
            {/* Circular Light-Teal Badge */}
            <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF3F6]">
                <Icon className="h-4 w-4 text-[#2E5A6B]" width={16} height={16} color="#2E5A6B" />
            </div>
            <p className="text-[12px] font-medium leading-tight text-[#686868]">{label}</p>
        </div>
        <p className="mt-3 text-[18px] font-bold text-[#1e1e1e]">{value}</p>
    </div>
);

const BulkFundFarmersDrawer = ({ isOpen, onClose, onSuccess, wallets }: BulkFundFarmersDrawerProps) => {
    const [step, setStep] = useState<1 | 2 | 3>(1);

    // Wallet selection state
    const [selectedWalletId, setSelectedWalletId] = useState<number | string>(wallets[0]?.id ?? '');

    // Keep selected wallet ID updated if wallets prop changes or loads asynchronously
    useEffect(() => {
        if (wallets.length > 0 && (!selectedWalletId || !wallets.some((w) => String(w.id) === String(selectedWalletId)))) {
            setSelectedWalletId(wallets[0].id);
        }
    }, [wallets, selectedWalletId]);

    const sourceWallet = useMemo(() => {
        return wallets.find((w) => String(w.id) === String(selectedWalletId)) || wallets[0];
    }, [wallets, selectedWalletId]);

    // Step 1 states
    const [agents, setAgents] = useState<AgentAllocationItem[]>([]);
    const [totalEligibleFarmers, setTotalEligibleFarmers] = useState(0);
    const [loadingAgents, setLoadingAgents] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedAgentIds, setSelectedAgentIds] = useState<number[]>([]);

    // Amount type configuration
    const [amountType, setAmountType] = useState<AmountType>('same');
    const [globalAmount, setGlobalAmount] = useState('');
    const [individualAmounts, setIndividualAmounts] = useState<Record<number, string>>({});

    const [page, setPage] = useState(1);

    // Step 3 — PIN states
    const [pinDigits, setPinDigits] = useState<string[]>(['', '', '', '']);
    const PIN_SLOT_IDS = ['pin-slot-1', 'pin-slot-2', 'pin-slot-3', 'pin-slot-4'] as const;
    const pinInputRefs = useRef<Array<HTMLInputElement | null>>([]);

    const [submitting, setSubmitting] = useState(false);
    const [transferDetails, setTransferDetails] = useState<InitiateBulkDisbursementResponse | null>(null);

    const reset = useCallback(() => {
        setStep(1);
        setAgents([]);
        setTotalEligibleFarmers(0);
        setSearch('');
        setSelectedAgentIds([]);
        setAmountType('same');
        setGlobalAmount('');
        setIndividualAmounts({});
        setPage(1);
        setPinDigits(['', '', '', '']);
        setSubmitting(false);
        setTransferDetails(null);
    }, []);

    const handleClose = useCallback(() => {
        onClose();
        reset();
    }, [onClose, reset]);

    const loadAgents = useCallback(async () => {
        setLoadingAgents(true);
        try {
            const res = await mockBulkFundFarmersApis.fetchEligibleAgents({ projectTypes: [], search });
            setAgents(res.items);
            setTotalEligibleFarmers(res.totalEligibleFarmers);
            setPage(1);
        } catch (error) {
            console.error('Fetch eligible agents error:', error);
            toast.error('Failed to load eligible farmers. Please try again.');
        } finally {
            setLoadingAgents(false);
        }
    }, [search]);

    useLayoutEffect(() => {
        if (isOpen) {
            reset();
            void loadAgents();
        }
    }, [isOpen]);

    useLayoutEffect(() => {
        if (isOpen) {
            void loadAgents();
        }
    }, [search]);

    // Amount Calculation Logic
    const getAgentAmount = useCallback((agentId: number): number => {
        if (amountType === 'same') {
            return Number(globalAmount.replace(/,/g, '')) || 0;
        }
        return Number((individualAmounts[agentId] ?? '').replace(/,/g, '')) || 0;
    }, [amountType, globalAmount, individualAmounts]);

    const selectedAgents = useMemo(() => {
        return agents.filter((a) => selectedAgentIds.includes(a.id));
    }, [agents, selectedAgentIds]);

    const selectedFarmersCount = useMemo(() => {
        return selectedAgents.reduce((sum, a) => sum + a.farmersCount, 0);
    }, [selectedAgents]);

    const totalDisbursement = useMemo(() => {
        return selectedAgents.reduce((sum, agent) => {
            const amt = getAgentAmount(agent.id);
            return sum + amt * agent.farmersCount;
        }, 0);
    }, [selectedAgents, getAgentAmount]);

    const totalPages = Math.max(1, Math.ceil(agents.length / PAGE_SIZE));
    const pagedAgents = agents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const toggleAgent = (id: number) => {
        setSelectedAgentIds((prev) => (prev.includes(id) ? prev.filter((aid) => aid !== id) : [...prev, id]));
    };

    const toggleSelectAll = () => {
        if (selectedAgentIds.length === agents.length) {
            setSelectedAgentIds([]);
        } else {
            setSelectedAgentIds(agents.map((a) => a.id));
        }
    };

    const handleIndividualAmountChange = (agentId: number, value: string) => {
        // 1. Remove anything that isn't a digit or period
        const cleanVal = value.replace(/[^0-9.]/g, '');

        // 2. Prevent multiple decimal points (keeps only the first one)
        const parts = cleanVal.split('.');
        const formattedVal = parts.length > 1 
            ? `${parts[0]}.${parts.slice(1).join('')}` 
            : cleanVal;

        setIndividualAmounts((prev) => ({ ...prev, [agentId]: formattedVal }));
    };

    const canContinueStep1 = useMemo(() => {
        if (selectedAgentIds.length === 0) return false;
        if (amountType === 'same') {
            return (Number(globalAmount.replace(/,/g, '')) || 0) > 0;
        }
        return selectedAgentIds.every((id) => (Number((individualAmounts[id] ?? '').replace(/,/g, '')) || 0) > 0);
    }, [selectedAgentIds, amountType, globalAmount, individualAmounts]);

    const canConfirmPin = pinDigits.every((d) => d !== '');

    const handleContinueToReview = async () => {
        if (!sourceWallet) return;
        setSubmitting(true);
        try {
            const allocations = selectedAgentIds.map((id) => ({
                agentId: id,
                amountPerFarmer: getAgentAmount(id),
            }));

            const res = await mockBulkFundFarmersApis.initiate({
                sourceWalletCode: sourceWallet.id,
                agentAllocations: allocations,
                projectTypes: [],
            });
            setTransferDetails(res);
            setStep(2);
        } catch (error) {
            console.error('Initiate bulk disbursement error:', error);
            toast.error('Failed to prepare the disbursement. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handlePinChange = (index: number, value: string) => {
        const digit = value.replace(/[^0-9]/g, '').slice(-1);
        setPinDigits((prev) => {
            const next = [...prev];
            next[index] = digit;
            return next;
        });
        if (digit && index < pinDigits.length - 1) {
            pinInputRefs.current[index + 1]?.focus();
        }
    };

    const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
            pinInputRefs.current[index - 1]?.focus();
        }
    };

    const handleConfirmTransfer = async () => {
        if (!transferDetails || !sourceWallet) return;
        setSubmitting(true);
        try {
            const res = await mockBulkFundFarmersApis.confirm({
                reference: transferDetails.reference,
                sourceWalletCode: sourceWallet.id,
                pin: pinDigits.join(''),
            });
            res.updatedSourceBalance = (sourceWallet.walletBalance ?? 0) - transferDetails.totalAmount;

            reset();
            onClose();
            onSuccess();

            toast.success(
                (t) => (
                    <div className="flex items-start gap-3">
                        <div className="flex-1">
                            <p className="text-[13px] font-semibold text-[#1e1e1e]">Funds Sent Successfully</p>
                            <p className="mt-0.5 text-[12px] text-[#686868]">
                                Your funds have been successfully disbursed to the selected farmers.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => toast.dismiss(t.id)}
                            aria-label="Dismiss"
                            className="shrink-0 text-[#686868]"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                ),
                { duration: 5000, style: { maxWidth: '380px' } },
            );
        } catch (error) {
            console.error('Confirm bulk disbursement error:', error);
            toast.error('Failed to send funds. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Drawer isOpen={isOpen} onClose={handleClose} maxWidth="max-w-[700px]" floatingCloseBtn={true}>
            <div className="p-4 sm:p-6">
                {step === 1 && (
                    <>
                        {/* Header */}
                        <div className="-m-6 p-6 mb-6 flex items-center justify-between border-b border-[#efeff3] pb-4">
                            <div>
                                <h2 className="text-[18px] font-bold text-[#1e1e1e]">Bulk Fund Disbursement</h2>
                                <p className="mt-0.5 text-[12px] text-[#686868]">
                                    Choose one or more farmers and specify their amounts. The total will be disbursed from your organization's wallet to theirs.
                                </p>
                            </div>
                        </div>

                        <div className="p-6 -m-6 bg-[#FCFCFC]">
                            {/* Wallet Selection Dropdown */}
                            {wallets.length > 0 && (
                                <div className="mb-4">
                                    <label htmlFor='sourceWallet' className="mb-1.5 block text-[12px] font-medium text-[#686868]">Select Source Wallet</label>
                                    <div className="relative">
                                        <select
                                            id='sourceWallet'
                                            value={selectedWalletId}
                                            onChange={(e) => setSelectedWalletId(e.target.value)}
                                            className="w-full appearance-none rounded-[12px] border border-[#e4e4e6] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                        >
                                            {wallets.map((w) => (
                                                <option key={w.id} value={w.id}>
                                                    {w.providerName || `Wallet #${w.id}`} ({formatCurrency(w.walletBalance ?? 0)})
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                                    </div>
                                </div>
                            )}
                            {/* Top Stats Cards */}
                            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <StatCard label="Available Wallet Balance" value={formatCurrency(sourceWallet?.walletBalance ?? 0)} icon={Wallet2} />
                                <StatCard label="Total Disbursement" value={formatCurrency(totalDisbursement)} icon={Payment1Icon} />
                                <StatCard label="Selected Farmers" value={selectedFarmersCount.toLocaleString()} icon={TruckIcon} />
                                <StatCard label="Total Eligible Farmers" value={totalEligibleFarmers.toLocaleString()} icon={TruckIcon} />
                            </div>

                            {/* Configuration Controls (Amount Type & Main Amount) */}
                            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1.5 block text-[12px] font-medium text-[#686868]">Amount Type</label>
                                    <div className="relative">
                                        <select
                                            value={amountType}
                                            onChange={(e) => setAmountType(e.target.value as AmountType)}
                                            className="w-full appearance-none rounded-[12px] border border-[#e4e4e6] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                        >
                                            <option value="same">Same Amount</option>
                                            <option value="individual">Individual Amounts</option>
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-[12px] font-medium text-[#686868]">
                                        {amountType === 'same' ? 'Amount (per farmer)' : 'Amount (disabled for individual)'}
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        disabled={amountType === 'individual'}
                                        value={globalAmount}
                                        onChange={(e) => setGlobalAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                                        placeholder="Enter amount"
                                        className="w-full rounded-[12px] border border-[#e4e4e6] bg-white px-3.5 py-2.5 text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669] disabled:bg-[#f9f9fb] disabled:text-[#a0a0a0]"
                                    />
                                </div>
                            </div>

                            {/* Recipient List Section */}
                            <div className="rounded-[16px] border border-[#efeff3] bg-white p-4 shadow-sm">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-[13px] font-bold text-[#1e1e1e]">Recipient List</span>
                                    <div className="relative w-64">
                                        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#686868]" />
                                        <input
                                            type="text"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Search"
                                            className="w-full rounded-[10px] border border-[#e4e4e6] py-1.5 pl-8 pr-3 text-[12px] text-[#1e1e1e] outline-none focus:border-[#059669]"
                                        />
                                    </div>
                                </div>

                                <div className="overflow-hidden rounded-[12px] ">
                                    <table className="w-full text-left text-[12px] border-separate border-spacing-0">
                                        <thead className="bg-[#FAFAFA] text-[12px] font-medium text-[#686868]">
                                            <tr>
                                                <th className="w-10 py-3 pl-4 pr-3 border-y border-l border-[#E4E4E6] rounded-l-xl">
                                                    <input
                                                        type="checkbox"
                                                        checked={agents.length > 0 && selectedAgentIds.length === agents.length}
                                                        onChange={toggleSelectAll}
                                                        className="h-4 w-4 rounded border-[#e4e4e6] accent-[#059669]"
                                                    />
                                                </th>
                                                <th className="py-3 pr-4 border-y border-[#E4E4E6] text-left">S/n</th>
                                                <th className="py-3 pr-4 border-y border-[#E4E4E6] text-left">Agent</th>
                                                <th className="py-3 pr-4 border-y border-[#E4E4E6] text-left">Location</th>
                                                <th className="py-3 pr-4 border-y border-[#E4E4E6] text-left">Farmers</th>
                                                <th className="py-3 pr-4 border-y border-r border-[#E4E4E6] rounded-r-xl text-right">
                                                    Amount to Send
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#efeff3]">
                                            {loadingAgents ? (
                                                <tr>
                                                    <td colSpan={6} className="px-3 py-6 text-center text-[#686868]">
                                                        Loading farmers list…
                                                    </td>
                                                </tr>
                                            ) : (
                                                pagedAgents.map((agent, idx) => {
                                                    const checked = selectedAgentIds.includes(agent.id);
                                                    const currentAmt = getAgentAmount(agent.id);
                                                    let inputValue = '';
                                                    if (amountType === 'same') {
                                                        inputValue = currentAmt ? currentAmt.toString() : '';
                                                    } else {
                                                        inputValue = individualAmounts[agent.id] ?? '';
                                                    }
                                                        
                                                    return (
                                                        <tr
                                                            key={agent.id}
                                                            className={`hover:bg-[#FAFAFA] ${checked ? 'bg-[#F5FFFC]' : 'bg-white'}`}
                                                        >
                                                            <td className="px-3 py-2.5">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={checked}
                                                                    onChange={() => toggleAgent(agent.id)}
                                                                    className="h-4 w-4 rounded border-[#e4e4e6] accent-[#059669]"
                                                                />
                                                            </td>
                                                            <td className="px-2 py-2.5 text-[#686868]">
                                                                {(page - 1) * PAGE_SIZE + idx + 1}
                                                            </td>
                                                            <td className="px-2 py-2.5 font-medium text-[#1e1e1e]">
                                                                {agent.agentName}
                                                            </td>
                                                            <td className="px-2 py-2.5 text-[#686868]">{agent.location}</td>
                                                            <td className="px-2 py-2.5 text-[#686868]">{agent.farmersCount}</td>
                                                            <td className="px-3 py-1.5 text-right">
                                                                <input
                                                                    type="text"
                                                                    inputMode="decimal"
                                                                    disabled={amountType === 'same'}
                                                                    value={inputValue}
                                                                    onChange={(e) => handleIndividualAmountChange(agent.id, e.target.value)}
                                                                    placeholder="Enter amount"
                                                                    className="w-28 rounded-[8px] border border-[#e4e4e6] px-2.5 py-1 text-right text-[12px] text-[#1e1e1e] outline-none focus:border-[#059669] disabled:bg-[#f9f9fb] disabled:text-[#686868]"
                                                                />
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                            {!loadingAgents && pagedAgents.length === 0 && (
                                                <tr>
                                                    <td colSpan={6} className="px-3 py-6 text-center text-[#686868]">
                                                        No agents match your criteria.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>

                                    {/* Pagination */}
                                    {!loadingAgents && agents.length > 0 && (
                                        <div className=" px-3 py-3">
                                            <TablePagination
                                                pageNumber={page}
                                                totalPages={totalPages}
                                                onPageChange={(p) => setPage(p)}
                                                variant="numbered"
                                                disabled={loadingAgents}
                                                hideWhenSinglePage={false}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>


                        {/* Action Buttons */}
                        <div className="mt-6 flex justify-end gap-3 py-4">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="rounded-[12px] border border-[#e4e4e6] px-5 py-2.5 text-[13px] font-medium text-[#686868] hover:bg-[#f9f9fb]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleContinueToReview()}
                                disabled={!canContinueStep1 || submitting}
                                className="rounded-[12px] bg-[#059669] px-6 py-2.5 text-[13px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                            >
                                {submitting ? 'Preparing…' : 'Continue'}
                            </button>
                        </div>
                    </>
                )}

                {step === 2 && transferDetails && (
                    <>
                        {/* Header */}
                        <div className="mb-6 flex items-center justify-between border-b border-[#efeff3] pb-4">
                            <div>
                                <h2 className="text-[18px] font-bold text-[#1e1e1e]">Review Fund Disbursement</h2>
                                <p className="mt-0.5 text-[12px] text-[#686868]">
                                    Confirm the farmers and amounts before completing this transaction.
                                </p>
                            </div>
                        </div>

                        <div className="p-6 -m-6 bg-[#FCFCFC]">
                            <p className="mb-2 text-[12px] text-[#686868]">
                                Transaction Summary
                            </p>

                            {/* Stats Cards */}
                            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <StatCard label="Selected Farmers" value={selectedFarmersCount.toLocaleString()} icon={UserGroup02Icon} />
                                <StatCard label="Total Amount" value={formatCurrency(transferDetails.totalAmount)} icon={Money02Icon} />
                                <StatCard label="Wallet Balance" value={formatCurrency(sourceWallet?.walletBalance ?? 0)} icon={Wallet02Icon} />
                                <StatCard
                                    label="Remaining Balance"
                                    value={formatCurrency((sourceWallet?.walletBalance ?? 0) - transferDetails.totalAmount)}
                                    icon={WalletCardsIcon}
                                />
                            </div>

                            {/* Recipients Table */}
                            <div className="rounded-[16px] border border-[#efeff3] bg-white p-4 shadow-sm">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-[13px] font-bold text-[#1e1e1e]">Recipient List</span>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="flex items-center gap-1 text-[12px] font-medium text-[#059669]"
                                    >
                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                    </button>
                                </div>
                                <div className="overflow-hidden rounded-[12px]">
                                    <table className="w-full text-left text-[12px] border-separate border-spacing-0">
                                        <thead className="bg-[#FAFAFA] text-[12px] font-medium text-[#686868]">
                                            <tr>
                                                <th className="py-3 pl-4 pr-3 border-y border-l border-[#E4E4E6] rounded-l-xl text-left">
                                                    S/n
                                                </th>
                                                <th className="py-3 pr-4 border-y border-[#E4E4E6] text-left">
                                                    Farmers
                                                </th>
                                                <th className="py-3 pr-4 border-y border-r border-[#E4E4E6] rounded-r-xl text-right">
                                                    Amount
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#efeff3]">
                                            {selectedAgents.map((agent, idx) => (
                                                <tr key={agent.id} className="bg-white hover:bg-[#FAFAFA]">
                                                    <td className="px-4 py-2.5 text-[#686868]">{idx + 1}</td>
                                                    <td className="px-2 py-2.5 font-medium text-[#1e1e1e]">
                                                        {agent.agentName}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right font-semibold text-[#1e1e1e]">
                                                        {formatCurrency(getAgentAmount(agent.id) * agent.farmersCount)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-6 flex justify-end gap-3 py-4">
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                className="rounded-[12px] border border-[#e4e4e6] px-5 py-2.5 text-[13px] font-medium text-[#686868] hover:bg-[#f9f9fb]"
                            >
                                Back
                            </button>
                            <button
                                type="button"
                                onClick={() => setStep(3)}
                                className="rounded-[12px] bg-[#059669] px-6 py-2.5 text-[13px] font-semibold text-white hover:bg-[#047857]"
                            >
                                Confirm & Send Funds
                            </button>
                        </div>
                    </>
                )}

                {step === 3 && transferDetails && (
                    <div className="mx-auto max-w-sm py-8 text-center">
                        <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2 w-fit mx-auto">
                            <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                <Lock className="w-6 h-6 text-[#059669]" />
                            </div>
                        </div>
                        <h2 className="text-[18px] font-bold text-[#1e1e1e]">Authorize Bulk Transfer</h2>
                        <p className="mt-1 text-[12px] text-[#686868]">
                            Enter your transaction PIN to complete this disbursement.
                        </p>

                        <div className="my-6">
                            <label id="pin-label" className="mb-2 block text-left text-[12px] font-medium text-[#686868]">
                                Enter 4-digit PIN
                            </label>
                            <div className="flex justify-center gap-3" role="group" aria-labelledby="pin-label">
                                {pinDigits.map((digit, index) => (
                                    <input
                                        key={PIN_SLOT_IDS[index]}
                                        ref={(el) => {
                                            pinInputRefs.current[index] = el;
                                        }}
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handlePinChange(index, e.target.value)}
                                        onKeyDown={(e) => handlePinKeyDown(index, e)}
                                        aria-labelledby="pin-label"
                                        aria-label={`PIN digit ${index + 1} of 4`}
                                        className="h-12 w-12 rounded-[12px] border border-[#e4e4e6] text-center text-[18px] font-bold text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="flex-1 rounded-[12px] border border-[#e4e4e6] py-2.5 text-[13px] font-medium text-[#686868] hover:bg-[#f9f9fb]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleConfirmTransfer()}
                                disabled={!canConfirmPin || submitting}
                                className="flex-1 rounded-[12px] bg-[#059669] py-2.5 text-[13px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                            >
                                {submitting ? 'Authorizing…' : 'Authorize Transfer'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Drawer>
    );
};

export default BulkFundFarmersDrawer;