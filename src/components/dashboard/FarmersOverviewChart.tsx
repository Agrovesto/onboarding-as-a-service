import { ArrowRightIcon } from 'lucide-react';
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';

import { Farmers_Overview_Icon, Linked_to_Cooperatives_Icon, Not_Linked_to_Cooperatives_Icon } from '@/assets/images';

interface FarmersOverviewChartProps {
  totalFarmers: number;
  linkedToCooperatives: number;
  notLinkedToCooperatives: number;
  onViewFarmers?: () => void;
}

const FarmersOverviewChart: React.FC<FarmersOverviewChartProps> = ({
  totalFarmers,
  linkedToCooperatives,
  notLinkedToCooperatives,
  onViewFarmers,
}) => {
  const data = [
    { name: 'Linked to cooperatives', value: linkedToCooperatives, color: '#059669' },
    { name: 'Not linked to cooperatives', value: notLinkedToCooperatives, color: '#b2ded1' },
  ];

  const linkedPercentage = totalFarmers > 0 ? Math.round((linkedToCooperatives / totalFarmers) * 100) : 0;
  const notLinkedPercentage = totalFarmers > 0 ? Math.round((notLinkedToCooperatives / totalFarmers) * 100) : 0;

  return (
    <div className="bg-white border border-[#e4e4e6] rounded-[16px] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)] w-full  flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 flex items-center gap-2 ">
        <div className="w-7 h-7 rounded-full bg-[#f1f1f3] flex items-center justify-center">
         <img src={Farmers_Overview_Icon} alt="Farmers Overview" className="" />
        </div>
        <span className="text-[#686868] text-[13px] font-medium">Farmers Overview</span>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 flex flex-col items-center justify-center relative">
        {/* Pie Chart */}
        <div className="relative w-[191px] h-[191px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={95}
                paddingAngle={0}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          
          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[#666] text-[14px] font-medium">Total</span>
            <span className="text-[#333] text-[20px] font-bold">{totalFarmers}</span>
          </div>

        {/* Legend */}
        {/* <div className=" flex flex-col gap-2 absolute top-10 -right-20 translate-x-1/2 " >
          <div className="flex items-center gap-2">
            <img src={Linked_to_Cooperatives_Icon} alt="Linked to cooperatives" className="" />
           
          </div>
          <div className="flex items-center gap-2">
            <img src={Not_Linked_to_Cooperatives_Icon} alt="Not linked to cooperatives" className="" />
            
          </div>
        </div> */}
        </div>

      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-[#efeff3]">
        <button
          onClick={onViewFarmers}
          className="w-full bg-white border border-[#e5e5e5] rounded-[16px] px-4 py-2.5 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] flex items-center justify-center gap-2 hover:bg-[#f1f1f3] transition-colors"
        >
          <span className="text-[#686868] text-[14px] font-medium">View farmers</span>
          <ArrowRightIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default FarmersOverviewChart;
