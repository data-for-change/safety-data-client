/* eslint-disable react/jsx-one-expression-per-line */
/* eslint-disable space-before-blocks */
import React, { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Popup } from 'react-leaflet';
import { Popup as LeafletPopup } from 'leaflet';
import { observer } from 'mobx-react';
import { useAccidentCasualties } from '../../hooks/useAccidentCasualties';
import { mergeCasualties } from '../../utils/accidentUtils';
import { Accident } from '../../types';

interface IProps {
  data: Accident,
  // casualties of the same accident that match the current filters (including data)
  casualties?: Accident[],
  language: string
}

const casualtyText = (c: Accident) => [
  c.injured_type_hebrew,
  c.injury_severity_hebrew,
  c.vehicle_vehicle_type_hebrew,
  c.sex_hebrew,
  c.age_group_hebrew,
  c.population_type_hebrew,
].filter((v) => v !== undefined && v !== null && v !== '').join(', ');

const pStyle = {
  color: '#004ba0',
};

/** Who: one line for a single casualty, or a numbered list of all casualties. */
const CasualtiesList: React.FC<{ x: Accident, casualties?: Accident[], onChange: () => void }> = observer(
  ({ x, casualties, onChange }) => {
    const { t } = useTranslation();
    // casualties that match the current filters (already loaded for the map)
    const filtered = (casualties && casualties.length > 0) ? casualties : [x];
    // all injured casualties of the accident, loaded when the popup opens
    const all = useAccidentCasualties(x);
    const list = all ? mergeCasualties(all, filtered) : filtered;
    const filteredIds = new Set(filtered.map((c) => c._id));
    // mark casualties that match the filters only when the list has others too
    const markFiltered = list.some((c) => !filteredIds.has(c._id));

    // the popup doesn't resize itself when its content changes
    const contentKey = `${list.map((c) => c._id).join(',')}|${markFiltered}`;
    useEffect(() => { onChange(); }, [contentKey, onChange]);

    if (list.length === 1) {
      return <div><span style={pStyle}>{t('Who')}: </span>{casualtyText(list[0])}</div>;
    }
    return (
      <div>
        <span style={pStyle}>{t('casualties')} ({list.length}): </span>
        <ol style={{ margin: 0, paddingInlineStart: '20px' }}>
          {list.map((c) => (
            <li key={c._id} style={markFiltered && filteredIds.has(c._id) ? { fontWeight: 'bold' } : undefined}>
              {casualtyText(c)}
            </li>
          ))}
        </ol>
        {markFiltered && <div style={{ fontSize: '12px' }}>{t('BoldMatchesFilter')}</div>}
      </div>
    );
  });

const AccidentsPopUp: React.FC<IProps> = (({ data: x, casualties, language }) => {
  const { t } = useTranslation();
  const popupRef = useRef<LeafletPopup>(null);
  const updatePopup = useCallback(() => { popupRef.current?.update(); }, []);
  if (x.injured_type_hebrew !== undefined) {
    return (
      <Popup ref={popupRef}>
        <div style={{fontSize: '14px'}} className={`text${language}`}>
          <div><span style={pStyle}>{t('When')}: </span>{x.accident_timestamp.slice(0, 16)}, {x.day_in_week_hebrew}, {x.day_night_hebrew}</div>
          <CasualtiesList x={x} casualties={casualties} onChange={updatePopup} />
          <div><span style={pStyle}>{t('Where')}: </span> 
            {x.accident_yishuv_name ? `${x.accident_yishuv_name}, ` : ''}
            {x.street1_hebrew ? `${x.street1_hebrew}, ` : ''}
            {x.street2_hebrew ? `${x.street2_hebrew}, ` : ''}
            {x.road1 ? `${t('Road')} ${x.road1}, ` : ''}
            {x.road2 ? `${x.road2}, ` : ''}
            {x.road_segment_name ? `${x.road_segment_name}, ` : ''}
            {x.road_type_hebrew}
            {x.location_accuracy_hebrew ? ` (${x.location_accuracy_hebrew})` : ''}
          </div>
          <div><span style={pStyle}>{t('What')}: </span>{x.accident_type_hebrew} ({x.vehicles})</div>
          <div><span style={pStyle}>{t('WhatRoad')}: </span>{x.speed_limit_hebrew ? `${x.speed_limit_hebrew}, ` : ''}{x.multi_lane_hebrew ? `${x.multi_lane_hebrew}, ` : ''}{x.one_lane_hebrew ? `${x.one_lane_hebrew}, ` : ''}{x.road_width_hebrew ? `${x.road_width_hebrew} ` : ''}</div>
        </div>
      </Popup>
    );
  }
  return null;
});
export default AccidentsPopUp;