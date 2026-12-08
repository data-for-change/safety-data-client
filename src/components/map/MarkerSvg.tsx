import React from 'react';
import { divIcon, LatLngExpression } from 'leaflet';
import { Marker } from 'react-leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { getColors, getNumSeverity } from '../../utils';
import { Accident } from '../../types';
import {IconBike, IconBus, IconCar, IconEmpty, IconMotorcycle, IconQuestion, IconScooter, IconTruck, IconWalk } from './markers/';
import AccidentPopUp from './AccidentPopUp';

// const iconSize = {
//   iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
// };

const getPinSize = (isSmall: boolean) => ({
  width: isSmall ? 16.2 : 24.6,
  height: isSmall ? 20 : 30,
});

// The pin's tip is at the bottom-center of the SVG, so anchor the icon there
// to make the tip sit exactly on the accident's coordinates.
const customMarketIcon = (iconMarkup: any, isSmall: boolean = false) => {
  const { width, height } = getPinSize(isSmall);
  const res = divIcon({
    html: iconMarkup,
    className: 'ship-div-icon',
    iconSize: [width, height],
    iconAnchor: [width / 2, height],
    popupAnchor: [0, -height],
  });
  return res;
};

const getSVGPinByVehicleType = (VehicleType: string, color: string, isAccuratePos: boolean, isSmall :boolean = false) => {
  let pin;
  const { width, height } = getPinSize(isSmall);
  switch (VehicleType) {
    case 'הולך רגל':
      pin = <IconWalk fill={color} isAccuratePos={isAccuratePos} width={width} height={height} />;
      break;
    case 'רכב נוסעים פרטי':
    case 'מונית':
    case 'משא עד 3.5 טון - אחוד (טרנזיט)':
    case 'משא עד 3.5 טון - לא אחוד (טנדר)':
      pin = <IconCar fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
    case 'אופנוע עד 50 סמ"ק':
    case 'אופנוע 51 עד 125 סמ"ק':
    case 'אופנוע 126 עד 400 סמ"ק':
    case 'אופנוע 401 סמ"ק ומעלה':
      pin = <IconMotorcycle fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
    case 'אופניים':
      pin = <IconBike fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
    case 'אופניים חשמליים':
      pin = <IconBike fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
    case 'קורקינט חשמלי':
      pin = <IconScooter fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
    case 'אוטובוס':
    case 'אוטובוס זעיר':
      pin = <IconBus fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
    case 'משא 3.6 עד 9.9 טון':
    case 'משא 10.0 עד 12.0 טון':
    case 'משא 12.1 עד 15.9 טון':
    case 'משא 16.0 עד 33.9 טון':
    case 'משא 34.0+ טון':
      pin = <IconTruck fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
    default:
      pin = <IconQuestion fill={color} isAccuratePos={isAccuratePos} width={width} height={height}/>;
      break;
  }
  const iconMarkup = renderToStaticMarkup(
    pin,
  );
  const res = customMarketIcon(iconMarkup, isSmall);
  return res;
};

const getEmptyIcon = (color: string, isAccuratePos: boolean) => {
  const pin = <IconEmpty fill={color} isAccuratePos={isAccuratePos}/>;
  const iconMarkup = renderToStaticMarkup(
    pin,
  );
  const res = customMarketIcon(iconMarkup);
  return res;
};

interface IProps {
  data: Accident,
  casualties?: Accident[],
  position: LatLngExpression;
  language: string,
  colorBy : string,
  markerIconsType: string,
}
const MarkerSvg: React.FC<IProps> = (({
  data, casualties, position, language, colorBy, markerIconsType,
}) => {
  //const lPoint = new L.LatLng(data.latitude, data.longitude);
  const color = getColors(colorBy, data);
  const isAccuratePos = data.location_accuracy_hebrew === 'עיגון מדויק';
 
  const severity = getNumSeverity(data.injury_severity_hebrew);
  const isSmall = severity === 3; 
  const icon = (markerIconsType === 'general') ? getEmptyIcon(color, isAccuratePos)
    : getSVGPinByVehicleType(data.vehicle_vehicle_type_hebrew, color, isAccuratePos, isSmall);
  // console.log(data.vehicle_vehicle_type_hebrew);
  // const icon: L.Icon = setIconBySeverity(data.injury_severity_hebrew, useSmallMarkers);
  return (
    <Marker position={position} icon={icon}
      // @ts-ignore to allow custom props in Marker options
      severity={severity}
    >
      <AccidentPopUp data={data} casualties={casualties} language={language} />
    </Marker>
  );
});

export default MarkerSvg;
