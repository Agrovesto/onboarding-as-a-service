import { Farm_Mapping_Progress_Icon } from '@/assets/images';
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ArrowRightIcon } from 'lucide-react';

interface FarmMappingChartProps {
  totalFarms: number;
  mappedFarms: number;
  unmappedFarms: number;
  percentageChange?: number;
  onContinueMapping?: () => void;
}

const FarmMappingChart: React.FC<FarmMappingChartProps> = ({
  totalFarms,
  mappedFarms,
  unmappedFarms,
  percentageChange = 0,
  onContinueMapping,
}) => {
  const mappedPercentage = totalFarms > 0 ? Math.round((mappedFarms / totalFarms) * 100) : 0;
  const unmappedPercentage = totalFarms > 0 ? Math.round((unmappedFarms / totalFarms) * 100) : 0;

  // Calculate bar widths based on percentages
  const mappedWidth = (mappedFarms / totalFarms) * 100;
  const unmappedWidth = (unmappedFarms / totalFarms) * 100;

  return (
    <div className="bg-white border border-[#e4e4e6] rounded-[16px] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)] w-full  flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 flex items-center gap-2 ">
        <div className="w-7 h-7 rounded-full bg-[#f1f1f3] flex items-center justify-center">
         <img src={Farm_Mapping_Progress_Icon} alt="Farm Mapping Progress" className="" />
        </div>
        <span className="text-[#686868] text-[13px] font-medium">Farm Mapping Progress</span>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 flex flex-col">
        {/* Stats */}
        <div className="mb-4 flex items-center gap-1">
          <span className="text-[#333] text-[20px] font-semibold">{totalFarms}</span> 
          {percentageChange !== 0 && (
            <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-[30px] ${
              percentageChange > 0 ? 'bg-[rgba(76,175,80,0.2)]' : 'bg-[rgba(244,67,54,0.2)]'
            }`}>
              <span className={`text-[13.33px] font-medium ${
                percentageChange > 0 ? 'text-[#4caf50]' : 'text-[#f44336]'
              }`}>
                {percentageChange > 0 ? '+' : ''}{percentageChange}%
              </span>
            </div>
          )}
        </div>
        <p className="text-[#989898] text-[13px] font-medium mb-6">Total farms</p>

        {/* Bar Chart Visualization */}
        <div className="flex-1 flex flex-col items-center gap-2">
          {/* Mapped Bar */}
          <div className="flex-1 gap-6 flex  items-center w-full">
          <span className="text-[#666] text-[10px] font-medium ">Mapped</span>
            <div className="w-full flex gap-6 items-center">
              <div
                className="bg-[#059669] rounded-tr-[6px] rounded-br-[6px] w-full "
                style={{ height: `${(mappedFarms / totalFarms) * 100}%`, minHeight: '23px' }}
              >
                <span className="text-[8px] text-white font-medium px-1">
                  {mappedFarms} ({mappedPercentage}%)
                </span>
              </div>
            </div>
           
          </div>

          {/* Unmapped Bar */}
           <div className="flex-1 gap-6 flex  items-start w-full">
            <div className="w-full flex gap-6 items-center">
            <span className="text-[#666] text-[10px] font-medium ">Unmapped</span>
              <div
                className="bg-[#b2ded1] rounded-tr-[6px] rounded-br-[6px] w-full mb-1"
                style={{ height: `${(unmappedFarms / totalFarms) * 100}%`, minHeight: '23px' }}
              >
                <span className="text-[8px] text-[#059669] font-medium px-1">
                  {unmappedFarms} ({unmappedPercentage}%)
                </span>
              </div>
            </div>
          
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-[#efeff3]">
        <button
          onClick={onContinueMapping}
          className="w-full bg-white border border-[#e5e5e5] rounded-[16px] px-4 py-2.5 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] flex items-center justify-center gap-2 hover:bg-[#f1f1f3] transition-colors"
        >
          <span className="text-[#686868] text-[14px] font-medium">Continue mapping</span>
          <ArrowRightIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default FarmMappingChart;
