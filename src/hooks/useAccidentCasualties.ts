import { useEffect, useState } from 'react';
import AccidentService from '../services/AccidentService';
import { useStore } from '../stores/storeConfig';
import { Accident } from '../types';
import {
  buildAccidentCasualtiesQuery, getAccidentKey, getPopupSeverityValues, groupCasualtiesByAccident,
} from '../utils/accidentUtils';

// accident query -> casualties, so reopening a popup doesn't fetch again
const cache = new Map<string, Accident[]>();

/**
 * All injured casualties of the accident of x, loaded from the server
 * regardless of the sidebar filters (except the moderate-injured rule).
 * Returns null until loaded, or if it can't be loaded (e.g. the server
 * doesn't send accident_id yet) - then the caller shows the casualties it has.
 */
export const useAccidentCasualties = (x: Accident): Accident[] | null => {
  const { filterStore } = useStore();
  const query = buildAccidentCasualtiesQuery(
    x, getPopupSeverityValues(filterStore.injurySeverity.arrTypes),
  );
  const [casualties, setCasualties] = useState<Accident[] | null>(
    query ? cache.get(query) ?? null : null,
  );

  useEffect(() => {
    if (!query) return undefined;
    if (cache.has(query)) {
      setCasualties(cache.get(query)!);
      return undefined;
    }
    let cancelled = false;
    AccidentService.fetchGetList(query, 'main')
      .then((res) => {
        if (cancelled || !Array.isArray(res?.data) || res.data.length === 0) return;
        const sorted = groupCasualtiesByAccident(res.data).get(getAccidentKey(x)) ?? res.data;
        cache.set(query, sorted);
        setCasualties(sorted);
      })
      .catch((error) => console.error('Failed to load accident casualties:', error));
    return () => { cancelled = true; };
  }, [query]);

  return casualties;
};
