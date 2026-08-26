import { useCallback, useEffect, useState } from 'react';

import { useInputFinancingScopedParams } from '@/features/shared/InputFinancing/hooks/useInputFinancingScopedParams';
import { getRepaymentLedgerForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import type { RepaymentLedgerItem } from '@/services/organization/input-financing/inputfinancing.service.types';

const DEFAULT_PAGE_SIZE = 20;

export interface UseRepaymentLedgerResult {
  /** Ledger rows from the API. */
  ledger: RepaymentLedgerItem[];
  /** Whether the ledger request is in flight. */
  loading: boolean;
  /** User-facing error when the fetch fails. */
  error: string | null;
  /** Current page number (1-based). */
  pageNumber: number;
  /** Total pages reported by the API. */
  totalPages: number;
  /** Updates the current page and re-fetches. */
  setPageNumber: (page: number) => void;
  /** Re-fetches the repayment ledger for the current page. */
  refresh: () => Promise<void>;
}

/**
 * Loads the paginated repayment ledger for an input-financing subscription.
 *
 * @param subscriptionId - Target subscription id.
 * @param enabled - When false, skips fetching until enabled becomes true.
 * @returns Ledger rows, pagination state, loading/error state, and refresh helper.
 */
export const useRepaymentLedger = (
  subscriptionId: number,
  enabled: boolean = true,
): UseRepaymentLedgerResult => {
  const scopedParams = useInputFinancingScopedParams();
  const [ledger, setLedger] = useState<RepaymentLedgerItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  const refresh = useCallback(async (): Promise<void> => {
    if (
      !enabled ||
      !scopedParams ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      setLedger([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await getRepaymentLedgerForInputFinancing(
        {
          ...scopedParams,
          pageNumber,
          pageSize: DEFAULT_PAGE_SIZE,
        },
        subscriptionId,
      );
      if (!response.succeeded) {
        setLedger([]);
        setError(response.message || 'Unable to load repayment ledger.');
        return;
      }
      setLedger(Array.isArray(response.data) ? response.data : []);
      setTotalPages(response.totalPages > 0 ? response.totalPages : 1);
    } catch (fetchError) {
      console.error('Failed to fetch repayment ledger', fetchError);
      setLedger([]);
      setError('Unable to load repayment ledger.');
    } finally {
      setLoading(false);
    }
  }, [enabled, pageNumber, scopedParams, subscriptionId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    ledger,
    loading,
    error,
    pageNumber,
    totalPages,
    setPageNumber,
    refresh,
  };
};
