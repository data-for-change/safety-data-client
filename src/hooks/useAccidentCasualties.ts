import { useEffect, useState } from 'react';
import AccidentService from '../services/AccidentService';
import { useStore } from '../stores/storeConfig';
import { Accident } from '../types';
import {
  buildAccidentCasualtiesQuery, getAccidentKey, getPopupSeverityValues, groupCasualtiesByAccident,
} from '../utils/accidentUtils';

// accident query -> casualties, so reopening a popup doesn't fetch again
const MAX_CACHE_SIZE = 500;
const cache = new Map<string, Accident[]>();

/** for tests */
export const clearAccidentCasualtiesCache = () => cache.clear();

const cacheSet = (query: string, casualties: Accident[]) => {
  if (cache.size >= MAX_CACHE_SIZE) cache.clear();
  cache.set(query, casualties);
};

/**
 * All injured casualties of the accident of x, loaded from the server
 * regardless of the sidebar filters, with the severities fixed at the last
 * submit (see FilterStore.popupSeverityValues).
 * Returns null until loaded, or if it can't be loaded (e.g. the server
 * doesn't send accident_id yet) - then the caller shows the casualties it has.
 */
export const useAccidentCasualties = (x: Accident): Accident[] | null => {
  const { filterStore } = useStore();
  const severityValues = filterStore.popupSeverityValues.length > 0
    ? filterStore.popupSeverityValues
    : getPopupSeverityValues(filterStore.severityStore.injurySeverity.arrTypes);
  const query = buildAccidentCasualtiesQuery(x, severityValues);
  // the loaded list together with the query it belongs to, so a popup reused for
  // another accident never shows the previous accident's list
  const [loaded, setLoaded] = useState<{ query: string, list: Accident[] } | null>(null);

  useEffect(() => {
    if (!query || cache.has(query)) return undefined;
    let cancelled = false;
    AccidentService.fetchInvolvedList(query, null)
      .then((res) => {
        if (cancelled || !Array.isArray(res?.data) || res.data.length === 0) return;
        const list = groupCasualtiesByAccident(res.data).get(getAccidentKey(x)) ?? res.data;
        cacheSet(query, list);
        setLoaded({ query, list });
      })
      .catch((error) => console.error('Failed to load accident casualties:', error));
    return () => { cancelled = true; };
  }, [query]);

  if (!query) return null;
  if (loaded && loaded.query === query) return loaded.list;
  return cache.get(query) ?? null;
};
