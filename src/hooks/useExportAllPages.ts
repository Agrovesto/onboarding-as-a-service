import { useCallback, useRef } from 'react';

export interface FetchPageResult<T> {
    rows: T[];
    totalPages: number;
}

export interface UseExportAllPagesOptions<T> {
    /** Fetches a single page. Page numbers are 1-indexed. */
    fetchPage: (pageNumber: number, pageSize: number) => Promise<FetchPageResult<T>>;
    /** Page size to request while looping (bigger = fewer round trips). */
    pageSize?: number;
    /** Safety cap so a bad `totalPages` value can't loop forever. */
    maxPages?: number;
}

/**
 * Generic helper for exporting paginated data as a single file.
 * Loops through every server page and concatenates the rows, regardless
 * of what page the table's own UI pagination is currently sitting on.
 */
export function useExportAllPages<T>({
    fetchPage,
    pageSize = 200,
    maxPages = 500,
}: UseExportAllPagesOptions<T>) {
    const isFetchingRef = useRef(false);

    const fetchAll = useCallback(async (): Promise<T[]> => {
        if (isFetchingRef.current) {
            throw new Error('An export is already in progress.');
        }
        isFetchingRef.current = true;
        try {
            const allRows: T[] = [];
            let currentPage = 1;
            let totalPages = 1;

            do {
                const result = await fetchPage(currentPage, pageSize);
                allRows.push(...result.rows);
                totalPages = result.totalPages > 0 ? result.totalPages : 1;
                currentPage += 1;
            } while (currentPage <= totalPages && currentPage <= maxPages);

            return allRows;
        } finally {
            isFetchingRef.current = false;
        }
    }, [fetchPage, pageSize, maxPages]);

    return { fetchAll };
}