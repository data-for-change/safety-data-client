/* eslint-disable react/jsx-one-expression-per-line */
/* eslint-disable space-before-blocks */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Popup } from 'react-leaflet';
import { Accident } from '../../types';

interface IProps {
  data: Accident,
  // all casualties of the accident this casualty belongs to (including data)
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

const AccidentsPopUp: React.FC<IProps> = (({ data: x, casualties, language }) => {
  const pStyle = {
    color: '#004ba0',
  };
  const { t } = useTranslation();
  const allCasualties = (casualties && casualties.length > 0) ? casualties : [x];
  if (x.injured_type_hebrew !== undefined) {
    return (
      <Popup>
        <div style={{fontSize: '14px'}} className={`text${language}`}>
          <div><span style={pStyle}>{t('When')}: </span>{x.accident_timestamp.slice(0, 16)}, {x.day_in_week_hebrew}, {x.day_night_hebrew}</div>
          {allCasualties.length === 1 ? (
            <div><span style={pStyle}>{t('Who')}: </span>{casualtyText(x)}</div>
          ) : (
            <div>
              <span style={pStyle}>{t('casualties')} ({allCasualties.length}): </span>
              <ol style={{ margin: 0, paddingInlineStart: '20px' }}>
                {allCasualties.map((c) => (
                  <li key={c._id} style={c._id === x._id ? { fontWeight: 'bold' } : undefined}>
                    {casualtyText(c)}
                  </li>
                ))}
              </ol>
            </div>
          )}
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