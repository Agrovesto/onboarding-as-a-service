import { useState } from 'react';

/**
 * Labeled text input with built-in validation display.
 * Errors (from `validate` or `error`) only appear once the field has been
 * blurred at least once — nothing looks broken while the user is still typing.
 */
export interface ValidatedInputProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    type?: string;
    inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
    pattern?: string;
    placeholder?: string;
    ariaLabel?: string;
    className?: string;
    inputClassName?: string;
    helperText?: string;
    validate?: (value: string) => string | null | undefined;
    error?: string | null;
    required?: boolean;
    onBlur?: () => void;
    /** Rendered on the right side of the label row (e.g. a "Verified" badge). */
    labelRight?: React.ReactNode;
    /** Rendered after the helper/error caption (e.g. VerificationStatusLine). */
    afterInput?: React.ReactNode;
    /**
     * Force the error to show even before the field has been blurred.
     * Use for values the user didn't type themselves (e.g. autofilled from
     * a profile) so a bad value is flagged immediately instead of hiding
     * until they happen to click into and out of the field.
     */
    forceTouched?: boolean;
}

export default function ValidatedInput({
    label,
    value,
    onChange,
    type = 'text',
    inputMode,
    pattern,
    placeholder,
    ariaLabel,
    className = '',
    inputClassName = '',
    helperText,
    validate,
    error: externalError,
    required,
    onBlur,
    labelRight,
    afterInput,
    forceTouched = false,
}: Readonly<ValidatedInputProps>) {
    const [blurred, setBlurred] = useState(false);
    const touched = blurred || forceTouched;

    const computedError = externalError ?? (validate ? (validate(value) ?? null) : null);
    const displayError = touched ? computedError : null;

    const handleBlur = () => {
        setBlurred(true);
        onBlur?.();
    };

    const renderCaption = () => {
        if (displayError) {
            return <p className="text-red-500 text-[12px] mt-1">{displayError}</p>;
        }
        if (helperText) {
            return <p className="text-[#989898] text-[12px] mt-1">{helperText}</p>;
        }
        return null;
    };

    return (
        <div className={className}>
            <div className="mb-2 flex items-center justify-between">
                <label className="block text-[#686868] text-[13px] font-medium">
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </label>
                {labelRight}
            </div>
            <input
                type={type}
                inputMode={inputMode}
                pattern={pattern}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onBlur={handleBlur}
                placeholder={placeholder}
                aria-label={ariaLabel ?? label}
                aria-invalid={!!displayError}
                className={`w-full px-4 py-3 border rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:ring-1 ${
                    displayError
                        ? 'border-red-400 focus:border-red-400 focus:ring-red-400'
                        : 'border-[#e4e4e6] focus:border-[#059669] focus:ring-[#059669]'
                } ${inputClassName}`}
            />
            {renderCaption()}
            {afterInput}
        </div>
    );
}