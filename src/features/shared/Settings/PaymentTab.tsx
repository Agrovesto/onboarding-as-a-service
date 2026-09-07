import { useState } from 'react';
import toast from 'react-hot-toast';

import { Eye_Off_Icon, Eye_Open_Icon, Password_Icon } from '@/assets/images';

type PaymentMode = 'change' | 'forgot';

interface SecretFieldProps {
    id: string;
    label: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    inputMode?: 'text' | 'numeric';
    autoComplete?: string;
}

const SecretField = ({
    id,
    label,
    placeholder,
    value,
    onChange,
    inputMode = 'numeric',
    autoComplete = 'off',
}: SecretFieldProps) => {
    const [visible, setVisible] = useState(false);

    return (
        <div className="flex w-full flex-col gap-2">
        <label htmlFor={id} className="text-[13px] leading-[1.2] text-[#686868]">
            {label}
        </label>
        <div className="relative">
            <img
            src={Password_Icon}
            alt=""
            className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2"
            />
            <input
            id={id}
            type={visible ? 'text' : 'password'}
            inputMode={inputMode}
            autoComplete={autoComplete}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-[12px] border border-[#e4e4e6] bg-white p-4 pl-10 pr-10 text-[13px] text-[#1e1e1e] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] placeholder:text-[#b9b9b9] focus:border-[#059669] focus:outline-none"
            />
            <button
            type="button"
            className="absolute right-4 top-1/2 -translate-y-1/2"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Hide value' : 'Show value'}
            >
            <img
                src={visible ? Eye_Off_Icon : Eye_Open_Icon}
                alt=""
                className="size-3.5"
            />
            </button>
        </div>
        </div>
    );
};

export const PaymentTab = () => {
    const [mode, setMode] = useState<PaymentMode>('change');
    const [currentPin, setCurrentPin] = useState('');
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (mode === 'change' && !currentPin.trim()) {
            toast.error('Please enter your current payment PIN.');
            return;
        }

        if (!newPin.trim() || !confirmPin.trim()) {
            toast.error('Please enter and confirm your new payment PIN.');
            return;
        }

        if (newPin.trim() !== confirmPin.trim()) {
            toast.error('New PIN and confirmation PIN do not match.');
            return;
        }

        setIsSubmitting(true);
        try {
            // TODO: Integrate with actual payment PIN update API endpoint when available
            // Example:
            // await paymentApis.updatePaymentPin({ currentPin, newPin, mode });
            
            console.log('TODO: Submit payment PIN update', { mode, currentPin, newPin });
            toast.success('Payment PIN updated successfully');

            setCurrentPin('');
            setNewPin('');
            setConfirmPin('');
        } catch (error) {
            toast.error('Failed to update payment PIN.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-[#fefefe] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
            <div className="border-b border-[#e8e8ec] bg-[#f8f8f8] px-6 py-3.5">
                <p className="text-[13px] font-medium leading-[1.2] text-[#989898]">Payment Settings</p>
            </div>

            <div className="flex flex-col gap-4 px-4 pt-4">
                <p className="text-[13px] leading-[1.2] text-[#686868]">
                    Protect your account and personal information
                </p>

                <div className="flex gap-2 rounded-[12px] border border-[#e9e9e9] bg-[#f7f7f7] p-1">
                    <button
                        type="button"
                        onClick={() => setMode('change')}
                        className={`flex flex-1 items-center justify-center rounded-[10px] p-2 text-[13px] ${
                        mode === 'change'
                            ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
                            : 'text-[#686868]'
                        }`}
                    >
                        Change Payment PIN
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('forgot')}
                        className={`flex flex-1 items-center justify-center rounded-[10px] p-2 text-[13px] ${
                        mode === 'forgot'
                            ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
                            : 'text-[#686868]'
                        }`}
                    >
                        Forgot Payment PIN
                    </button>
                </div>

                {mode === 'change' && (
                    <SecretField
                        id="current-payment-pin"
                        label="Payment PIN"
                        placeholder="Enter your payment pin"
                        value={currentPin}
                        onChange={setCurrentPin}
                    />
                )}

                <SecretField
                id="new-payment-pin"
                label="New Payment PIN"
                placeholder="Enter new payment pin"
                value={newPin}
                onChange={setNewPin}
                />

                <SecretField
                id="confirm-payment-pin"
                label="Confirm New Payment PIN"
                placeholder="Confirm new payment pin"
                value={confirmPin}
                onChange={setConfirmPin}
                />
            </div>

            <div className="flex items-center px-6 pb-6 pt-6">
                <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isSubmitting}
                className="rounded-[16px] bg-white px-5 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isSubmitting ? 'Updating...' : 'Update PIN'}
                </button>
            </div>
        </div>
    );
};

export default PaymentTab;