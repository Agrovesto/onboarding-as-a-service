import * as React from "react";

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({ value, onValueChange, children }) => {
  return (
    <div className="relative inline-block w-full">
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as any, { value, onValueChange })
          : child
      )}
    </div>
  );
};

interface SelectTriggerProps extends React.HTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const SelectTrigger: React.FC<SelectTriggerProps> = ({ children, ...props }) => {
  return (
    <button
      {...props}
      className="w-full border border-gray-300 bg-white rounded-md px-3 py-2 text-sm text-left focus:outline-none focus:ring-2 focus:ring-green-500 flex justify-between items-center"
    >
      {children}
      <svg
        className="w-4 h-4 ml-2 text-gray-500"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
};

export const SelectValue: React.FC<{ placeholder?: string }> = ({ placeholder }) => (
  <span className="text-gray-600">{placeholder}</span>
);

interface SelectContentProps {
  children: React.ReactNode;
}

export const SelectContent: React.FC<SelectContentProps> = ({ children }) => {
  return (
    <div className="absolute mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg z-10">
      {children}
    </div>
  );
};

interface SelectItemProps {
  value: string;
  onSelect?: (value: string) => void;
  children: React.ReactNode;
}

export const SelectItem: React.FC<SelectItemProps> = ({ value, onSelect, children }) => {
  return (
    <div
      className="cursor-pointer px-3 py-2 hover:bg-green-100 text-sm text-gray-700"
      onClick={() => onSelect?.(value)}
    >
      {children}
    </div>
  );
};
