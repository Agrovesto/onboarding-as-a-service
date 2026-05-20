import { Menu, Transition } from '@headlessui/react';
import { Filter, Loader2, Search } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAppSelector } from '@/hooks';
import { getAgents } from '@/services/organization';
import type { GetAgentsResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type AgentListRow = GetAgentsResponse['data'][number];

type AgentSortOption = 'name_asc' | 'name_desc' | 'subscribers_desc';

const PAGE_SIZE = 10;

const numberFormatter = new Intl.NumberFormat('en-NG');

const currencyFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const AllWarehouseAgentsPage = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentListRow[]>([]);
  const [searchText, setSearchText] = useState('');
  const [agentSort, setAgentSort] = useState<AgentSortOption>('name_asc');
  const [pageNumber, setPageNumber] = useState(1);

  const loadAgents = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setAgents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await getAgents({ businessCode });
      if (!response.succeeded) {
        setError(response.message || 'Unable to load agents.');
        setAgents([]);
        return;
      }
      setAgents(Array.isArray(response.data) ? response.data : []);
    } catch (loadError) {
      console.error('getAgents failed', loadError);
      setError('Unable to load agents.');
      setAgents([]);
    } finally {
      setLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  useEffect(() => {
    setPageNumber(1);
  }, [searchText, agentSort]);

  const filteredAgents = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const searched = !query
      ? agents
      : agents.filter(
          (agent) =>
            agent.name.toLowerCase().includes(query) ||
            agent.userId.toLowerCase().includes(query) ||
            (agent.email ?? '').toLowerCase().includes(query),
        );
    const sorted = [...searched];
    if (agentSort === 'name_desc') {
      sorted.sort((left, right) => right.name.localeCompare(left.name, 'en'));
    } else if (agentSort === 'subscribers_desc') {
      sorted.sort((left, right) => right.subscribers - left.subscribers);
    } else {
      sorted.sort((left, right) => left.name.localeCompare(right.name, 'en'));
    }
    return sorted;
  }, [agents, searchText, agentSort]);

  const totalPages = Math.max(1, Math.ceil(filteredAgents.length / PAGE_SIZE));

  const paginatedAgents = filteredAgents.slice(
    (pageNumber - 1) * PAGE_SIZE,
    pageNumber * PAGE_SIZE,
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) {
      return;
    }
    setPageNumber(nextPage);
  };

  return (
    <div className="w-full mb-10 lg:mb-0">
      <div className="border-b border-[#e4e4e6] pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#e4e4e6] px-4 pb-4 text-[14px]">
          <Link
            to="/organization/warehouse?tab=overview"
            className="text-[#686868] hover:text-[#059669]"
          >
            Warehouse Management
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          <span className="font-medium text-[#059669]">All agents</span>
        </div>
      </div>

      <div className="p-4">
        <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-xl text-[14px] leading-relaxed text-[#686868]">
            View all agents assigned across warehouse locations.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex w-full min-w-0 items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-3 py-2 sm:max-w-[280px]">
              <Search className="h-4 w-4 shrink-0 text-[#b0b0b0]" />
              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search agents"
                className="min-w-0 flex-1 text-[13px] text-[#686868] outline-none placeholder:text-[#b0b0b0]"
              />
            </div>
            <Menu as="div" className="relative">
              <Menu.Button
                type="button"
                className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
              >
                <Filter className="h-4 w-4" />
                Sort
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
                <Menu.Items className="absolute right-0 z-20 mt-2 w-[220px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white p-2 shadow-lg focus:outline-none">
                  <p className="px-2 py-1 text-[11px] uppercase tracking-wide text-[#9ca3af]">
                    Sort agents
                  </p>
                  {(
                    [
                      ['name_asc', 'Name (A–Z)'],
                      ['name_desc', 'Name (Z–A)'],
                      ['subscribers_desc', 'Subscribers (high first)'],
                    ] as const
                  ).map(([key, label]) => (
                    <Menu.Item key={key}>
                      {({ focus }) => (
                        <button
                          type="button"
                          onClick={() => setAgentSort(key)}
                          className={`block w-full rounded-[8px] px-2 py-2 text-left text-[13px] text-[#686868] ${
                            focus ? 'bg-[#f6f6f6]' : ''
                          } ${agentSort === key ? 'font-medium text-[#059669]' : ''}`}
                        >
                          {label}
                        </button>
                      )}
                    </Menu.Item>
                  ))}
                </Menu.Items>
              </Transition>
            </Menu>
          </div>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3] bg-white">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Agent Name
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Locations
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Role</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Subscribers
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Inputs Disbursed
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Equity Paid
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Products Sold
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              {loading && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={9}>
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading agents…
                    </span>
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={9}>
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && paginatedAgents.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={9}>
                    No agents found.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                paginatedAgents.map((agent, index) => (
                  <tr key={agent.agentId} className="hover:bg-[#fafafa]">
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {(pageNumber - 1) * PAGE_SIZE + index + 1}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{agent.name}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {numberFormatter.format(agent.locationCount)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {numberFormatter.format(agent.roleCount)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {numberFormatter.format(agent.subscribers)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {numberFormatter.format(agent.inputDisbursed)} Bags
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {currencyFormatter.format(agent.equityPaid)}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {currencyFormatter.format(agent.productSold)}
                    </td>
                    <td className="px-4 py-3 text-[13px]">
                      <Link
                        to={`/organization/agents/view-agent/${agent.userId}`}
                        className="rounded-[10px] border border-[#e8e8e8] px-3 py-2 text-[#686868] hover:bg-[#f6f6f6]"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(pageNumber - 1)}
              disabled={pageNumber === 1}
              className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
            >
              Prev
            </button>
            <span className="text-[13px] text-[#686868]">
              Page {pageNumber} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => handlePageChange(pageNumber + 1)}
              disabled={pageNumber === totalPages}
              className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllWarehouseAgentsPage;
