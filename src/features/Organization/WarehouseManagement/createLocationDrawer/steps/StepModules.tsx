import type { NormalizedLovOption } from '../locationLovNormalize';

export interface StepModulesProps {
  moduleOptions: NormalizedLovOption[];
  selectedModuleIds: number[];
  onToggleModuleId: (id: number) => void;
}

const StepModules = ({ moduleOptions, selectedModuleIds, onToggleModuleId }: StepModulesProps) => {
  const selectedSet = new Set(selectedModuleIds);

  return (
    <div className="space-y-5">
      <div>
        <div className="px-[12px] py-[6px] mb-2 border border-[#E4E4E6] rounded-[48px] bg-white text-[11px] font-medium uppercase tracking-wide text-[#9ca3af] w-fit">Step 2 of 5</div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Module Access Configuration</h3>
        <p className="mt-1 text-[13px] text-[#686868]">Select the modules this warehouse will interact with.</p>
      </div>

      <div className="overflow-hidden rounded-[12px] border border-[#e4e4e6] bg-white">
        {moduleOptions.length === 0 ? (
          <p className="p-4 text-[13px] text-[#686868]">No modules available. Check your connection or LOV configuration.</p>
        ) : (
          moduleOptions.map((opt, index) => (
            <label
              key={opt.id}
              className={`flex cursor-pointer items-center gap-3 px-4 py-3 text-[14px] text-[#1e1e1e] ${index > 0 ? 'border-t border-[#efeff3]' : ''
                }`}
            >
              <input
                type="checkbox"
                checked={selectedSet.has(opt.id)}
                onChange={() => onToggleModuleId(opt.id)}
                className="h-4 w-4 shrink-0 rounded border-[#d1d5db] text-[#059669] focus:ring-[#059669]"
              />
              <span>{opt.label}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
};

export default StepModules;
