const mongoose = require('mongoose');

// GeoJSON point ([longitude, latitude]) stored on incidents, requests, warehouses and volunteers.
const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false }
);

function toPoint({ lat, lng } = {}) {
  if (lat === undefined || lng === undefined) return undefined;
  return { type: 'Point', coordinates: [lng, lat] };
}

function fromPoint(point) {
  if (!point?.coordinates?.length) return null;
  return { lat: point.coordinates[1], lng: point.coordinates[0] };
}

// Great-circle distance in kilometres between two GeoJSON points.
function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const [lng1, lat1] = a.coordinates;
  const [lng2, lat2] = b.coordinates;
  const h =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Validation rules for the latitude and longitude fields of a form.
function coordinateRules(required) {
  return {
    lat: { type: 'number', required, min: -90, max: 90, label: required ? 'Map location' : 'Latitude' },
    lng: { type: 'number', required, min: -180, max: 180, label: required ? 'Map location' : 'Longitude' },
  };
}

module.exports = { pointSchema, toPoint, fromPoint, distanceKm, coordinateRules };
