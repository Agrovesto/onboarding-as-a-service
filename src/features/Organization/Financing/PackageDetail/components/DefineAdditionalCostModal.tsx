import { Box } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Modal from '@/components/ui/modal';
import { useAppSelector } from '@/hooks';
import {
    addAdditionalCostToPackage,
    updatePackageAdditionalCost,
} from '@/services/organization/input-financing/inputfinancing.service';
import type {
    ChangeAdditionalCostPayload,
    GetPackagesDetailsResponse,
} from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { AdditionalCostType } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type AdditionalCostsRow = GetPackagesDetailsResponse['data']['additionalCosts'][number];


export interface DefineAdditionaCostModalProps {
    isOpen: boolean;
    onClose: () => void;
    packageId: number;
    /** Existing package input being edited. When null, the modal adds a new input. */
    costRow: AdditionalCostsRow | null;
    onSuccess: () => void;
}

const FIELD_INPUT_CLASS =
    'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/**
 * Modal for editing a package input structure (product, quantity, unit cost).
 */
const DefineAdditionaCostModal: React.FC<DefineAdditionaCostModalProps> = ({
    isOpen,
    onClose,
    packageId,
    costRow,
    onSuccess,
}) => {
    const businessCode = useAppSelector(selectBusinessCode);
    const isAddMode = costRow == null;
    const [name, setName] = useState<string>('');
    const [amount, setAmount] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        if (costRow == null) {
            setName('');
            setAmount('');
            return;
        }
        setName(String(costRow.name));
        setAmount(String(costRow.amount));
    }, [isOpen, costRow]);



    const getSaveButtonLabel = (): string => {
        if (isAddMode) {
            return isSubmitting ? 'Adding...' : 'Add Cost';
        }
        return isSubmitting ? 'Saving...' : 'Save Changes';
    };

    const persistCost = (payload: ChangeAdditionalCostPayload) => {
        if (costRow == null) {
            return addAdditionalCostToPackage({ businessCode: businessCode as string }, packageId, payload);
        }
        return updatePackageAdditionalCost(
            { businessCode: businessCode as string },
            packageId,
            costRow.id,
            payload,
        );
    };

    const handleSave = async (): Promise<void> => {
        if (!businessCode) return;

        const parsedName = name.trim();
        const parsedAmount = Number(amount);

        if (!parsedName) {
            toast.error('Please enter a cost name.');
            return;
        }

        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            toast.error('Please enter a valid amount.');
            return;
        }

        const payload: ChangeAdditionalCostPayload = {
            id: costRow?.id ?? 0,
            name: parsedName,
            description: '',
            amount: parsedAmount,
            type: AdditionalCostType.OTHER,
        };

        setIsSubmitting(true);
        try {
            const response = await persistCost(payload);
            if (!response.succeeded) {
                toast.error(
                    response.message ||
                    (isAddMode ? 'Failed to add additional cost.' : 'Failed to save additional cost.'),
                );
                return;
            }
            toast.success(
                response.message || (isAddMode ? 'Additional cost added.' : 'Additional cost updated.'),
            );
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Failed to save additional cost', error);
            toast.error(
                getApiErrorMessage(
                    error,
                    isAddMode ? 'Failed to add additional cost.' : 'Failed to save additional cost.',
                ),
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} width="539px">
            <div className="px-6 pb-6 pt-4">
                <div className="mb-6 flex flex-col items-center gap-2 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#d1fae5] bg-[#ecfdf5]">
                        <Box className="h-6 w-6 text-[#059669]" />
                    </div>
                    <h2 className="text-[18px] font-semibold text-[#1e1e1e]">
                        {isAddMode ? 'Add Additional Cost' : 'Edit Additional Cost'}
                    </h2>
                    <p className="text-[13px] text-[#686868]">
                        Add or adjust the extra cost associated with this financing package.
                    </p>
                </div>

                <div className="space-y-4 border-y border-[#efeff3] bg-[#fcfcfc] py-6">
                    <div>
                        <label className="mb-1 block text-[13px] text-[#686868]">Cost Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            placeholder="Enter cost name"
                            className={FIELD_INPUT_CLASS}
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-[13px] text-[#686868]">Amount</label>
                        <input
                            type="number"
                            min={0}
                            value={amount}
                            onChange={(event) => setAmount(event.target.value)}
                            placeholder="Enter amount"
                            className={FIELD_INPUT_CLASS}
                        />
                    </div>
                </div>

                <div className="mt-6 flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:opacity-50"
                    >
                        Go back
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleSave()}
                        disabled={isSubmitting}
                        className="flex-1 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
                    >
                        {getSaveButtonLabel()}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default DefineAdditionaCostModal;
