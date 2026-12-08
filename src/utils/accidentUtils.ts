import { Accident } from '../types';
import { getNumSeverity } from './mapUtils';

/**
 * Key that identifies the accident a casualty row belongs to.
 * Rows from the server are one per casualty; accident_id, accident_year and
 * provider_code identify the accident. Older server versions don't send
 * accident_id, so fall back to the casualty's own id (one casualty per accident).
 */
export const getAccidentKey = (x: Accident): string => {
  if (x.accident_id === undefined || x.accident_id === null) {
    return `casualty-${x._id}`;
  }
  return `${x.provider_code}-${x.accident_year}-${x.accident_id}`;
};

/**
 * Group casualty rows by accident. Each group is sorted by severity
 * (killed first, then severely injured, then the rest).
 */
export const groupCasualtiesByAccident = (rows: Accident[]): Map<string, Accident[]> => {
  const groups = new Map<string, Accident[]>();
  rows.forEach((x) => {
    const key = getAccidentKey(x);
    const group = groups.get(key);
    if (group) group.push(x);
    else groups.set(key, [x]);
  });
  groups.forEach((group) => {
    if (group.length > 1) {
      group.sort((a, b) => getNumSeverity(a.injury_severity_hebrew)
        - getNumSeverity(b.injury_severity_hebrew));
    }
  });
  return groups;
};

/** Sort casualties by severity: killed first, then severely injured, then the rest. */
export const sortBySeverity = (rows: Accident[]): Accident[] => [...rows].sort(
  (a, b) => getNumSeverity(a.injury_severity_hebrew) - getNumSeverity(b.injury_severity_hebrew),
);

/**
 * All casualties of an accident loaded from the server, plus any casualty already
 * on the map that the server list lacks (e.g. loaded with other severities),
 * so the clicked casualty is never missing from its own popup.
 */
export const mergeCasualties = (loaded: Accident[], onMap: Accident[]): Accident[] => {
  const ids = new Set(loaded.map((c) => c._id));
  return sortBySeverity([...loaded, ...onMap.filter((c) => !ids.has(c._id))]);
};

/**
 * Severity filter values to use when loading all casualties of one accident
 * for the map popup: killed and severely injured always; moderately injured
 * only when the moderate option is enabled (it is enabled only when a city is
 * selected), same rule as the sidebar filter.
 * Values are taken from the severity filter options, in their order:
 * [killed, severely injured, moderately injured].
 */
export const getPopupSeverityValues = (
  severityOptions: { filters: number[], disabled?: boolean }[],
): number[] => severityOptions
  .filter((opt, index) => index < 2 || (index === 2 && !opt.disabled))
  .flatMap((opt) => opt.filters);

/**
 * Query string for /involved that returns all casualties of the accident of x
 * with the given severities, or null if x has no accident id (older server).
 * accident_id is unique per provider and year, so all three are sent.
 */
export const buildAccidentCasualtiesQuery = (x: Accident, severityValues: number[]): string | null => {
  if (x.accident_id === undefined || x.accident_id === null
    || x.provider_code === undefined || x.provider_code === null) {
    return null;
  }
  let query = `?sy=${x.accident_year}&ey=${x.accident_year}&pc=${x.provider_code}&aid=${x.accident_id}`;
  if (severityValues.length > 0) query += `&sev=${severityValues.join(',')}`;
  return query;
};
