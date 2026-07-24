import { ArrowRightIcon } from 'lucide-react';
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

import { Farm_Mapping_Progress_Icon } from '@/assets/images';
import { Arrow_Big_Up_Icon } from '@/components/iconSvgs';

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

  // simlulation data for testing
  // mappedFarms = 3000;
  // unmappedFarms = 4000;
  // totalFarms = 7000;
  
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
        <div className="mb-2 flex items-center gap-1">
          <span className="text-[#333] text-[20px] font-semibold">{totalFarms}</span>
          {percentageChange !== 0 && (
            <div
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-[30px] ${
                percentageChange > 0 ? 'bg-[rgba(76,175,80,0.2)]' : 'bg-[rgba(244,67,54,0.2)]'
              }`}
            >
              <div className={`${percentageChange < 0 ? 'rotate-180' : ''} text-2xl`}>
                <Arrow_Big_Up_Icon className="w-5 h-5" color={percentageChange > 0 ? '#4CAF50' : '#F44336'} />
              </div>
              <span
                className={`text-[13.33px] font-medium ${
                  percentageChange > 0 ? 'text-[#4caf50]' : 'text-[#f44336]'
                }`}
              >
                {Math.abs(percentageChange)}%
              </span>
            </div>
          )}
        </div>
        <p className="text-[#989898] text-[13px] font-medium mb-6">Total farms</p>

        {/* Bar Chart Visualization */}
        <div className="w-full flex flex-col gap-3 relative pt-2">
          {/* Bars Container */}
          <div className="w-full flex flex-col gap-3 relative z-10">
            {/* Mapped Row */}
            <div className="flex items-center gap-4 w-full">
              <span className="w-16 text-[#666] text-xs font-medium shrink-0">Mapped</span>
              <div className="flex-1 flex items-center relative h-7">
                {mappedPercentage > 0 && (
                  <div
                    className="bg-[#059669] rounded-r-lg h-full flex items-center justify-end px-2.5 transition-all duration-300"
                    style={{ width: `${mappedPercentage}%` }}
                  >
                    {mappedPercentage >= 15 && (
                      <span className="text-[10px] text-white font-medium whitespace-nowrap">
                        {mappedFarms} ({mappedPercentage}%)
                      </span>
                    )}
                  </div>
                )}
                {mappedPercentage < 15 && (
                  <span className="text-[10px] text-[#333] font-medium ml-2 whitespace-nowrap">
                    {mappedFarms} ({mappedPercentage}%)
                  </span>
                )}
              </div>
            </div>

            {/* Unmapped Row */}
            <div className="flex items-center gap-4 w-full">
              <span className="w-16 text-[#666] text-xs font-medium shrink-0">Unmapped</span>
              <div className="flex-1 flex items-center relative h-7">
                {unmappedPercentage > 0 && (
                  <div
                    className="bg-[#b2ded1] rounded-r-lg h-full flex items-center justify-end px-2.5 transition-all duration-300"
                    style={{ width: `${unmappedPercentage}%` }}
                  >
                    {unmappedPercentage >= 15 && (
                      <span className="text-[10px] text-[#059669] font-medium whitespace-nowrap">
                        {unmappedFarms} ({unmappedPercentage}%)
                      </span>
                    )}
                  </div>
                )}
                {unmappedPercentage < 15 && (
                  <span className="text-[10px] text-[#059669] font-medium ml-2 whitespace-nowrap">
                    {unmappedFarms} ({unmappedPercentage}%)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Grid Lines + Axis Container */}
          <div className="flex items-center gap-4 w-full relative pt-2 border-t border-[#f0f0f0]">
            <div className="w-16 shrink-0" /> {/* Spacer for to move first fmarker to after labels */}

            {/* Linear Scale Markers */}
            <div className="flex-1 relative h-4 text-[10px] text-[#888] font-normal">
              {[0, 20, 40, 60, 80, 100].map((val) => (
                <div
                  key={val}
                  className="absolute top-0 flex flex-col items-center -translate-x-1/2"
                  style={{ left: `${val}%` }}
                >
                  {/* Dashed Vertical Line */}
                  <div className="absolute bottom-full mb-2 w-px h-24 border-r border-dashed border-[#e5e7eb] pointer-events-none z-0" />
                  
                  {/* Number */}
                  <span className="relative z-10">{val}</span>
                </div>
              ))}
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
