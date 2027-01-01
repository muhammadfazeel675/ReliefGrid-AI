import { useState } from 'react';
import FormField from './FormField';
import MapView from './MapView';

const round = (n) => String(Math.round(n * 100000) / 100000);

/** Coordinates of a form as numbers, or left out when no pin was dropped. */
export function coordinates({ lat, lng }) {
  return lat === '' || lng === '' ? {} : { lat: Number(lat), lng: Number(lng) };
}

/** Validation for the pin: required, or optional but complete. */
export function pinRules(required) {
  return [
    (_, { lat, lng }) => {
      if (lat === '' && lng === '') return required ? 'Drop a pin on the map' : '';
      const ok = lat !== '' && lng !== '' && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lng)) <= 180;
      return ok ? '' : 'Enter a latitude between -90 and 90 and a longitude between -180 and 180';
    },
  ];
}

// Map pin picker (S2-3): click the map, use the device's location, or type the coordinates
// (which also makes it usable with a keyboard).
export default function LocationPicker({ lat, lng, onChange, error, required, legend = 'Map location' }) {
  const [message, setMessage] = useState('');
  const pick = (p) => onChange({ lat: round(p.lat), lng: round(p.lng) });
  const placed = lat !== '' && lng !== '' && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  function locate() {
    if (!navigator.geolocation) {
      setMessage('This device cannot share its location. Click the map instead.');
      return;
    }
    setMessage('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMessage('');
        pick({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => setMessage('Your location is not available. Click the map instead.'),
      { timeout: 10000 }
    );
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-slate-800">
        {legend}
        {required ? (
          <span className="text-red-700" aria-hidden="true">
            {' '}
            *
          </span>
        ) : (
          <span className="font-normal text-slate-600"> (optional)</span>
        )}
      </legend>
      <p className="text-xs text-slate-600">Click the map to drop a pin, or enter the coordinates below it.</p>
      <MapView label="Map location picker" markers={placed ? [{ id: 'pin', lat: Number(lat), lng: Number(lng) }] : []} follow onPick={pick} />
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Latitude" type="number" step="any" value={lat} onChange={(e) => onChange({ lat: e.target.value })} />
        <FormField label="Longitude" type="number" step="any" value={lng} onChange={(e) => onChange({ lng: e.target.value })} />
      </div>
      <button type="button" onClick={locate} className="text-sm font-medium text-brand-700 underline">
        Use my current location
      </button>
      {message && (
        <p role="status" className="text-sm text-slate-700">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </fieldset>
  );
}
