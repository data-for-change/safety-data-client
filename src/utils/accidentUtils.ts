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
