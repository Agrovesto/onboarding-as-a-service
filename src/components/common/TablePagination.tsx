import React, { useMemo } from 'react';

export interface TablePaginationProps {
  /** Current page (1-based) */
  pageNumber: number;
  /** Total number of pages */
  totalPages: number;
  /** Called when the user selects a page */
  onPageChange: (page: number) => void;
  /** Maximum page buttons to show (default 5) */
  maxVisiblePages?: number;
}

/**
 * Numbered table pagination with Prev/Next controls matching organization module styling.
 *
 * @param props - Pagination state and change handler
 * @returns Pagination controls or null when only one page exists
 */
const TablePagination: React.FC<TablePaginationProps> = ({
  pageNumber,
  totalPages,
  onPageChange,
  maxVisiblePages = 5,
}) => {
  const visiblePages = useMemo((): number[] => {
    if (totalPages <= maxVisiblePages) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const half = Math.floor(maxVisiblePages / 2);
    let start = Math.max(1, pageNumber - half);
    const end = Math.min(totalPages, start + maxVisiblePages - 1);

    if (end - start + 1 < maxVisiblePages) {
      start = Math.max(1, end - maxVisiblePages + 1);
    }

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }, [pageNumber, totalPages, maxVisiblePages]);

  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="mt-4 flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onPageChange(pageNumber - 1)}
        disabled={pageNumber === 1}
        className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50"
      >
        Prev
      </button>

      {visiblePages.map((page) => (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          className={`min-w-[36px] rounded-[10px] border px-3 py-2 text-[13px] ${
            page === pageNumber
              ? 'border-[#059669] text-[#059669]'
              : 'border-[#e4e4e6] text-[#686868]'
          }`}
        >
          {page}
        </button>
      ))}

      <button
        type="button"
        onClick={() => onPageChange(pageNumber + 1)}
        disabled={pageNumber === totalPages}
        className="rounded-[10px] border border-[#059669] bg-[#059669] px-3 py-2 text-[13px] text-white disabled:opacity-50"
      >
        Next
      </button>
    </div>
  );
};

export default TablePagination;
