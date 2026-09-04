import { describe, expect, it } from 'vitest';

import { normalizeFarmerFarmList } from './index';

describe('normalizeFarmerFarmList', () => {
  it('returns the array when data is a farm list', () => {
    const farms = [{ id: 1, farmName: 'A' }] as never;
    expect(normalizeFarmerFarmList({ code: 'Ok', succeeded: true, message: '', data: farms })).toEqual(
      farms,
    );
  });

  it('returns [] when data is null (No record found)', () => {
    expect(
      normalizeFarmerFarmList({
        code: 'Agrovesto-003',
        succeeded: true,
        message: 'No record found',
        data: null,
      }),
    ).toEqual([]);
  });

  it('returns [] when response is undefined', () => {
    expect(normalizeFarmerFarmList(undefined)).toEqual([]);
  });

  it('unwraps a nested data array when present', () => {
    const farms = [{ id: 2, farmName: 'B' }] as never;
    expect(
      normalizeFarmerFarmList({
        code: 'Ok',
        succeeded: true,
        message: '',
        data: { data: farms } as never,
      }),
    ).toEqual(farms);
  });
});
