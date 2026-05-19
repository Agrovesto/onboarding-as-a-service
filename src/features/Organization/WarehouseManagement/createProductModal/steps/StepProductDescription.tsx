export interface StepProductDescriptionProps {
  description: string;
  onDescriptionChange: (value: string) => void;
}

const fieldClass =
  'w-full min-h-[120px] resize-y rounded-[12px] border border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]';

const StepProductDescription = ({
  description,
  onDescriptionChange,
}: StepProductDescriptionProps) => (
  <div className="space-y-4">
    <div>
      <div className="mb-2 w-fit rounded-[48px] border border-[#E4E4E6] bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-[#9ca3af]">
        Step 3 of 3
      </div>
      <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Description</h3>
    </div>
    <div>
      <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="product-description">
        Product Description
      </label>
      <textarea
        id="product-description"
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        placeholder="Enter"
        className={fieldClass}
        rows={5}
      />
    </div>
  </div>
);

export default StepProductDescription;
