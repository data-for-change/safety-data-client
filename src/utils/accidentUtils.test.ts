import { describe, it, expect } from 'vitest';
import { Accident } from '../types';
import { getAccidentKey, groupCasualtiesByAccident } from './accidentUtils';

const row = (overrides: Partial<Accident>): Accident => ({
  _id: 1,
  accident_year: '2023',
  injury_severity_hebrew: 'פצוע קשה',
  ...overrides,
} as Accident);

describe('getAccidentKey', () => {
  it('uses provider code, year and accident id', () => {
    expect(getAccidentKey(row({ accident_id: 55, provider_code: 1 }))).toBe('1-2023-55');
  });
  it('falls back to the casualty id when accident id is missing', () => {
    expect(getAccidentKey(row({ _id: 7 }))).toBe('casualty-7');
  });
});

describe('groupCasualtiesByAccident', () => {
  it('groups casualties of the same accident, most severe first', () => {
    const rows = [
      row({ _id: 1, accident_id: 10, provider_code: 1, injury_severity_hebrew: 'פצוע קשה' }),
      row({ _id: 2, accident_id: 10, provider_code: 1, injury_severity_hebrew: 'הרוג' }),
      row({ _id: 3, accident_id: 11, provider_code: 1 }),
      // same accident id but another provider is another accident
      row({ _id: 4, accident_id: 10, provider_code: 3 }),
    ];
    const groups = groupCasualtiesByAccident(rows);
    expect(groups.size).toBe(3);
    expect(groups.get('1-2023-10')!.map((x) => x._id)).toEqual([2, 1]);
    expect(groups.get('1-2023-11')!.map((x) => x._id)).toEqual([3]);
    expect(groups.get('3-2023-10')!.map((x) => x._id)).toEqual([4]);
  });
  it('keeps every casualty separate when the server sends no accident id', () => {
    const groups = groupCasualtiesByAccident([row({ _id: 1 }), row({ _id: 2 })]);
    expect(groups.size).toBe(2);
  });
});
