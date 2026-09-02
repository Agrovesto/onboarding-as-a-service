// components/FinancingSummaryGrid.tsx
import React from 'react';

export interface SummaryFieldData {
  label: string;
  value: string;
}

interface SummaryFieldProps {
  label: string;
  value: string;
}

const SummaryField: React.FC<SummaryFieldProps> = ({ label, value }) => (
  <div className="flex flex-col gap-1">
    <p className="text-[12px] text-[#9ca3af]">{label}</p>
    <p className="text-[14px] font-medium text-[#1e1e1e]">{value}</p>
  </div>
);

export interface FinancingSummaryGridProps {
  /** Ordered label/value pairs to render in the grid. */
  fields: SummaryFieldData[];
  /** Header text inside the muted banner row. */
  description?: string;
  /** Optional empty-state message shown instead of the grid. */
  emptyMessage?: string;
}

/**
 * Generic label/value summary grid used across all Input Financing summary tabs
 * (pending approval, pending commitment, commitment paid, active, completed).
 * Each caller is responsible for building the `fields` array for its own status.
 */
const FinancingSummaryGrid: React.FC<FinancingSummaryGridProps> = ({
  fields,
  description = 'This section clearly defines the economics of the package',
  emptyMessage = 'No financing summary available.',
}) => {
  if (fields.length === 0) {
    return (
      <div className="p-4">
        <p className="text-[13px] text-[#686868]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="overflow-hidden rounded-[12px] border border-[#efeff3]">
        <div className="border-b border-[#efeff3] bg-[#fafafa] px-4 py-3">
          <p className="text-[13px] text-[#989898]">{description}</p>
        </div>
        <div className="grid gap-6 p-4 sm:grid-cols-2 lg:grid-cols-5">
          {fields.map((field) => (
            <SummaryField key={field.label} label={field.label} value={field.value} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default FinancingSummaryGrid;