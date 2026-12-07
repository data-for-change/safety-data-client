import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { Accident } from '../types';
import { useAccidentCasualties } from './useAccidentCasualties';

const fetchGetList = vi.hoisted(() => vi.fn());
vi.mock('../services/AccidentService', () => ({ default: { fetchGetList } }));
vi.mock('../stores/storeConfig', () => ({
  useStore: () => ({
    filterStore: {
      injurySeverity: {
        arrTypes: [{ filters: [111] }, { filters: [1194] }, { filters: [108], disabled: true }],
      },
    },
  }),
}));

const row = (overrides: Partial<Accident>): Accident => ({
  _id: 1, accident_year: '2023', accident_id: 9, provider_code: 1, injury_severity_hebrew: 'פצוע קשה', ...overrides,
} as Accident);

describe('useAccidentCasualties', () => {
  it('loads all casualties of the accident once, most severe first', async () => {
    fetchGetList.mockResolvedValue({
      data: [row({ _id: 1 }), row({ _id: 2, injury_severity_hebrew: 'הרוג' })],
    });
    const { result } = renderHook(() => useAccidentCasualties(row({ _id: 1 })));
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current!.map((x) => x._id)).toEqual([2, 1]);
    expect(fetchGetList).toHaveBeenCalledWith('?sy=2023&ey=2023&pc=1&aid=9&sev=111,1194', 'main');

    // reopening the popup uses the cache
    const again = renderHook(() => useAccidentCasualties(row({ _id: 2 })));
    expect(again.result.current).toHaveLength(2);
    expect(fetchGetList).toHaveBeenCalledTimes(1);
  });

  it('does not fetch when the server sent no accident id', () => {
    fetchGetList.mockClear();
    const { result } = renderHook(() => useAccidentCasualties(row({ accident_id: undefined })));
    expect(result.current).toBeNull();
    expect(fetchGetList).not.toHaveBeenCalled();
  });
});
