import { useCallback, useEffect, useState } from 'react';

import { useInputFinancingScopedParams } from '@/features/shared/InputFinancing/hooks/useInputFinancingScopedParams';
import { getRepaymentScheduleForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import type { RepaymentScheduleItem } from '@/services/organization/input-financing/inputfinancing.service.types';

export interface UseRepaymentScheduleResult {
  /** Installment schedule rows from the API. */
  schedule: RepaymentScheduleItem[];
  /** Whether the schedule request is in flight. */
  loading: boolean;
  /** User-facing error when the fetch fails. */
  error: string | null;
  /** Re-fetches the repayment schedule. */
  refresh: () => Promise<void>;
}

/**
 * Loads the repayment schedule for an input-financing subscription.
 *
 * @param subscriptionId - Target subscription id.
 * @param enabled - When false, skips fetching until enabled becomes true.
 * @returns Schedule rows, loading/error state, and a refresh helper.
 */
export const useRepaymentSchedule = (
  subscriptionId: number,
  enabled: boolean = true,
): UseRepaymentScheduleResult => {
  const scopedParams = useInputFinancingScopedParams();
  const [schedule, setSchedule] = useState<RepaymentScheduleItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (): Promise<void> => {
    if (
      !enabled ||
      !scopedParams ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      setSchedule([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await getRepaymentScheduleForInputFinancing(
        scopedParams,
        subscriptionId,
      );
      if (!response.succeeded) {
        setSchedule([]);
        setError(response.message || 'Unable to load repayment schedule.');
        return;
      }
      setSchedule(Array.isArray(response.data) ? response.data : []);
    } catch (fetchError) {
      console.error('Failed to fetch repayment schedule', fetchError);
      setSchedule([]);
      setError('Unable to load repayment schedule.');
    } finally {
      setLoading(false);
    }
  }, [enabled, scopedParams, subscriptionId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { schedule, loading, error, refresh };
};
