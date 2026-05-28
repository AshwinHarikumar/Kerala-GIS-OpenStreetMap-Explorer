/**
 * helpers.js — Utility functions for GeoJSON export, CSV export, coordinate formatting.
 */

/**
 * Convert features array to GeoJSON FeatureCollection.
 * @param {Array} features - Array of { id, lat, lon, name, tags }
 * @param {string} layerLabel - Human-readable layer name
 * @returns {object} GeoJSON FeatureCollection
 */
export function toGeoJSON(features, layerLabel) {
  return {
    type: 'FeatureCollection',
    name: layerLabel,
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:EPSG::4326' },
    },
    features: features.map((f) => ({
      type: 'Feature',
      properties: {
        osm_id: f.id,
        name: f.name,
        layer: layerLabel,
        ...f.tags,
      },
      geometry: {
        type: 'Point',
        coordinates: [f.lon, f.lat],
      },
    })),
  };
}

/**
 * Convert features array to CSV string.
 * Columns: name, latitude, longitude, osm_id, category, + common tags.
 * @param {Array} features - Array of { id, lat, lon, name, tags }
 * @param {string} layerLabel - Layer name to use as category
 * @returns {string} CSV content
 */
export function toCSV(features, layerLabel) {
  // Collect all unique tag keys across features (limit to common ones)
  const commonTags = [
    'addr:full', 'addr:street', 'addr:city', 'addr:postcode',
    'phone', 'website', 'opening_hours', 'operator',
    'religion', 'denomination', 'healthcare:speciality',
  ];

  // Only include tags that actually appear in the data
  const presentTags = commonTags.filter(tag =>
    features.some(f => f.tags?.[tag])
  );

  const headers = ['name', 'latitude', 'longitude', 'osm_id', 'category', ...presentTags];
  const csvRows = [headers.join(',')];

  for (const f of features) {
    const row = [
      escapeCSV(f.name),
      f.lat,
      f.lon,
      f.id,
      escapeCSV(layerLabel),
      ...presentTags.map(tag => escapeCSV(f.tags?.[tag] || '')),
    ];
    csvRows.push(row.join(','));
  }

  return csvRows.join('\n');
}

/**
 * Escape a value for CSV (wrap in quotes if it contains commas, quotes, or newlines).
 */
function escapeCSV(value) {
  const str = String(value || '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Trigger a file download in the browser.
 * @param {string} content - File content
 * @param {string} filename - Download filename
 * @param {string} mimeType - MIME type
 */
export function downloadFile(content, filename, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Format coordinates for display.
 */
export function formatCoords(lat, lon) {
  return `${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E`;
}

/**
 * Get a readable label for OSM tag values.
 */
export function formatTagValue(key, value) {
  if (!value) return '';
  // Capitalize and replace underscores
  return value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Check if a point [lon, lat] is inside a polygon ring [[lon, lat], ...]
 */
function isPointInPolygon(point, polygon) {
  const x = point[0];
  const y = point[1];
  let inside = false;
  
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    
    const intersect = ((yi > y) !== (yj > y))
      && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Check if a point [lon, lat] is inside a GeoJSON Polygon or MultiPolygon feature
 */
function isPointInFeature(point, feature) {
  const geom = feature.geometry;
  if (!geom) return false;
  
  if (geom.type === 'Polygon') {
    return isPointInPolygon(point, geom.coordinates[0]);
  } else if (geom.type === 'MultiPolygon') {
    return geom.coordinates.some(polygon => isPointInPolygon(point, polygon[0]));
  }
  return false;
}

/**
 * Determine which Kerala administrative district a point (lat, lon) belongs to.
 * Uses spatial point-in-polygon lookup against the districts GeoJSON dataset.
 */
export function getDistrictForPoint(lat, lon, districtsGeoJson) {
  if (!districtsGeoJson || !districtsGeoJson.features) return 'Outside Kerala';
  const point = [lon, lat]; // GeoJSON standard [longitude, latitude]
  
  for (const feature of districtsGeoJson.features) {
    if (isPointInFeature(point, feature)) {
      return feature.properties.Dist_Name || 'Unknown';
    }
  }
  return 'Outside Kerala';
}
