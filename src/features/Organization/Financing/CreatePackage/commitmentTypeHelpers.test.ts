import { describe, expect, it } from 'vitest';

import {
  mapCommitmentValueFromApi,
  mapCommitmentValueToApi,
  resolveCommitmentTypeForApi,
  resolveCommitmentTypeFromDetail,
} from './commitmentTypeHelpers';

import { CommitmentType } from '@/utils/functions/Enums';

describe('commitmentTypeHelpers', () => {
  it('sends 0 when commitment is not required', () => {
    expect(resolveCommitmentTypeForApi(false, CommitmentType.PERCENTAGE_OF_TOTAL_VALUE)).toBe(0);
  });

  it('sends 1, 2, or 3 when commitment is required', () => {
    expect(resolveCommitmentTypeForApi(true, CommitmentType.STATIC_FEE)).toBe(1);
    expect(resolveCommitmentTypeForApi(true, CommitmentType.PERCENTAGE_OF_TOTAL_VALUE)).toBe(2);
    expect(resolveCommitmentTypeForApi(true, CommitmentType.CUSTOM)).toBe(3);
  });

  it('sends commitment values as entered for percentage and static', () => {
    expect(mapCommitmentValueToApi(CommitmentType.PERCENTAGE_OF_TOTAL_VALUE, '5')).toBe(5);
    expect(mapCommitmentValueToApi(CommitmentType.PERCENTAGE_OF_TOTAL_VALUE, '10')).toBe(10);
    expect(mapCommitmentValueToApi(CommitmentType.STATIC_FEE, '50000')).toBe(50000);
  });

  it('maps API commitment values back without scaling', () => {
    expect(mapCommitmentValueFromApi(CommitmentType.PERCENTAGE_OF_TOTAL_VALUE, 5)).toBe('5');
    expect(mapCommitmentValueFromApi(CommitmentType.STATIC_FEE, 50000)).toBe('50000');
  });

  it('resolves commitment type from API detail', () => {
    expect(resolveCommitmentTypeFromDetail(2, undefined)).toBe(2);
    expect(resolveCommitmentTypeFromDetail(undefined, 'Static Fee')).toBe(1);
    expect(resolveCommitmentTypeFromDetail(undefined, 'Percentage of Total Value')).toBe(2);
  });
});
