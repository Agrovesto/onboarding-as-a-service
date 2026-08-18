import { ChevronDown, Loader2, Search, X } from 'lucide-react';
import {
  type UIEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

/**
 * SearchableSelect
 * -----------------
 * A single reusable dropdown that covers both patterns seen in this codebase:
 *
 *  1. "static"  — the full option list is already in memory (e.g. banks list).
 *     Filtering happens client-side as the user types.
 *
 *  2. "paged"   — options are fetched page by page from the server (e.g.
 *     farmers/memberships). Scrolling near the bottom loads the next page,
 *     and typing in the search box debounces, resets to page 1, and re-fetches
 *     with the search term.
 */

export interface SearchableSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface PagedResult {
  rows: SearchableSelectOption[];
  hasMore: boolean;
  pageNumber: number;
}

interface BaseProps {
  /** Currently selected value (matches an option's `value`). */
  value: string | null;
  onChange: (value: string) => void;
  /** Text shown in the closed trigger when nothing is selected. */
  placeholder?: string;
  disabled?: boolean;
  label?: string;
  /** Shown above the field. Omit to render without a label. */
  searchPlaceholder?: string;
  className?: string;
  /** Shown when the (filtered) list has zero rows. */
  emptyText?: string;
  /** Hide the search input entirely (short static lists). */
  hideSearch?: boolean;
}

interface StaticModeProps extends BaseProps {
  mode: 'static';
  options: SearchableSelectOption[];
}

interface PagedModeProps extends BaseProps {
  mode: 'paged';
  /** Called with (pageNumber starting at 1, current search term). */
  fetchPage: (page: number, search: string) => Promise<PagedResult>;
  debounceMs?: number;
  /** Distance in px from the bottom of the list that triggers loading the next page. */
  loadMoreThresholdPx?: number;
}

type SearchableSelectProps = StaticModeProps | PagedModeProps;

const TRIGGER_CLASS =
  'flex w-full items-center justify-between rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2.5 text-left text-[14px] text-[#1e1e1e] disabled:cursor-not-allowed disabled:bg-[#f7f7f8] disabled:opacity-60';

const PANEL_CLASS =
  'absolute z-10 mt-1 w-full overflow-hidden rounded-[10px] border border-[#e4e4e6] bg-white shadow-lg';

const OPTION_CLASS_BASE =
  'flex w-full items-center justify-between px-3 py-2.5 text-left text-[13px] transition-colors';

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

const SearchableSelect: React.FC<SearchableSelectProps> = (props) => {
  const {
    value,
    onChange,
    placeholder = 'Select',
    disabled = false,
    label,
    searchPlaceholder = 'Search…',
    className = '',
    emptyText = 'No results found.',
    hideSearch = false,
  } = props;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Static mode state -------------------------------------------------
  const staticOptions = useMemo(() => {
    return props.mode === 'static' ? props.options || [] : [];
  }, [props.mode, props.mode === 'static' ? props.options : null]);

  const filteredStaticOptions = useMemo(() => {
    if (props.mode !== 'static') return [];
    const term = (searchTerm || '').trim().toLowerCase();
    if (!term) return staticOptions;
    return staticOptions.filter((opt) =>
      (opt.label || '').toLowerCase().includes(term)
    );
  }, [props.mode, staticOptions, searchTerm]);

  // --- Paged mode state ----------------------------------------------------
  const [pagedOptions, setPagedOptions] = useState<SearchableSelectOption[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);

  const debounceMs = props.mode === 'paged' ? props.debounceMs ?? 300 : 300;
  const loadMoreThresholdPx = props.mode === 'paged' ? props.loadMoreThresholdPx ?? 32 : 32;
  const debouncedSearchTerm = useDebouncedValue(searchTerm, debounceMs);

  const loadPagedOptions = useCallback(
    async (page: number, append: boolean, search: string) => {
      if (props.mode !== 'paged') return;
      const requestId = ++requestIdRef.current;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const result = await props.fetchPage(page, search || '');
        if (requestId !== requestIdRef.current) return;
        setPagedOptions((prev) => (append ? [...prev, ...(result.rows || [])] : result.rows || []));
        setPageNumber(result.pageNumber);
        setHasMore(result.hasMore);
      } catch (error) {
        console.error('Failed to load options', error);
        if (!append) setPagedOptions([]);
        setHasMore(false);
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [props]
  );

  // Reset + reload whenever the dropdown opens or the debounced search changes (paged mode).
  useEffect(() => {
    if (props.mode !== 'paged' || !isOpen) return;
    setPagedOptions([]);
    setHasMore(false);
    void loadPagedOptions(1, false, debouncedSearchTerm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, debouncedSearchTerm, props.mode]);

  const handleListScroll = (event: UIEvent<HTMLDivElement>): void => {
    if (props.mode !== 'paged') return;
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < loadMoreThresholdPx;
    if (!isNearBottom || !hasMore || loading || loadingMore) return;
    void loadPagedOptions(pageNumber + 1, true, debouncedSearchTerm);
  };

  const visibleOptions = props.mode === 'static' ? filteredStaticOptions : pagedOptions;
  const isListLoading = props.mode === 'static' ? false : loading;

  const selectedLabel = useMemo(() => {
    if (!value) return null;
    const pool = props.mode === 'static' ? staticOptions : pagedOptions;
    return pool.find((opt) => opt.value === value)?.label ?? null;
  }, [value, props.mode, staticOptions, pagedOptions]);

  // Close on outside click.
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  const handleToggleOpen = (): void => {
    if (disabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (!next) setSearchTerm('');
      return next;
    });
  };

  const handleSelect = (option: SearchableSelectOption): void => {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className={className} ref={containerRef}>
      {label ? (
        <label className="mb-1 block text-[13px] text-[#686868]">{label}</label>
      ) : null}

      <div className="relative">
        <button
          type="button"
          onClick={handleToggleOpen}
          disabled={disabled}
          className={TRIGGER_CLASS}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <span className={selectedLabel ? 'text-[#1e1e1e]' : 'text-[#B9B9B9]'}>
            {selectedLabel ?? placeholder}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#686868] transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isOpen ? (
          <div className={PANEL_CLASS}>
            {!hideSearch ? (
              <div className="flex items-center gap-2 border-b border-[#e4e4e6] px-3 py-2">
                <Search className="h-4 w-4 shrink-0 text-[#9ca3af]" />
                <input
                  autoFocus
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full text-[13px] text-[#1e1e1e] outline-none placeholder:text-[#9ca3af]"
                />
                {searchTerm ? (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="shrink-0 text-[#9ca3af] hover:text-[#686868]"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="max-h-60 overflow-y-auto" onScroll={handleListScroll} role="listbox">
              {isListLoading && visibleOptions.length === 0 ? (
                <div className="flex items-center gap-2 px-3 py-3 text-[13px] text-[#686868]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading…
                </div>
              ) : null}

              {!isListLoading && visibleOptions.length === 0 ? (
                <div className="px-3 py-3 text-[13px] text-[#9ca3af]">{emptyText}</div>
              ) : null}

              {visibleOptions.map((option, idx) => {
                const isSelected = option.value === value;
                const uniqueKey = option.value ? `${option.value}-${idx}` : `option-${idx}`;

                return (
                  <button
                    key={uniqueKey}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled}
                    disabled={option.disabled}
                    onClick={() => handleSelect(option)}
                    className={`${OPTION_CLASS_BASE} ${
                      option.disabled
                        ? 'cursor-not-allowed bg-gray-50 text-[#8e8e8e] opacity-50'
                        : isSelected
                          ? 'bg-[#ecfdf5] text-[#059669]'
                          : 'text-[#1e1e1e] hover:bg-[#fafafa]'
                    }`}
                  >
                    <span>{option.label}</span>
                    {isSelected ? <span className="text-[12px]">Selected</span> : null}
                  </button>
                );
              })}

              {props.mode === 'paged' && loadingMore ? (
                <div className="flex items-center justify-center gap-2 px-3 py-3 text-[13px] text-[#686868]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading more…
                </div>
              ) : null}

              {props.mode === 'paged' &&
              !loading &&
              !loadingMore &&
              !hasMore &&
              visibleOptions.length > 0 ? (
                <div className="px-3 py-2 text-[12px] text-[#9ca3af]">End of list</div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default SearchableSelect;