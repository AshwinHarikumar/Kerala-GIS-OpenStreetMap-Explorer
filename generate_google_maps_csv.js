import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';

// Load environment variables from .env file in local Node context
if (fs.existsSync('.env')) {
  const envContent = fs.readFileSync('.env', 'utf-8');
  envContent.split('\n').forEach(line => {
    const parts = line.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
      process.env[key] = val;
    }
  });
}

const API_KEY = process.env.GOOGLE_MAPS_API_KEY || '';

// Define the broad queries to fetch top results per category
const CATEGORIES = [
  { id: 'airports', query: 'Airports in Kerala' },
  { id: 'railway_stations', query: 'Railway Stations in Kerala' },
  { id: 'bus_terminals', query: 'Bus Terminals in Kerala' },
  { id: 'schools', query: 'Schools in Kerala' },
  { id: 'colleges', query: 'Colleges in Kerala' },
  { id: 'clinics', query: 'Clinics in Kerala' },
  { id: 'hospitals', query: 'Hospitals in Kerala' },
  { id: 'multispecialty_hospitals', query: 'Multi-specialty Hospitals in Kerala' },
  { id: 'banks', query: 'Banks in Kerala' },
  { id: 'cinemas', query: 'Cinema Theatres in Kerala' },
  { id: 'shopping_malls', query: 'Shopping Malls in Kerala' },
  { id: 'auditoriums', query: 'Auditoriums in Kerala' },
  { id: 'post_offices', query: 'Post Offices in Kerala' },
  { id: 'worship_places_temples', query: 'Temples in Kerala' },
  { id: 'worship_places_churches', query: 'Churches in Kerala' },
  { id: 'worship_places_mosques', query: 'Mosques in Kerala' }
];

const EXPORT_DIR = path.join(process.cwd(), 'exports_google');

if (!fs.existsSync(EXPORT_DIR)) {
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
}

// Delay helper to respect API rate limits and page token delays
const delay = (ms) => new Promise(res => setTimeout(res, ms));

async function fetchCategory(category) {
  let results = [];
  let nextPageToken = null;
  let page = 1;

  console.log(`\n🔍 Fetching: ${category.query}...`);

  do {
    try {
      const url = `https://places.googleapis.com/v1/places:searchText`;
      const dataPayload = {
        textQuery: category.query,
      };
      if (nextPageToken) {
        dataPayload.pageToken = nextPageToken;
      }

      const response = await axios.post(url, dataPayload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': API_KEY,
          'X-Goog-FieldMask': 'places.displayName,places.location,places.formattedAddress,places.rating,places.userRatingCount,places.primaryType,nextPageToken'
        }
      });

      const data = response.data;
      const placesArray = data.places || [];

      if (placesArray.length > 0) {
        const places = placesArray.map(place => ({
          name: place.displayName?.text || 'Unnamed',
          lat: place.location?.latitude,
          lng: place.location?.longitude,
          address: place.formattedAddress || 'No address',
          rating: place.rating || 'N/A',
          user_ratings_total: place.userRatingCount || 0,
          types: place.primaryType || 'N/A'
        }));

        results = results.concat(places);
        console.log(`   ✅ Page ${page}: Fetched ${places.length} results.`);
        
        nextPageToken = data.nextPageToken;
        if (nextPageToken) {
          // Google requires a short delay before using a next_page_token
          await delay(2000);
        }
      } else {
        console.log(`   ⚠️ Page ${page}: No more results found.`);
        break;
      }
      page++;
    } catch (error) {
      if (error.response) {
        console.error(`   ❌ API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else {
        console.error(`   ❌ Network Error: ${error.message}`);
      }
      break;
    }
  } while (nextPageToken && page <= 3); // Max 3 pages (60 results) for Text Search

  if (results.length > 0) {
    const csvPath = path.join(EXPORT_DIR, `google_${category.id}.csv`);
    const csvWriter = createObjectCsvWriter({
      path: csvPath,
      header: [
        { id: 'name', title: 'Name' },
        { id: 'lat', title: 'Latitude' },
        { id: 'lng', title: 'Longitude' },
        { id: 'address', title: 'Address' },
        { id: 'rating', title: 'Rating' },
        { id: 'user_ratings_total', title: 'Total Ratings' },
        { id: 'types', title: 'Types' }
      ]
    });

    await csvWriter.writeRecords(results);
    console.log(`💾 Saved ${results.length} records to ${csvPath}`);
  } else {
    console.log(`⚠️ No results found for ${category.query}.`);
  }
}

async function main() {
  console.log('🚀 Starting Google Maps Places API Extraction (New API Mode)');
  for (const cat of CATEGORIES) {
    await fetchCategory(cat);
  }
  console.log('\n🎉 Extraction Complete! Check the exports_google/ directory.');
}

main();
