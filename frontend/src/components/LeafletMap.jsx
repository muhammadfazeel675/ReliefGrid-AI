import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { MapContainer, Marker, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';

// Leaflet map on OpenStreetMap tiles (S2-6). Load it through MapView, which fetches this file
// and the Leaflet library only when a page shows a map.
const PAKISTAN = [30.4, 69.4];

// Coloured pin with a letter, so severity does not depend on colour alone. The name is what
// screen readers announce; it is set as an attribute because it can contain text typed by users.
function pin(color, letter = '', name = 'Selected location') {
  const box = document.createElement('div');
  box.innerHTML = `<svg role="img" width="30" height="40" viewBox="0 0 30 40"><path d="M15 39C15 39 28 24 28 14A13 13 0 1 0 2 14C2 24 15 39 15 39Z" fill="${color}" stroke="#fff" stroke-width="2"/><text x="15" y="19" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="sans-serif">${letter}</text></svg>`;
  box.firstChild.setAttribute('aria-label', name);
  return L.divIcon({
    className: '',
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -38],
    tooltipAnchor: [0, -36],
    html: box,
  });
}

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

// Brings the markers into view when the first ones arrive, and follows a single picked point.
function View({ markers, follow }) {
  const map = useMap();
  const fitted = useRef(false);
  const only = follow && markers[0];
  useEffect(() => {
    if (only) map.setView([only.lat, only.lng], Math.max(map.getZoom(), 9));
  }, [map, only?.lat, only?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (follow || fitted.current || !markers.length) return;
    fitted.current = true;
    map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng])), { padding: [60, 60], maxZoom: 9 });
  }, [map, markers, follow]);
  return null;
}

export default function LeafletMap({ markers = [], onPick, follow = false, className = 'h-72', label }) {
  return (
    <div role="region" aria-label={label} className={`relative isolate overflow-hidden rounded-md border border-slate-300 ${className}`}>
      <MapContainer center={PAKISTAN} zoom={5} scrollWheelZoom={!onPick} className="h-full w-full">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        {onPick && <ClickHandler onPick={onPick} />}
        <View markers={markers} follow={follow} />
        {markers.map((m) => (
          <Marker key={m.id} position={[m.lat, m.lng]} icon={pin(m.color || '#1d4ed8', m.letter, m.name)}>
            {m.tooltip && <Tooltip direction="top">{m.tooltip}</Tooltip>}
            {m.popup && <Popup minWidth={220}>{m.popup}</Popup>}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
