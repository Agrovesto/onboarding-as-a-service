import { Menu, Transition } from '@headlessui/react';
import { MapPin, MoreHorizontal, PencilLine, Trash2, UserRound } from 'lucide-react';
import { Fragment } from 'react';

import { Warehouse_List_Icon } from '@/components/iconSvgs';
import {
  resolveLocationActiveStatus,
  type LocationListRow,
} from '@/utils/organizationWarehouse';

export interface WarehouseLocationCardProps {
  row: LocationListRow;
  locationLine: string;
  capacityLabel: string;
  usagePercent: number;
  onViewDetails: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function resolveAssignedAgentDisplayCount(row: LocationListRow): number {
  if (typeof row.assignedAgentCount === 'number') {
    return row.assignedAgentCount;
  }
  if (Array.isArray(row.agents)) {
    return row.agents.length;
  }
  return 0;
}

const WarehouseLocationCard = ({
  row,
  locationLine,
  capacityLabel,
  usagePercent,
  onViewDetails,
  onEdit,
  onDelete,
}: WarehouseLocationCardProps) => {
  const isActive = resolveLocationActiveStatus(row);
  const assignedAgentCount = resolveAssignedAgentDisplayCount(row);

  return (
    <div className="flex flex-col rounded-[14px] border border-[#efeff3] bg-white p-4 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center">
          <Warehouse_List_Icon />
        </div>
        <span
          className={`shrink-0 text-[12px] font-medium ${isActive ? 'text-[#059669] bg-[#E8F6ED] px-2 py-1 rounded-full' : 'text-[#6A6A6A] bg-[#E9E9E9] px-2 py-1 rounded-full'}`}
        >
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      <h3 className="mb-2 line-clamp-2 text-[16px] font-semibold text-[#1e1e1e]">
        {row.locationName}
      </h3>

      <div className="mb-2 flex items-start gap-2 text-[13px] text-[#686868]">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#9ca3af]" />
        <span className="line-clamp-2">{locationLine}</span>
      </div>

      <div className="mb-4 flex items-center gap-2 text-[13px] text-[#686868]">
        <UserRound className="h-4 w-4 shrink-0 text-[#9ca3af]" />
        <span>
          Assigned agents: <span className="text-[#1e1e1e]">{assignedAgentCount}</span>
        </span>
      </div>

      <div className="mb-2 flex items-center justify-between text-[12px] text-[#686868]">
        <span>Capacity: {capacityLabel}</span>
        <span className="font-medium text-[#1e1e1e]">{usagePercent}% Used</span>
      </div>

      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[#efeff3]">
        <div
          className="h-full rounded-full bg-[#059669] transition-[width] duration-300"
          style={{ width: `${usagePercent}%` }}
        />
      </div>

      <div className="mt-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onViewDetails}
          className="flex-1 rounded-[16px] border border-[#e4e4e6] bg-white py-2.5 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]"
        >
          View details
        </button>

        <Menu as="div" className="relative shrink-0">
          <Menu.Button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-[16px] border border-[#e4e4e6] bg-white text-[#686868] hover:bg-[#fafafa]"
            aria-label="More options"
          >
            <MoreHorizontal className="h-5 w-5" />
          </Menu.Button>
          <Transition
            as={Fragment}
            enter="transition ease-out duration-100"
            enterFrom="transform opacity-0 scale-95"
            enterTo="transform opacity-100 scale-100"
            leave="transition ease-in duration-75"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-95"
          >
            <Menu.Items className="absolute bottom-full right-0 z-10 mb-1 w-[160px] origin-bottom-right rounded-[12px] border border-[#e8e8e8] bg-white py-1 shadow-lg focus:outline-none">

              <Menu.Item>
                {({ focus }) => (
                  <button
                    type="button"
                    onClick={onEdit}
                    className={` w-full px-3 py-2 text-left text-[13px] text-[#686868] flex items-center gap-2 ${focus ? 'bg-[#f6f6f6]' : ''}`}
                  >
                    <PencilLine className="h-4 w-4" />
                    Edit
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ focus }) => (
                  <button
                    type="button"
                    onClick={onDelete}
                    className={` w-full px-3 py-2 text-left text-[13px] text-[#D14343] flex items-center gap-2 ${focus ? 'bg-[#fef2f2]' : ''}`}
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </button>
                )}
              </Menu.Item>
            </Menu.Items>
          </Transition>
        </Menu>
      </div>
    </div>
  );
};

export default WarehouseLocationCard;
