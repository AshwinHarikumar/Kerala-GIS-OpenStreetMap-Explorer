import https from 'https';
import fs from 'fs';
import path from 'path';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

const QUERY = `[out:json][timeout:180];
area["ISO3166-2"="IN-KL"]->.searchArea;
(
  node["tourism"="attraction"](area.searchArea);
  way["tourism"="attraction"](area.searchArea);
  node["tourism"="viewpoint"](area.searchArea);
  node["tourism"="museum"](area.searchArea);
  way["tourism"="museum"](area.searchArea);
  node["historic"~"monument|castle|fort"](area.searchArea);
  way["historic"~"monument|castle|fort"](area.searchArea);
  node["natural"="waterfall"](area.searchArea);
  node["natural"="beach"](area.searchArea);
  way["natural"="beach"](area.searchArea);
);
out center;`;

console.log('🚀 Querying Overpass API for Kerala Tourist Attractions...');

const postData = 'data=' + encodeURIComponent(QUERY);

const req = https.request({
  hostname: 'overpass-api.de',
  path: '/api/interpreter',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(postData),
    'User-Agent': 'KeralaGISTouristExporter/1.0 (https://github.com)'
  }
}, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    try {
      const osmData = JSON.parse(body);
      if (!osmData.elements || osmData.elements.length === 0) {
        console.log('⚠️ Overpass returned no data. Check connection or query.');
        return;
      }

      console.log(`✅ Received ${osmData.elements.length} raw tourist features! Processing...`);
      processAndSave(osmData.elements);
    } catch(e) {
      console.log('❌ Error parsing response. Overpass might have timed out or failed:', e.message);
      if (body.startsWith('<!DOCTYPE')) {
        console.log('Server response excerpt:', body.substring(0, 300));
      }
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Network request error:', e.message);
});

req.write(postData);
req.end();

function processAndSave(elements) {
  const geojsonFeatures = [];

  elements.forEach((el) => {
    let lat, lon;
    if (el.type === 'node') {
      lat = el.lat;
      lon = el.lon;
    } else if (el.center) {
      lat = el.center.lat;
      lon = el.center.lon;
    } else {
      return;
    }

    if (!lat || !lon) return;

    const tags = el.tags || {};
    const name = tags.name || tags['name:en'] || tags['name:ml'] || '';
    const trimmed = name.trim();
    if (trimmed === '' || /^unnamed/i.test(trimmed)) {
      return; // Skip unnamed attractions
    }

    const feature = {
      type: 'Feature',
      properties: {
        ...tags,
        osm_id: el.id,
        osm_type: el.type,
        name: trimmed,
        category: 'Tourist Attractions',
        emoji: '📸',
        latitude: lat,
        longitude: lon
      },
      geometry: {
        type: 'Point',
        coordinates: [lon, lat]
      }
    };

    geojsonFeatures.push(feature);
  });

  const finalGeoJSON = {
    type: 'FeatureCollection',
    name: 'Kerala GIS - Tourist Attractions',
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:EPSG::4326' }
    },
    features: geojsonFeatures
  };

  const p1 = path.join(process.cwd(), 'exports', 'kerala_tourist_attractions.geojson');
  const p2 = path.join(process.cwd(), 'public', 'data', 'kerala_tourist_attractions.geojson');

  fs.writeFileSync(p1, JSON.stringify(finalGeoJSON, null, 2));
  fs.writeFileSync(p2, JSON.stringify(finalGeoJSON, null, 2));

  console.log(`🎉 SUCCESS! Wrote ${geojsonFeatures.length} tourist attraction points.`);
  console.log(`💾 Saved to: ${p1}`);
  console.log(`💾 Saved to: ${p2}`);
}
