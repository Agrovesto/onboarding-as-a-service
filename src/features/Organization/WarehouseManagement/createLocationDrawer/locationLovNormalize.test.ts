import { describe, expect, it } from 'vitest';
import { labelFromLocationLovRow, normalizeLocationLovRows, resolveLovIdByLabel } from './locationLovNormalize';

describe('location LOV normalization', () => {
  it('uses the first available display field and fallback', () => {
    expect(labelFromLocationLovRow({ id: 1, name: '  State ' } as never)).toBe('State');
    expect(labelFromLocationLovRow({ id: 2, type: 'Cold store' } as never)).toBe('Cold store');
    expect(labelFromLocationLovRow({ id: 3 } as never)).toBe('Item 3');
  });

  it('normalizes rows and resolves labels case-insensitively', () => {
    const options = normalizeLocationLovRows([{ id: 1, name: 'Lagos' }, { id: 2, description: 'Kano' }] as never);
    expect(options).toEqual([{ id: 1, label: 'Lagos' }, { id: 2, label: 'Kano' }]);
    expect(resolveLovIdByLabel(' lagos ', options)).toBe(1);
    expect(resolveLovIdByLabel('unknown', options)).toBeNull();
    expect(resolveLovIdByLabel('', options)).toBeNull();
  });
});
