export type TablePaginationVariant = 'simple' | 'numbered';

export interface TablePaginationProps {
  /** 1-based current page */
  pageNumber: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  variant?: TablePaginationVariant;
  /** Disables navigation controls (e.g. while loading) */
  disabled?: boolean;
  /** Maximum page buttons shown in numbered mode */
  maxButtons?: number;
  /** Show leading/trailing ellipsis with first/last page in numbered mode */
  showEllipsis?: boolean;
  /** When true, renders nothing when totalPages <= 1 */
  hideWhenSinglePage?: boolean;
  className?: string;
}

/**
 * Computes a centered sliding window of page numbers.
 *
 * @param currentPage - Active 1-based page
 * @param totalPages - Total available pages
 * @param maxButtons - Maximum buttons in the window
 * @returns Visible page numbers
 */
export function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number,
  maxButtons: number = 5,
): number[] {
  if (totalPages <= 0) {
    return [];
  }
  if (totalPages <= maxButtons) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const start = Math.max(1, currentPage - Math.floor(maxButtons / 2));
  const end = Math.min(totalPages, start + maxButtons - 1);
  const adjustedStart = Math.max(1, end - maxButtons + 1);
  return Array.from({ length: end - adjustedStart + 1 }, (_, index) => adjustedStart + index);
}

/**
 * Clamps a requested page into the valid range.
 *
 * @param page - Requested page
 * @param totalPages - Total pages
 * @returns Clamped page number
 */
function clampPageNumber(page: number, totalPages: number): number {
  if (totalPages <= 0) {
    return 1;
  }
  return Math.min(Math.max(1, page), totalPages);
}

const PREV_BUTTON_CLASS =
  'rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50';

const NEXT_BUTTON_CLASS =
  'rounded-[10px] border border-[#059669] bg-[#059669] px-3 py-2 text-[13px] text-white disabled:opacity-50';

const PAGE_BUTTON_CLASS =
  'min-w-[36px] rounded-[10px] px-2 py-1.5 text-[13px] border border-[#e4e4e6] text-[#686868] hover:bg-[#fafafa]';

const ACTIVE_PAGE_BUTTON_CLASS =
  'min-w-[36px] rounded-[10px] px-2 py-1.5 text-[13px] bg-[#059669] font-medium text-white';

/**
 * Reusable table/list pagination with simple and numbered variants.
 */
const TablePagination: React.FC<TablePaginationProps> = ({
  pageNumber,
  totalPages,
  onPageChange,
  variant = 'numbered',
  disabled = false,
  maxButtons = 5,
  showEllipsis = true,
  hideWhenSinglePage = true,
  className = '',
}) => {
  if (hideWhenSinglePage && totalPages <= 1) {
    return null;
  }

  const safeTotalPages = Math.max(1, totalPages);
  const safePageNumber = clampPageNumber(pageNumber, safeTotalPages);
  const isFirstPage = safePageNumber <= 1;
  const isLastPage = safePageNumber >= safeTotalPages;

  const handlePageChange = (nextPage: number): void => {
    if (disabled) {
      return;
    }
    onPageChange(clampPageNumber(nextPage, safeTotalPages));
  };

  if (variant === 'simple') {
    return (
      <div className={`flex items-center justify-center gap-2 ${className}`.trim()}>
        <button
          type="button"
          disabled={disabled || isFirstPage}
          onClick={() => handlePageChange(safePageNumber - 1)}
          className={PREV_BUTTON_CLASS}
        >
          Prev
        </button>
        <span className="text-[13px] text-[#686868]">
          Page {safePageNumber} of {safeTotalPages}
        </span>
        <button
          type="button"
          disabled={disabled || isLastPage}
          onClick={() => handlePageChange(safePageNumber + 1)}
          className={NEXT_BUTTON_CLASS}
        >
          Next
        </button>
      </div>
    );
  }

  const visiblePages = getVisiblePageNumbers(safePageNumber, safeTotalPages, maxButtons);
  const firstVisiblePage = visiblePages[0] ?? 1;
  const lastVisiblePage = visiblePages[visiblePages.length - 1] ?? safeTotalPages;

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`.trim()}>
      <button
        type="button"
        disabled={disabled || isFirstPage}
        onClick={() => handlePageChange(safePageNumber - 1)}
        className={PREV_BUTTON_CLASS}
      >
        Prev
      </button>

      {showEllipsis && firstVisiblePage > 1 ? (
        <>
          <button
            type="button"
            disabled={disabled}
            onClick={() => handlePageChange(1)}
            className={PAGE_BUTTON_CLASS}
          >
            1
          </button>
          {firstVisiblePage > 2 ? <span className="px-1 text-[#989898]">...</span> : null}
        </>
      ) : null}

      {visiblePages.map((page) => (
        <button
          key={page}
          type="button"
          disabled={disabled}
          onClick={() => handlePageChange(page)}
          className={page === safePageNumber ? ACTIVE_PAGE_BUTTON_CLASS : PAGE_BUTTON_CLASS}
        >
          {page}
        </button>
      ))}

      {showEllipsis && lastVisiblePage < safeTotalPages ? (
        <>
          {lastVisiblePage < safeTotalPages - 1 ? (
            <span className="px-1 text-[#989898]">...</span>
          ) : null}
          <button
            type="button"
            disabled={disabled}
            onClick={() => handlePageChange(safeTotalPages)}
            className={PAGE_BUTTON_CLASS}
          >
            {safeTotalPages}
          </button>
        </>
      ) : null}

      <button
        type="button"
        disabled={disabled || isLastPage}
        onClick={() => handlePageChange(safePageNumber + 1)}
        className={NEXT_BUTTON_CLASS}
      >
        Next
      </button>
    </div>
  );
};

export default TablePagination;
