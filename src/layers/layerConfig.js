/**
 * Layer Configuration for Kerala GIS Dashboard
 * Each layer defines its Overpass API query, visual style, and metadata.
 */
import {
  FaPlane, FaTrain, FaBus, FaShip, FaSchool, FaUniversity,
  FaStethoscope, FaHospital, FaHospitalAlt, FaUniversity as FaBank,
  FaFilm, FaShoppingBag, FaTheaterMasks, FaEnvelope, FaChurch,
  FaCompass
} from 'react-icons/fa';
import {
  MdLocalHospital, MdTempleHindu, MdMosque
} from 'react-icons/md';

const KERALA_BBOX = '8.18,74.52,12.79,77.41'; // south,west,north,east

/**
 * Build an Overpass QL query for Kerala.
 * Queries strictly within the official state administrative boundaries using ISO code.
 */
function buildQuery(filters) {
  const statements = filters.map(f => {
    // Append (area.searchArea) to restrict results to the state area
    return `${f}(area.searchArea);`;
  }).join('\n  ');

  return `[out:json][timeout:90];
area["ISO3166-2"="IN-KL"]->.searchArea;
(
  ${statements}
);
out center;`;
}

const LAYER_CONFIG = [
  {
    id: 'airports',
    label: 'Airports',
    emoji: '✈️',
    color: '#8e44ad',
    icon: FaPlane,
    query: buildQuery([
      'node["aeroway"="aerodrome"]',
      'way["aeroway"="aerodrome"]',
      'relation["aeroway"="aerodrome"]'
    ]),
  },
  {
    id: 'railway_stations',
    label: 'Railway Stations',
    emoji: '🚆',
    color: '#c0392b',
    icon: FaTrain,
    query: buildQuery([
      'node["railway"="station"]',
      'node["railway"="halt"]'
    ]),
  },
  {
    id: 'bus_terminals',
    label: 'Bus Terminals & Stops',
    emoji: '🚌',
    color: '#e67e22',
    icon: FaBus,
    query: buildQuery([
      'node["amenity"="bus_station"]',
      'way["amenity"="bus_station"]',
      'node["highway"="bus_stop"]'
    ]),
  },
  {
    id: 'waterway_terminals',
    label: 'Waterway Terminals',
    emoji: '⛴️',
    color: '#2980b9',
    icon: FaShip,
    query: buildQuery([
      'node["amenity"="ferry_terminal"]',
      'way["amenity"="ferry_terminal"]',
      'node["public_transport"="stop_position"]["ferry"="yes"]',
      'node["public_transport"="station"]["ferry"="yes"]'
    ]),
  },
  {
    id: 'schools',
    label: 'Schools',
    emoji: '🏫',
    color: '#27ae60',
    icon: FaSchool,
    query: buildQuery([
      'node["amenity"="school"]',
      'way["amenity"="school"]'
    ]),
  },
  {
    id: 'colleges',
    label: 'Colleges & Universities',
    emoji: '🎓',
    color: '#16a085',
    icon: FaUniversity,
    query: buildQuery([
      'node["amenity"="college"]',
      'way["amenity"="college"]',
      'node["amenity"="university"]',
      'way["amenity"="university"]'
    ]),
  },
  {
    id: 'clinics',
    label: 'Clinics / Medical Centres',
    emoji: '🩺',
    color: '#e74c3c',
    icon: FaStethoscope,
    query: buildQuery([
      'node["amenity"="clinic"]',
      'way["amenity"="clinic"]',
      'node["amenity"="doctors"]',
      'way["amenity"="doctors"]'
    ]),
  },
  {
    id: 'hospitals',
    label: 'Hospitals',
    emoji: '🏥',
    color: '#d63031',
    icon: FaHospital,
    query: buildQuery([
      'node["amenity"="hospital"]',
      'way["amenity"="hospital"]'
    ]),
  },
  {
    id: 'multispecialty_hospitals',
    label: 'Multi-specialty Hospitals',
    emoji: '🏨',
    color: '#b71540',
    icon: FaHospitalAlt,
    // Fetch hospitals with healthcare:speciality tag or name containing multi/super
    query: buildQuery([
      'node["amenity"="hospital"]["healthcare:speciality"]',
      'way["amenity"="hospital"]["healthcare:speciality"]',
      'node["amenity"="hospital"]["name"~"[Mm]ulti|[Ss]uper [Ss]pecialit"]',
      'way["amenity"="hospital"]["name"~"[Mm]ulti|[Ss]uper [Ss]pecialit"]'
    ]),
  },
  {
    id: 'banks',
    label: 'Banks',
    emoji: '🏦',
    color: '#2c3e50',
    icon: FaBank,
    query: buildQuery([
      'node["amenity"="bank"]',
      'way["amenity"="bank"]'
    ]),
  },
  {
    id: 'cinemas',
    label: 'Cinema Theatres',
    emoji: '🎬',
    color: '#6c5ce7',
    icon: FaFilm,
    query: buildQuery([
      'node["amenity"="cinema"]',
      'way["amenity"="cinema"]'
    ]),
  },
  {
    id: 'shopping_malls',
    label: 'Shopping Malls',
    emoji: '🛍️',
    color: '#fdcb6e',
    icon: FaShoppingBag,
    query: buildQuery([
      'node["shop"="mall"]',
      'way["shop"="mall"]',
      'node["shop"="department_store"]',
      'way["shop"="department_store"]'
    ]),
  },
  {
    id: 'auditoriums',
    label: 'Auditoriums / Theatres',
    emoji: '🎭',
    color: '#a29bfe',
    icon: FaTheaterMasks,
    query: buildQuery([
      'node["amenity"="theatre"]',
      'way["amenity"="theatre"]',
      'node["amenity"="community_centre"]',
      'way["amenity"="community_centre"]'
    ]),
  },
  {
    id: 'post_offices',
    label: 'Post Offices',
    emoji: '📮',
    color: '#00b894',
    icon: FaEnvelope,
    query: buildQuery([
      'node["amenity"="post_office"]',
      'way["amenity"="post_office"]'
    ]),
  },
  {
    id: 'worship_places',
    label: 'Worship Places',
    emoji: '🛕',
    color: '#f39c12',
    icon: FaChurch,
    // Fetches all — subdivided by religion in the UI
    query: buildQuery([
      'node["amenity"="place_of_worship"]',
      'way["amenity"="place_of_worship"]'
    ]),
    subCategories: {
      temple: { label: 'Temples', emoji: '🛕', color: '#e17055', religion: 'hindu' },
      church: { label: 'Churches', emoji: '⛪', color: '#0984e3', religion: 'christian' },
      mosque: { label: 'Mosques', emoji: '🕌', color: '#00b894', religion: 'muslim' },
    }
  },
  {
    id: 'tourist_attractions',
    label: 'Tourist Attractions',
    emoji: '📸',
    color: '#e84393',
    icon: FaCompass,
    query: buildQuery([
      'node["tourism"="attraction"]',
      'way["tourism"="attraction"]',
      'node["tourism"="viewpoint"]',
      'node["tourism"="museum"]',
      'way["tourism"="museum"]',
      'node["historic"~"monument|castle|fort"]',
      'way["historic"~"monument|castle|fort"]',
      'node["natural"="waterfall"]',
      'node["natural"="beach"]',
      'way["natural"="beach"]'
    ]),
  }
];

export default LAYER_CONFIG;
export { KERALA_BBOX };
