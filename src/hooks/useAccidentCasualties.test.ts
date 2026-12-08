import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { Accident } from '../types';
import { clearAccidentCasualtiesCache, useAccidentCasualties } from './useAccidentCasualties';

const fetchInvolvedList = vi.hoisted(() => vi.fn());
vi.mock('../services/AccidentService', () => ({ default: { fetchInvolvedList } }));
const store = vi.hoisted(() => ({
  filterStore: {
    popupSeverityValues: [111, 1194] as number[],
    severityStore: {
      injurySeverity: {
        arrTypes: [{ filters: [111] }, { filters: [1194] }, { filters: [108], disabled: false }],
      },
    },
  },
}));
vi.mock('../stores/storeConfig', () => ({ useStore: () => store }));

const row = (overrides: Partial<Accident>): Accident => ({
  _id: 1, accident_year: '2023', accident_id: 9, provider_code: 1, injury_severity_hebrew: 'פצוע קשה', ...overrides,
} as Accident);

describe('useAccidentCasualties', () => {
  beforeEach(() => {
    clearAccidentCasualtiesCache();
    fetchInvolvedList.mockReset();
  });

  it('loads all casualties of the accident once, most severe first', async () => {
    fetchInvolvedList.mockResolvedValue({
      data: [row({ _id: 1 }), row({ _id: 2, injury_severity_hebrew: 'הרוג' })],
    });
    const { result } = renderHook(() => useAccidentCasualties(row({ _id: 1 })));
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current!.map((x) => x._id)).toEqual([2, 1]);
    expect(fetchInvolvedList).toHaveBeenCalledWith('?sy=2023&ey=2023&pc=1&aid=9&sev=111,1194', null);

    // another popup of the same accident uses the cache
    const again = renderHook(() => useAccidentCasualties(row({ _id: 2 })));
    expect(again.result.current).toHaveLength(2);
    expect(fetchInvolvedList).toHaveBeenCalledTimes(1);
  });

  it('uses the severities fixed at the last submit, not the live sidebar', () => {
    fetchInvolvedList.mockReturnValue(new Promise(() => {}));
    // the sidebar now allows moderate, but the last submit didn't
    renderHook(() => useAccidentCasualties(row({})));
    expect(fetchInvolvedList.mock.calls[0][0]).toContain('&sev=111,1194');
  });

  it('never shows the previous accident list when the popup is reused for another accident', async () => {
    fetchInvolvedList.mockResolvedValueOnce({ data: [row({ _id: 1 }), row({ _id: 2 })] });
    const { result, rerender } = renderHook(({ x }) => useAccidentCasualties(x), {
      initialProps: { x: row({ _id: 1 }) },
    });
    await waitFor(() => expect(result.current).toHaveLength(2));

    // the next accident's load fails
    fetchInvolvedList.mockResolvedValueOnce([]);
    rerender({ x: row({ _id: 5, accident_id: 77 }) });
    expect(result.current).toBeNull();
    await waitFor(() => expect(fetchInvolvedList).toHaveBeenCalledTimes(2));
    expect(result.current).toBeNull();
  });

  it('does not fetch when the server sent no accident id', () => {
    const { result } = renderHook(() => useAccidentCasualties(row({ accident_id: undefined })));
    expect(result.current).toBeNull();
    expect(fetchInvolvedList).not.toHaveBeenCalled();
  });
});
