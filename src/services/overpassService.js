/**
 * Overpass API Service
 * Fetches OpenStreetMap data for Kerala using the Overpass API.
 */
import axios from 'axios';

// In-memory cache to prevent duplicate requests across React Query instances
const cache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const FILE_MAP = {
  'airports': ['kerala_airports.geojson'],
  'railway_stations': ['kerala_railway_stations.geojson'],
  'bus_terminals': ['kerala_bus_terminals_stops.geojson'],
  'waterway_terminals': ['kerala_waterway_terminals.geojson'],
  'schools': ['kerala_schools.geojson'],
  'colleges': ['kerala_colleges_universities.geojson'],
  'clinics': ['kerala_clinics_medical_centres.geojson'],
  'hospitals': ['kerala_hospitals.geojson'],
  'multispecialty_hospitals': ['kerala_multi-specialty_hospitals.geojson'],
  'banks': ['kerala_banks.geojson'],
  'cinemas': ['kerala_cinema_theatres.geojson'],
  'shopping_malls': ['kerala_shopping_malls.geojson'],
  'auditoriums': ['kerala_auditoriums_theatres.geojson'],
  'post_offices': ['kerala_post_offices.geojson'],
  'worship_places': [
    'kerala_worship_places_churches.geojson',
    'kerala_worship_places_mosques.geojson',
    'kerala_worship_places_temples.geojson',
    'kerala_worship_places_other.geojson'
  ],
  'tourist_attractions': ['kerala_tourist_attractions.geojson']
};

/**
 * Fetch data from local static GeoJSON files instead of Overpass API.
 * Parses the response into the flat array of features expected by the app.
 * @param {string} query - Overpass QL query string (IGNORED, kept for signature compatibility)
 * @param {string} layerId - Layer identifier
 * @returns {Promise<Array>} Parsed features
 */
export async function fetchOverpassData(query, layerId) {
  // Check in-memory cache
  const cached = cache.get(layerId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    const files = FILE_MAP[layerId];
    if (!files) {
      console.log(`🌐 No static file mapped for ${layerId}. Fetching live Overpass API...`);
      const postData = 'data=' + encodeURIComponent(query);
      const response = await axios.post('https://overpass-api.de/api/interpreter', postData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        timeout: 45000,
      });

      const osmData = response.data;
      if (!osmData || !osmData.elements) {
        return [];
      }

      const mappedFeatures = osmData.elements
        .filter(el => {
          let lat, lon;
          if (el.type === 'node') {
            lat = el.lat;
            lon = el.lon;
          } else if (el.center) {
            lat = el.center.lat;
            lon = el.center.lon;
          } else {
            return false;
          }
          const tags = el.tags || {};
          const name = tags.name || tags['name:en'] || tags['name:ml'] || '';
          const trimmed = name.trim();
          return trimmed !== '' && !/^unnamed/i.test(trimmed);
        })
        .map(el => {
          const lat = el.type === 'node' ? el.lat : el.center.lat;
          const lon = el.type === 'node' ? el.lon : el.center.lon;
          const tags = el.tags || {};
          const name = tags.name || tags['name:en'] || tags['name:ml'] || 'Unnamed';
          return {
            id: el.id,
            type: el.type,
            lat,
            lon,
            name,
            tags
          };
        });

      cache.set(layerId, { data: mappedFeatures, timestamp: Date.now() });
      return mappedFeatures;
    }

    let allFeatures = [];

    for (const file of files) {
      const response = await fetch(`/data/${file}`);
      if (!response.ok) {
        console.warn(`Failed to fetch local data file: /data/${file}`);
        continue;
      }
      
      const data = await response.json();
      
      if (data && data.features) {
        const filteredFeatures = data.features.filter(f => {
          const name = f.properties.name || f.properties['name:en'] || f.properties['name:ml'] || '';
          const trimmed = name.trim();
          return trimmed !== '' && !/^unnamed/i.test(trimmed);
        });

        const mappedFeatures = filteredFeatures.map(f => {
          return {
            id: f.properties.osm_id || Math.random().toString(36).substr(2, 9),
            type: f.properties.osm_type || 'node',
            lat: f.geometry.coordinates[1],
            lon: f.geometry.coordinates[0],
            name: f.properties.name || f.properties['name:en'] || f.properties['name:ml'],
            tags: f.properties // Map properties directly to tags so UI popups still work
          };
        });
        allFeatures = allFeatures.concat(mappedFeatures);
      }
    }

    // Store in cache
    cache.set(layerId, { data: allFeatures, timestamp: Date.now() });

    return allFeatures;
  } catch (error) {
    console.error(`Error loading static map data for ${layerId}:`, error);
    throw new Error('Failed to load local map data.');
  }
}

/**
 * Clear the in-memory cache for a specific layer or all layers.
 */
export function clearCache(layerId) {
  if (layerId) {
    cache.delete(layerId);
  } else {
    cache.clear();
  }
}
