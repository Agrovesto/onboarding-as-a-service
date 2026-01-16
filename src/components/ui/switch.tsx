import React from "react";

interface SwitchProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onCheckedChange,
  disabled = false,
}) => (
  <label
    className={`relative inline-flex items-center cursor-pointer ${
      disabled ? "opacity-50 cursor-not-allowed" : ""
    }`}
  >
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      disabled={disabled}
      className="sr-only"
    />
    <div
      className={`w-10 h-5 rounded-full transition-colors ${
        checked ? "bg-green-600" : "bg-gray-300"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      ></span>
    </div>
  </label>
);
