import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';

import type { SubscriberDetailLocationState } from '../types/subscriberDetailTypes';

import { useInputFinancingContext } from '@/features/shared/InputFinancing/config/InputFinancingContext';
import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';
import {
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { getSubscriptionDetailForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectActiveOrganizationCode } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { SubscriberType } from '@/utils/functions/Enums';

/**
 * Loads and exposes organization POV subscriber detail state.
 * Must be used under `InputFinancingProvider` with pov="organization".
 *
 * @returns Subscription detail state, derived fields, and reload handler.
 */
export const useOrganizationSubscriberDetail = () => {
  const { subscriptionId: subscriptionIdParam } = useParams<{ subscriptionId: string }>();
  const businessCode = useAppSelector(selectBusinessCode);
  const organizationCode = useAppSelector(selectActiveOrganizationCode);
  const { getListPath } = useInputFinancingContext();

  const [searchParams] = useSearchParams();
  const location = useLocation();
  const locationState = (location.state ?? {}) as SubscriberDetailLocationState;

  const subscriptionId = Number(subscriptionIdParam);
  const viewTypeParam = searchParams.get('viewType');
  const viewType: SubscriberType =
    viewTypeParam != null ? Number(viewTypeParam) : SubscriberType.ACTIVE;

  const [detail, setDetail] = useState<GetSubscriptionDetailForInputFinancingResponse['data'] | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const statusTab = useMemo((): SubscriberStatusTab | null => {
    const match = Object.entries(SUBSCRIBER_STATUS_TO_VIEW_TYPE).find(
      ([, subscriberViewType]) => subscriberViewType === viewType,
    );
    return match?.[0] != null ? (match[0] as SubscriberStatusTab) : null;
  }, [viewType]);

  const statusLabel = useMemo((): string => {
    if (statusTab == null) return '—';
    return SUBSCRIBER_STATUS_LABELS[statusTab];
  }, [statusTab]);

  const subscriberName = detail?.subscriber.name ?? locationState.subscriberName ?? '—';
  const subscriberUserId = locationState.subscriberUserId ?? '';

  const packageName = useMemo((): string => {
    const fromApi = detail?.package?.packageName ?? detail?.subscriber.package;
    return fromApi ?? locationState.packageName ?? '—';
  }, [detail?.package?.packageName, detail?.subscriber.package, locationState.packageName]);

  const listPath = getListPath();
  const isValidSubscriptionId = Number.isFinite(subscriptionId) && subscriptionId > 0;

  const loadDetail = useCallback(async (): Promise<void> => {
    if (!businessCode || !organizationCode || !isValidSubscriptionId) {
      setDetail(null);
      setLoading(false);
      setError('Invalid subscription.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await getSubscriptionDetailForInputFinancing(
        { businessCode, organizationCode },
        subscriptionId,
        viewType,
      );
      if (!response.succeeded) {
        setDetail(null);
        setError(response.message || 'Unable to load subscription detail.');
        return;
      }
      setDetail(response.data);
    } catch (fetchError) {
      console.error('Failed to fetch subscription detail', fetchError);
      setDetail(null);
      setError('Unable to load subscription detail.');
    } finally {
      setLoading(false);
    }
  }, [businessCode, organizationCode, isValidSubscriptionId, subscriptionId, viewType]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return {
    businessCode: businessCode ?? '',
    organizationCode,
    subscriptionId,
    viewType,
    statusTab,
    statusLabel,
    detail,
    loading,
    error,
    subscriberName,
    subscriberUserId,
    packageName,
    listPath,
    isValidSubscriptionId,
    loadDetail,
  };
};
