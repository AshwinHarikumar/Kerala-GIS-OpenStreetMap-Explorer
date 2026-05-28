/**
 * generate_all_geojson.js — Consolidated GIS Data Extractor
 * Fetches all 15 categories for Kerala in a single unified Overpass API request,
 * categorizes them, and writes a clean, consolidated .geojson file directly to the workspace.
 */

import https from 'https';
import fs from 'fs';
import path from 'path';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

// Single, highly optimized Overpass QL query to union all categories strictly within Kerala's ISO boundary
const UNIFIED_QUERY = `[out:json][timeout:180];
area["ISO3166-2"="IN-KL"]->.searchArea;
(
  // 1. Airports
  node["aeroway"="aerodrome"](area.searchArea);
  way["aeroway"="aerodrome"](area.searchArea);
  
  // 2. Railway Stations
  node["railway"="station"](area.searchArea);
  node["railway"="halt"](area.searchArea);
  
  // 3. Bus Terminals & Stops
  node["amenity"="bus_station"](area.searchArea);
  way["amenity"="bus_station"](area.searchArea);
  node["highway"="bus_stop"](area.searchArea);
  
  // 4. Waterway Terminals
  node["amenity"="ferry_terminal"](area.searchArea);
  way["amenity"="ferry_terminal"](area.searchArea);
  node["public_transport"="stop_position"]["ferry"="yes"](area.searchArea);
  node["public_transport"="station"]["ferry"="yes"](area.searchArea);
  
  // 5. Schools
  node["amenity"="school"](area.searchArea);
  way["amenity"="school"](area.searchArea);
  
  // 6. Colleges & Universities
  node["amenity"="college"](area.searchArea);
  way["amenity"="college"](area.searchArea);
  node["amenity"="university"](area.searchArea);
  way["amenity"="university"](area.searchArea);
  
  // 7. Clinics & Doctors
  node["amenity"="clinic"](area.searchArea);
  way["amenity"="clinic"](area.searchArea);
  node["amenity"="doctors"](area.searchArea);
  way["amenity"="doctors"](area.searchArea);
  
  // 8. Hospitals (Includes multi-specialty check at parsing stage)
  node["amenity"="hospital"](area.searchArea);
  way["amenity"="hospital"](area.searchArea);
  
  // 9. Banks
  node["amenity"="bank"](area.searchArea);
  way["amenity"="bank"](area.searchArea);
  
  // 10. Cinema Theatres
  node["amenity"="cinema"](area.searchArea);
  way["amenity"="cinema"](area.searchArea);
  
  // 11. Shopping Malls & Dept Stores
  node["shop"="mall"](area.searchArea);
  way["shop"="mall"](area.searchArea);
  node["shop"="department_store"](area.searchArea);
  way["shop"="department_store"](area.searchArea);
  
  // 12. Auditoriums & Performing Arts Centres
  node["amenity"="theatre"](area.searchArea);
  way["amenity"="theatre"](area.searchArea);
  node["amenity"="community_centre"](area.searchArea);
  way["amenity"="community_centre"](area.searchArea);
  
  // 13. Post Offices
  node["amenity"="post_office"](area.searchArea);
  way["amenity"="post_office"](area.searchArea);
  
  // 14 & 15. Worship Places (Temple, Church, Mosque)
  node["amenity"="place_of_worship"](area.searchArea);
  way["amenity"="place_of_worship"](area.searchArea);
);
out center;`;

console.log('🚀 Connecting to Overpass API server...');
console.log('📥 Querying all 15 categories inside Kerala administrative boundary...');

const postData = 'data=' + encodeURIComponent(UNIFIED_QUERY);

