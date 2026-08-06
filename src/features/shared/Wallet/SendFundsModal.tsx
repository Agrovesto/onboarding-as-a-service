/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { ChevronDown, Search, X, Pencil, Send } from 'lucide-react';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Profile_Inactive_Icon } from '@/assets/images';
import Modal from '@/components/ui/modal';
import { AgentWalletListItem } from '@/services/agent/type';



/* ------------------------------------------------------------------ */
/*  Types                                                               */
/* ------------------------------------------------------------------ */

/** A subscriber / farmer that funds can be sent to. */
export interface RecipientListItem {
    id: number;
    name: string;
    avatarUrl?: string;
}

interface InitiateSendFundsPayload {
    sourceWalletCode: number;
    recipientIds: number[];
    amount: number;
    purpose: string;
}

interface InitiateSendFundsResponse {
    reference: string;
    totalAmount: number;
}

interface ConfirmSendFundsPayload {
    reference: string;
    sourceWalletCode: number;
    recipientIds: number[];
    amount: number;
}

interface ConfirmSendFundsResponse {
    updatedSourceBalance: number;
    referenceId: string;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ */
/*  Mock API — swap for the real endpoints once they're ready          */
/* ------------------------------------------------------------------ */

const mockSendFundsApis = {
    initiate: async (payload: InitiateSendFundsPayload): Promise<InitiateSendFundsResponse> => {
        await wait(900);
        return {
            reference: `SF-${Date.now()}`,
            totalAmount: payload.amount * payload.recipientIds.length,
        };
    },

    confirm: async (payload: ConfirmSendFundsPayload): Promise<ConfirmSendFundsResponse> => {
        await wait(1200);
        // The mock has no knowledge of the wallet's real balance, so it
        // returns 0 here — the component overrides this with a value it
        // derives from the wallet already held in memory (see `handleSendFunds`).
        void payload;
        return {
            updatedSourceBalance: 0,
            referenceId: `SFX ${payload.reference.slice(-8)}`,
        };
    },
};

export const DUMMY_RECIPIENTS: RecipientListItem[] = [
    { id: 1, name: 'Oliver Bennett' },
    { id: 2, name: 'Noah Smith' },
    { id: 3, name: 'Liam Carter' },
    { id: 4, name: 'Lucas Brown' },
    { id: 5, name: 'Ethan Johnson' },
    { id: 6, name: 'Mason Davis' },
    { id: 7, name: 'Alex Johnson' },
    { id: 8, name: 'Emily Davis' },
    { id: 9, name: 'Michael Brown' },
    { id: 10, name: 'Sarah Wilson' },
    { id: 11, name: 'David Lee' },
    { id: 12, name: 'Jessica Taylor' },
    { id: 13, name: 'Daniel Martinez' },
];

const formatCurrency = (value: number): string =>
    `₦${value.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ */
/*  Component                                                            */
/* ------------------------------------------------------------------ */

interface SendFundsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    /** Wallets the user can send funds from. */
    wallets: AgentWalletListItem[];
}

const SendFundsModal = ({ isOpen, onClose, onSuccess, wallets,  }: SendFundsModalProps) => {
    const [step, setStep] = useState(1);
    const recipients = DUMMY_RECIPIENTS; //!replace with api call to fetch recipients when endpoint is ready

    // Step 1 — recipients
    const [recipientPanelOpen, setRecipientPanelOpen] = useState(false);
    const [recipientSearch, setRecipientSearch] = useState('');
    const [selectedRecipientIds, setSelectedRecipientIds] = useState<number[]>([]);

    // Step 2 — wallet / amount / purpose
    const [sourceWalletCode, setSourceWalletCode] = useState<number | null>(null);
    const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false);
    const [amount, setAmount] = useState('');
    const [purpose, setPurpose] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [transferDetails, setTransferDetails] = useState<InitiateSendFundsResponse | null>(null);

    const sourceWallet = wallets.find((w) => w.id === sourceWalletCode) ?? null;
    const selectedRecipients = recipients.filter((r) => selectedRecipientIds.includes(r.id));
    const amountNumber = Number(amount.replace(/,/g, '')) || 0;
    const totalAmount = amountNumber * selectedRecipientIds.length;
    
    const filteredRecipients = useMemo(() => {
        const query = recipientSearch.trim().toLowerCase();
        if (!query) return recipients;
        return recipients.filter((r) => r.name.toLowerCase().includes(query));
    }, [recipients, recipientSearch]);

    const reset = useCallback(() => {
        setStep(1);
        setRecipientPanelOpen(false);
        setRecipientSearch('');
        setSelectedRecipientIds([]);
        setSourceWalletCode(null);
        setSourceDropdownOpen(false);
        setAmount('');
        setPurpose('');
        setSubmitting(false);
        setTransferDetails(null);
    }, []);

    const handleClose = useCallback(() => {
        onClose();
        reset();
    }, [onClose, reset]);

    useLayoutEffect(() => {
        if (isOpen) {
            reset();
        }
    }, [isOpen, reset]);

    const toggleRecipient = (id: number) => {
        setSelectedRecipientIds((prev) =>
            prev.includes(id) ? prev.filter((rid) => rid !== id) : [...prev, id],
        );
    };

    const removeRecipient = (id: number) => {
        setSelectedRecipientIds((prev) => prev.filter((rid) => rid !== id));
    };

    const canContinueStep1 = selectedRecipientIds.length > 0;
    const canContinueStep2 = !!sourceWalletCode && amountNumber > 0 && purpose.trim().length > 0;

    const handleContinueToStep2 = () => {
        setRecipientPanelOpen(false);
        setStep(2);
    };

    const handleContinueToConfirm = async () => {
        if (!sourceWallet) return;
        setSubmitting(true);
        try {
            const res = await mockSendFundsApis.initiate({
                sourceWalletCode: sourceWallet.id,
                recipientIds: selectedRecipientIds,
                amount: amountNumber,
                purpose,
            });
            setTransferDetails(res);
            setStep(3);
        } catch (error) {
            console.error('Initiate send funds error:', error);
            toast.error('Failed to prepare the transfer. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSendFunds = async () => {
        if (!transferDetails || !sourceWallet) return;
        setSubmitting(true);
        try {
            const res = await mockSendFundsApis.confirm({
                reference: transferDetails.reference,
                sourceWalletCode: sourceWallet.id,
                recipientIds: selectedRecipientIds,
                amount: amountNumber,
            });
            // Overwrite the mock's placeholder balance with a value derived
            // from the wallet we already hold in memory, until the real
            // endpoint returns an authoritative balance.
            res.updatedSourceBalance = (sourceWallet.walletBalance ?? 0) - totalAmount;

            reset();
            onClose();
            onSuccess();

            toast.success(
                (t) => (
                    <div className="flex items-start gap-3">
                        <div className="flex-1">
                            <p className="text-[13px] font-semibold text-[#1e1e1e]">Transfer Successful</p>
                            <p className="mt-0.5 text-[12px] text-[#686868]">
                                Funds have been successfully credited to the selected subscriber wallet(s).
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
            console.error('Send funds error:', error);
            toast.error('Failed to send funds. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose}>
            <div className="p-4">
                {step === 1 && (
                    <>
                        <div className="flex flex-col items-center gap-1 py-6">
                            <div className="mb-2 rounded-2xl bg-[#22FFB90D] p-1">
                                <div className="rounded-2xl border-[1.3px] border-[#008F62] bg-white p-3 drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                    <Send className="h-6 w-6" color="#059669" />
                                </div>
                            </div>
                            <h2 className="text-[18px] font-semibold text-[#1e1e1e]">Send Funds</h2>
                            <p className="mt-1 mb-4 text-center text-[13px] text-[#686868]">
                                Transfer funds from your wallet to one or more subscriber wallets
                            </p>
                        </div>

                        <div className="-mx-4 space-y-3 bg-[#FCFCFC] p-4">
                            <div className='relative'>
                                <label className="mb-2 block text-[13px] font-medium text-[#686868]">
                                    Choose Recipient
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setRecipientPanelOpen((open) => !open)}
                                    className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-left text-[13px] text-[#1e1e1e]"
                                    aria-haspopup="listbox"
                                    aria-expanded={recipientPanelOpen}
                                >
                                    <span className="text-[#686868]">Select</span>
                                    <ChevronDown className="h-4 w-4 text-[#686868]" />
                                </button>
                                {recipientPanelOpen && (
                                    <div className="absolute z-10 w-full rounded-[12px] border border-[#e4e4e6] bg-white">
                                        <div className="flex items-center gap-2 border-b border-[#e4e4e6] px-3 py-2">
                                            <Search className="h-4 w-4 shrink-0 text-[#686868]" />
                                            <input
                                                type="text"
                                                value={recipientSearch}
                                                onChange={(e) => setRecipientSearch(e.target.value)}
                                                placeholder="Search by name"
                                                className="w-full text-[13px] text-[#1e1e1e] outline-none"
                                                aria-label="Search recipients by name"
                                            />
                                        </div>
                                        <ul className="max-h-56 overflow-auto" role="listbox" aria-multiselectable>
                                            {filteredRecipients.map((r) => {
                                                const checked = selectedRecipientIds.includes(r.id);
                                                return (
                                                    <li key={r.id}>
                                                        <label className="flex cursor-pointer items-center gap-2 px-3 py-2.5 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3]">
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => toggleRecipient(r.id)}
                                                                className="h-4 w-4 rounded border-[#e4e4e6] accent-[#059669]"
                                                            />
                                                            {r.name}
                                                        </label>
                                                    </li>
                                                );
                                            })}
                                            {filteredRecipients.length === 0 && (
                                                <li className="px-3 py-3 text-[13px] text-[#686868]">
                                                    No farmers match &ldquo;{recipientSearch}&rdquo;.
                                                </li>
                                            )}
                                        </ul>
                                    </div>
                                )}
                            </div>

                            {selectedRecipients.length > 0 && (
                                <div>
                                    <p className="mb-2 text-[13px] text-[#686868]">
                                        Selected users ({selectedRecipients.length})
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedRecipients.map((r) => (
                                            <span
                                                key={r.id}
                                                className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e4e6] bg-white px-3 py-1.5 text-[12px] text-[#1e1e1e]"
                                            >
                                                <img src={r.avatarUrl ?? Profile_Inactive_Icon} alt="" className="h-4 w-4 rounded-full" />
                                                {r.name}
                                                <button
                                                    type="button"
                                                    onClick={() => removeRecipient(r.id)}
                                                    aria-label={`Remove ${r.name}`}
                                                    className="text-[#686868] hover:text-[#1e1e1e]"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 flex gap-2">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="flex-1 rounded-[16px] border border-[#e4e4e6] px-4 py-3 text-[14px] font-medium text-[#686868]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleContinueToStep2}
                                disabled={!canContinueStep1}
                                className="flex-1 rounded-[16px] bg-[#059669] px-4 py-3 text-[14px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Next
                            </button>
                        </div>
                    </>
                )}

                {step === 2 && (
                    <>
                        <div className="flex flex-col items-center gap-1 py-6">
                            <div className="mb-2 rounded-2xl bg-[#22FFB90D] p-1">
                                <div className="rounded-2xl border-[1.3px] border-[#008F62] bg-white p-3 drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                    <Send className="h-6 w-6" color="#059669" />
                                </div>
                            </div>
                            <h2 className="text-[18px] font-semibold text-[#1e1e1e]">Send Funds</h2>
                            <p className="mt-1 mb-4 text-center text-[13px] text-[#686868]">
                                Transfer funds from your wallet to one or more subscriber wallets
                            </p>
                        </div>

                        <div className="-mx-4 space-y-4 bg-[#FCFCFC] p-4">
                            <div>
                                <label className="mb-2 block text-[13px] font-medium text-[#686868]">
                                    From Wallet
                                </label>
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setSourceDropdownOpen((open) => !open)}
                                        className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-left text-[13px] text-[#1e1e1e]"
                                        aria-haspopup="listbox"
                                        aria-expanded={sourceDropdownOpen}
                                    >
                                        <span className={sourceWallet ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>{sourceWallet ? sourceWallet.providerName : 'Select'}</span>
                                        <ChevronDown className="h-4 w-4 text-[#686868]" />
                                    </button>
                                    {sourceDropdownOpen && (
                                        <ul
                                            className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#e4e4e6] bg-white shadow-lg"
                                            role="listbox"f
                                        >
                                            {wallets.map((w) => (
                                                <li
                                                    key={w.id}
                                                    role="option"
                                                    aria-selected={sourceWalletCode === w.id}
                                                    onClick={() => {
                                                        setSourceWalletCode(w.id);
                                                        setSourceDropdownOpen(false);
                                                    }}
                                                    className="cursor-pointer px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3]"
                                                >
                                                    {w.providerName}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-[13px] font-medium text-[#686868]">
                                    Amount (per recipient)
                                </label>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                                    placeholder="₦0.00"
                                    className="w-full rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                    aria-label="Amount"
                                />
                                {selectedRecipientIds.length > 0 && amountNumber > 0 && (
                                    <p className="mt-1.5 text-[12px] text-[#686868]">
                                        Total for {selectedRecipientIds.length} recipient
                                        {selectedRecipientIds.length > 1 ? 's' : ''}: {formatCurrency(totalAmount)}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-[13px] font-medium text-[#686868]">
                                    Purpose of Transfer
                                </label>
                                <input
                                    type="text"
                                    value={purpose}
                                    onChange={(e) => setPurpose(e.target.value)}
                                    placeholder="Enter purpose"
                                    className="w-full rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                    aria-label="Purpose of transfer"
                                />
                            </div>
                        </div>

                        <div className="mt-6 flex gap-2">
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                className="flex-1 rounded-[16px] border border-[#e4e4e6] px-4 py-3 text-[14px] font-medium text-[#686868]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleContinueToConfirm()}
                                disabled={!canContinueStep2 || submitting}
                                className="flex-1 rounded-[16px] bg-[#059669] px-4 py-3 text-[14px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {submitting ? 'Processing…' : 'Next'}
                            </button>
                        </div>
                    </>
                )}

                {step === 3 && transferDetails && (
                    <>
                        <div className="flex flex-col items-center gap-1 py-6">
                            <div className="mb-2 rounded-2xl bg-[#22FFB90D] p-1">
                                <div className="rounded-2xl border-[1.3px] border-[#008F62] bg-white p-3 drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                    <Send className="h-6 w-6" color="#059669" />
                                </div>
                            </div>
                            <h2 className="text-[18px] font-semibold text-[#1e1e1e]">Confirm Repayment</h2>
                            <p className="mt-1 mb-4 text-center text-[13px] text-[#686868]">
                                You are about to transfer funds from your wallet.
                            </p>
                        </div>

                        <div className="-mx-4 bg-[#FCFCFC] p-4">
                            <div className="rounded-[16px] border border-[#efeff3] bg-white p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-[13px] font-medium text-[#1e1e1e]">Summary</span>
                                    <button
                                        type="button"
                                        onClick={() => setStep(2)}
                                        aria-label="Edit transfer details"
                                        className="text-[#059669]"
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </button>
                                </div>
                                <div className="space-y-3 text-[13px]">
                                    <div className="flex justify-between">
                                        <span className="text-[#686868]">From Wallet</span>
                                        <span className="font-medium text-[#1e1e1e]">
                                            {sourceWallet?.providerName}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[#686868]">Recipients</span>
                                        <span className="font-medium text-[#1e1e1e]">
                                            {selectedRecipientIds.length} Subscriber
                                            {selectedRecipientIds.length > 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[#686868]">Total Amount</span>
                                        <span className="font-medium text-[#1e1e1e]">
                                            {formatCurrency(transferDetails.totalAmount)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-[#efeff3] pt-3">
                                        <span className="text-[#686868]">Wallet Balance After</span>
                                        <span className="font-semibold text-[#1e1e1e]">
                                            {formatCurrency((sourceWallet?.walletBalance ?? 0) - totalAmount)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 flex gap-2">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="flex-1 rounded-[16px] border border-[#e4e4e6] px-4 py-3 text-[14px] font-medium text-[#686868]"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSendFunds()}
                                disabled={submitting}
                                className="flex-1 rounded-[16px] bg-[#059669] px-4 py-3 text-[14px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {submitting ? 'Sending…' : 'Send Funds'}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </Modal>
    );
};

export default SendFundsModal;