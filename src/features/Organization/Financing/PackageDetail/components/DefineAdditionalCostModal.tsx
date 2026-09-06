import { Box, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { Add_Product_Input_Icon } from '@/components/iconSvgs';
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

/** A single additional cost staged for bulk-add in add mode. */
interface StagedCostItem {
    id: string;
    title: string;
    cost: string;
}

export interface DefineAdditionaCostModalProps {
    isOpen: boolean;
    onClose: () => void;
    packageId: number;
    /** Existing cost being edited. When null, the modal adds new costs. */
    costRow: AdditionalCostsRow | null;
    onSuccess: () => void;
}

const FIELD_INPUT_CLASS =
    'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

/**
 * Generates a lightweight unique id for staged cost items.
 *
 * @returns A random hex string prefixed with "cost-".
 */
const generateCostItemId = (): string =>
    `cost-${Math.random().toString(16).slice(2, 10)}`;

/**
 * Creates an empty staged cost item with a unique id.
 *
 * @returns A blank staged cost item.
 */
const createEmptyStagedCostItem = (): StagedCostItem => ({
    id: generateCostItemId(),
    title: '',
    cost: '',
});

/**
 * Returns the submit-button label based on mode and submission state.
 *
 * @param addMode - Whether the modal is in add mode.
 * @param submitting - Whether a submission is in progress.
 * @returns The label string.
 */
const getSubmitLabel = (addMode: boolean, submitting: boolean): string => {
    if (addMode) return submitting ? 'Adding...' : 'Add';
    return submitting ? 'Saving...' : 'Save Changes';
};

/**
 * Modal for adding one or more additional costs (add mode) or editing an
 * existing cost (edit mode).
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
    const [stagedItems, setStagedItems] = useState<StagedCostItem[]>([createEmptyStagedCostItem()]);
    const [editTitle, setEditTitle] = useState<string>('');
    const [editCost, setEditCost] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    useEffect(() => {
        if (!isOpen) return;
        if (costRow == null) {
            setStagedItems([createEmptyStagedCostItem()]);
            return;
        }
        setEditTitle(String(costRow.name));
        setEditCost(String(costRow.amount));
    }, [isOpen, costRow]);

    const handleStagedFieldChange = (
        id: string,
        field: 'title' | 'cost',
        value: string,
    ): void => {
        setStagedItems((prev) =>
            prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
        );
    };

    const handleAddMore = (): void => {
        setStagedItems((prev) => [...prev, createEmptyStagedCostItem()]);
    };

    const handleRemoveStagedItem = (id: string): void => {
        setStagedItems((prev) => {
            if (prev.length <= 1) {
                return [createEmptyStagedCostItem()];
            }
            return prev.filter((item) => item.id !== id);
        });
    };

    const handleSave = async (): Promise<void> => {
        if (!businessCode) return;

        if (isAddMode) {
            const validItems = stagedItems.filter(
                (item) => item.title.trim() !== '' || item.cost.trim() !== '',
            );

            if (validItems.length === 0) {
                toast.error('Please add at least one additional cost.');
                return;
            }

            for (const item of validItems) {
                const title = item.title.trim();
                const parsedCost = Number(item.cost);

                if (!title) {
                    toast.error('Please enter a title for each additional cost.');
                    return;
                }
                if (!Number.isFinite(parsedCost) || parsedCost <= 0) {
                    toast.error(`Please enter a valid cost for "${title}".`);
                    return;
                }
            }

            setIsSubmitting(true);
            let successCount = 0;
            try {
                for (const item of validItems) {
                    const payload: ChangeAdditionalCostPayload = {
                        id: 0,
                        name: item.title.trim(),
                        description: null,
                        amount: Number(item.cost),
                        type: AdditionalCostType.OTHER,
                    };
                    const response = await addAdditionalCostToPackage(
                        { businessCode },
                        packageId,
                        payload,
                    );
                    if (!response.succeeded) {
                        toast.error(
                            response.message ||
                            `Failed to add "${item.title.trim()}".`,
                        );
                    } else {
                        successCount += 1;
                    }
                }

                if (successCount > 0) {
                    toast.success(
                        successCount === 1
                            ? 'Additional cost added.'
                            : `${successCount} additional costs added.`,
                    );
                    onSuccess();
                    onClose();
                }
            } catch (error) {
                console.error('Failed to add additional costs', error);
                toast.error(getApiErrorMessage(error, 'Failed to add additional cost.'));
            } finally {
                setIsSubmitting(false);
            }
            return;
        }

        const title = editTitle.trim();
        const parsedCost = Number(editCost);

        if (!title) {
            toast.error('Please enter a cost title.');
            return;
        }
        if (!Number.isFinite(parsedCost) || parsedCost <= 0) {
            toast.error('Please enter a valid cost.');
            return;
        }

        const payload: ChangeAdditionalCostPayload = {
            id: costRow.id,
            name: title,
            description: null,
            amount: parsedCost,
            type: AdditionalCostType.OTHER,
        };

        setIsSubmitting(true);
        try {
            const response = await updatePackageAdditionalCost(
                { businessCode },
                packageId,
                costRow.id,
                payload,
            );
            if (!response.succeeded) {
                toast.error(response.message || 'Failed to save additional cost.');
                return;
            }
            toast.success(response.message || 'Additional cost updated.');
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Failed to save additional cost', error);
            toast.error(getApiErrorMessage(error, 'Failed to save additional cost.'));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} width="539px">
            <div className="px-6 pb-6 pt-4">
                <div className="mb-6 flex flex-col items-center gap-2 text-center">
                    <div className="flex items-center justify-center">
                        <Add_Product_Input_Icon />
                    </div>
                    <h2 className="text-[18px] font-semibold text-[#1e1e1e]">
                        {isAddMode ? 'Add Additional Cost' : 'Edit Additional Cost'}
                    </h2>
                    <p className="text-[13px] text-[#686868]">
                        {isAddMode
                            ? 'Choose additional product package costs to include in this existing input package'
                            : 'Update the extra cost associated with this financing package.'}
                    </p>
                </div>

                <div className="space-y-4 border-y border-[#efeff3] py-6">
                    {isAddMode ? (
                        <>
                            {stagedItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="relative rounded-[12px] border border-dashed border-[#e4e4e6] p-4 bg-[#F8F8F8]"
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveStagedItem(item.id)}
                                        className="absolute right-4 top-4 text-[#FF383C] hover:text-[#dc2626]"
                                        aria-label="Remove additional cost"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>

                                    <div className="space-y-4 pr-8">
                                        <div>
                                            <label className="mb-1 block text-[13px] text-[#686868]">Title</label>
                                            <input
                                                type="text"
                                                value={item.title}
                                                onChange={(event) =>
                                                    handleStagedFieldChange(item.id, 'title', event.target.value)
                                                }
                                                placeholder="Enter cost title"
                                                className={FIELD_INPUT_CLASS}
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-[13px] text-[#686868]">Cost</label>
                                            <input
                                                type="number"
                                                min={0}
                                                value={item.cost}
                                                onChange={(event) =>
                                                    handleStagedFieldChange(item.id, 'cost', event.target.value)
                                                }
                                                placeholder="Enter amount"
                                                className={FIELD_INPUT_CLASS}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={handleAddMore}
                                className="inline-flex items-center gap-1 text-[13px] font-normal text-[#059669] hover:text-[#047857]"
                            >
                                <PlusCircle className="h-4 w-4" />
                                Add more
                            </button>
                        </>
                    ) : (
                        <>
                            <div>
                                <label className="mb-1 block text-[13px] text-[#686868]">Title</label>
                                <input
                                    type="text"
                                    value={editTitle}
                                    onChange={(event) => setEditTitle(event.target.value)}
                                    placeholder="Enter cost title"
                                    className={FIELD_INPUT_CLASS}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[13px] text-[#686868]">Cost</label>
                                <input
                                    type="number"
                                    min={0}
                                    value={editCost}
                                    onChange={(event) => setEditCost(event.target.value)}
                                    placeholder="Enter amount"
                                    className={FIELD_INPUT_CLASS}
                                />
                            </div>
                        </>
                    )}
                </div>

                <div className="mt-6 flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleSave()}
                        disabled={isSubmitting}
                        className="flex-1 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
                    >
                        {getSubmitLabel(isAddMode, isSubmitting)}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default DefineAdditionaCostModal;
