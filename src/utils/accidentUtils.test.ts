import { describe, it, expect } from 'vitest';
import { Accident } from '../types';
import {
  buildAccidentCasualtiesQuery, getAccidentKey, getPopupSeverityValues, groupCasualtiesByAccident,
  mergeCasualties,
} from './accidentUtils';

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

describe('getPopupSeverityValues', () => {
  const options = (moderateDisabled: boolean) => [
    { filters: [111], checked: true },
    { filters: [1194], checked: false },
    { filters: [108], checked: false, disabled: moderateDisabled },
  ];
  it('always includes killed and severely injured, whatever is checked', () => {
    expect(getPopupSeverityValues(options(true))).toEqual([111, 1194]);
  });
  it('includes moderately injured only when that option is enabled (city selected)', () => {
    expect(getPopupSeverityValues(options(false))).toEqual([111, 1194, 108]);
  });
  it('does not depend on the order of the options', () => {
    const [killed, severe, moderate] = options(true);
    expect(getPopupSeverityValues([moderate, severe, killed])).toEqual([1194, 111]);
  });
});

describe('buildAccidentCasualtiesQuery', () => {
  it('filters by year, provider, accident id and severity', () => {
    expect(buildAccidentCasualtiesQuery(row({ accident_id: 55, provider_code: 1 }), [111, 1194]))
      .toBe('?sy=2023&ey=2023&pc=1&aid=55&sev=111,1194');
  });
  it('returns null when the server sent no accident id', () => {
    expect(buildAccidentCasualtiesQuery(row({}), [111])).toBeNull();
  });
});

describe('mergeCasualties', () => {
  it('adds casualties from the map that the loaded list lacks, most severe first', () => {
    const loaded = [row({ _id: 1, injury_severity_hebrew: 'פצוע קשה' })];
    const onMap = [row({ _id: 1 }), row({ _id: 2, injury_severity_hebrew: 'הרוג' })];
    expect(mergeCasualties(loaded, onMap).map((x) => x._id)).toEqual([2, 1]);
  });
});
