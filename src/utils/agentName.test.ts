import { describe, expect, it } from 'vitest';

import { formatDateOfBirthForEditApi, namesMatchIgnoreCase, splitAgentDisplayName } from './agentName';

describe('agent name helpers', () => {
  it.each([
    ['', ['', '', '']],
    ['Ada', ['Ada', '', '']],
    ['Ada Lovelace', ['Ada', '', 'Lovelace']],
    ['  Ada   Byron   Lovelace ', ['Ada', 'Byron', 'Lovelace']],
  ])('splits %j', (input, expected) => {
    const result = splitAgentDisplayName(input);
    expect([result.firstName, result.middleName, result.lastName]).toEqual(expected);
  });

  it('formats valid dates and leaves invalid values unchanged', () => {
    expect(formatDateOfBirthForEditApi('1990-02-03')).toBe('03-02-1990');
    expect(formatDateOfBirthForEditApi('')).toBe('');
    expect(formatDateOfBirthForEditApi('03/02/1990')).toBe('03/02/1990');
  });

  it('matches names ignoring case and whitespace', () => {
    expect(namesMatchIgnoreCase(' Ada ', 'ada')).toBe(true);
    expect(namesMatchIgnoreCase('Ada', 'Adebayo')).toBe(false);
  });
});