const req = https.request({
  hostname: 'overpass-api.de',
  path: '/api/interpreter',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(postData),
    'User-Agent': 'KeralaGISDataExporter/1.0 (https://github.com)'
  }
}, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    try {
      const osmData = JSON.parse(body);
      if (!osmData.elements || osmData.elements.length === 0) {
        console.log('⚠️ Overpass returned no data. Check connection or timeout.');
        return;
      }

      console.log(`✅ Received ${osmData.elements.length} raw OSM elements! Processing and categorizing...`);
      processAndSaveGeoJSON(osmData.elements);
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

/**
 * Categorize raw OSM elements and save them into a structured GeoJSON FeatureCollection.
 */
function processAndSaveGeoJSON(elements) {
  const geojsonFeatures = [];
  const stats = {};

  // Initialize stats dictionary
  const categoriesList = [
    'Airports', 'Railway Stations', 'Bus Terminals & Stops', 'Waterway Terminals',
    'Schools', 'Colleges & Universities', 'Clinics / Medical Centres', 'Hospitals',
    'Multi-specialty Hospitals', 'Banks', 'Cinema Theatres', 'Shopping Malls',
    'Auditoriums / Theatres', 'Post Offices', 'Worship Places (Temples)', 
    'Worship Places (Churches)', 'Worship Places (Mosques)', 'Worship Places (Other)'
  ];
  categoriesList.forEach(cat => stats[cat] = 0);

  elements.forEach((el) => {
    // 1. Get coordinates
    let lat, lon;
    if (el.type === 'node') {
      lat = el.lat;
      lon = el.lon;
    } else if (el.center) {
      lat = el.center.lat;
      lon = el.center.lon;
    } else {
      return; // Skip elements without coordinates
    }

    if (!lat || !lon) return;

    const tags = el.tags || {};
    const name = tags.name || tags['name:en'] || tags['name:ml'] || 'Unnamed';

    // 2. Identify Category
    let category = 'Uncategorized';
    let emoji = '📍';

    if (tags.aeroway === 'aerodrome') {
      category = 'Airports';
      emoji = '✈️';
    } 
    else if (tags.railway === 'station' || tags.railway === 'halt') {
      category = 'Railway Stations';
      emoji = '🚆';
    } 
    else if (tags.amenity === 'bus_station' || tags.highway === 'bus_stop') {
      category = 'Bus Terminals & Stops';
      emoji = '🚌';
    } 
    else if (tags.amenity === 'ferry_terminal' || tags.ferry === 'yes' || tags.public_transport === 'stop_position' && tags.ferry === 'yes' || tags.public_transport === 'station' && tags.ferry === 'yes') {
      category = 'Waterway Terminals';
      emoji = '⛴️';
    } 
    else if (tags.amenity === 'school') {
      category = 'Schools';
      emoji = '🏫';
    } 
    else if (tags.amenity === 'college' || tags.amenity === 'university') {
      category = 'Colleges & Universities';
      emoji = '🎓';
    } 
    else if (tags.amenity === 'clinic' || tags.amenity === 'doctors') {
      category = 'Clinics / Medical Centres';
      emoji = '🩺';
    } 
    else if (tags.amenity === 'hospital') {
      // Check for multi-specialty hospital indicators
      const isMultiSpecialty = tags['healthcare:speciality'] || 
                               (tags.name && /[Mm]ulti|[Ss]uper\s*[Ss]pecialit/i.test(tags.name));
      if (isMultiSpecialty) {
        category = 'Multi-specialty Hospitals';
        emoji = '🏨';
      } else {
        category = 'Hospitals';
        emoji = '🏥';
      }
    } 
    else if (tags.amenity === 'bank') {
      category = 'Banks';
      emoji = '🏦';
    } 
    else if (tags.amenity === 'cinema') {
      category = 'Cinema Theatres';
      emoji = '🎬';
    } 
    else if (tags.shop === 'mall' || tags.shop === 'department_store') {
      category = 'Shopping Malls';
      emoji = '🛍️';
    } 
    else if (tags.amenity === 'theatre' || tags.amenity === 'community_centre') {
      category = 'Auditoriums / Theatres';
      emoji = '🎭';
    } 
    else if (tags.amenity === 'post_office') {
      category = 'Post Offices';
      emoji = '📮';
    } 
    else if (tags.amenity === 'place_of_worship') {
      const religion = tags.religion ? tags.religion.toLowerCase() : '';
      if (religion === 'hindu') {
        category = 'Worship Places (Temples)';
        emoji = '🛕';
      } else if (religion === 'christian') {
        category = 'Worship Places (Churches)';
        emoji = '⛪';
      } else if (religion === 'muslim') {
        category = 'Worship Places (Mosques)';
        emoji = '🕌';
      } else {
        category = 'Worship Places (Other)';
        emoji = '🛕';
      }
    }

    if (category === 'Uncategorized') return; // Skip items that don't match our criteria

    // Record Stats
    stats[category]++;

    // Create GeoJSON Feature
    const feature = {
      type: 'Feature',
      properties: {
        ...tags, // Spread all other OSM tags FIRST so they don't overwrite our standardized properties
        osm_id: el.id,
        osm_type: el.type,
        name: name,
        category: category,
        emoji: emoji,
        latitude: lat,
        longitude: lon
      },
      geometry: {
        type: 'Point',
        coordinates: [lon, lat] // [Longitude, Latitude] standard
      }
    };

    geojsonFeatures.push(feature);
  });

  const finalGeoJSON = {
    type: 'FeatureCollection',
    name: 'Kerala GIS - Unified Establishments',
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:EPSG::4326' }
    },
    features: geojsonFeatures
  };

  const outputPath = path.join(process.cwd(), 'kerala_all_establishments.geojson');
  fs.writeFileSync(outputPath, JSON.stringify(finalGeoJSON, null, 2));

  // --- INDIVIDUAL LAYER EXPORTS ---
  const exportsDir = path.join(process.cwd(), 'exports');
  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
  }

  // Group features by their specific category
  const featuresByCategory = {};
  geojsonFeatures.forEach(feature => {
    const cat = feature.properties.category;
    if (!featuresByCategory[cat]) {
      featuresByCategory[cat] = [];
    }
    featuresByCategory[cat].push(feature);
  });

  // Write a separate GeoJSON file for each category layer
  console.log('📂 Exporting individual category vector layers to exports/ folder...');
  Object.entries(featuresByCategory).forEach(([category, catFeatures]) => {
    const safeFilename = 'kerala_' + category
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[&(),/]/g, '')
      .replace(/_+/g, '_') + '.geojson';
    
    const catGeoJSON = {
      type: 'FeatureCollection',
      name: `Kerala GIS - ${category}`,
      crs: {
        type: 'name',
        properties: { name: 'urn:ogc:def:crs:EPSG::4326' }
      },
      features: catFeatures
    };

    const catPath = path.join(exportsDir, safeFilename);
    fs.writeFileSync(catPath, JSON.stringify(catGeoJSON, null, 2));
  });

  console.log('\n==================================================');
  console.log('📂 GIS CONSOLIDATION REPORT');
  console.log('==================================================');
  Object.entries(stats).forEach(([cat, count]) => {
    if (count > 0) {
      console.log(` - ${cat}: ${count.toLocaleString()} points`);
    }
  });
  console.log('--------------------------------------------------');
  console.log(`🎉 SUCCESS! Compiled ${(geojsonFeatures.length).toLocaleString()} total points of interest.`);
  console.log(`💾 Master File: ${outputPath} (${(fs.statSync(outputPath).size / (1024 * 1024)).toFixed(2)} MB)`);
  console.log(`📂 Individual layers saved to: ${exportsDir}/ (18 layer files generated)`);
  console.log('==================================================\n');
}
