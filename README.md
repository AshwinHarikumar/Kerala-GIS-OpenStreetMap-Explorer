# 🗺️ Kerala POI GIS Spatial Dashboard
> A premium, high-performance "spatial command center" dashboard built with React, Vite, and Leaflet. Designed to map, filter, discover, and export Point of Interest (POI) data strictly within the administrative boundaries of Kerala, India.

🚀 **Live Production Release:** [https://gis-kerala.web.app](https://gis-kerala.web.app)

---

## 🌟 Key Features

### ⚡ 1. Native Imperative Leaflet Pipeline (High Performance)
- **Zero VDOM Overhead:** Bypasses React's virtual DOM reconciliation for massive spatial rendering. Markers are generated natively via `L.marker` and batched dynamically into `L.markerClusterGroup`.
- **Dynamic State Synchronization:** Syncs visibility toggling and custom element exclusions directly to Leaflet `addLayer`/`removeLayer` streams at runtime, ensuring smooth interaction at **60fps** with **50,000+ active spatial points**.
- **Synchronous HTML Popups:** Renders metadata popup cards cleanly as optimized HTML strings directly via Leaflet bindings.

### 🔍 2. Dynamic Live Category Discovery (Live Overpass API)
- **Custom Category Queries:** Search for any unlisted category (e.g. `pharmacies`, `supermarkets`, `cafes`) to automatically construct live Overpass QL queries.
- **Smart Emoji & Hashed Theme Generator:** Consistently matches custom categories to relevant contextual emojis and generates beautiful, unique accent colors dynamically using a string hashing function.
- **Axios Live Fallback:** Falls back to live `POST` requests to the Overpass API interpreter when a custom category lacks pre-extracted static files, using smart regular expression lookups inside Kerala.
- **Dashboard Trash Option:** Custom added categories display a red delete icon (`FiTrash2`) in the layer toggles to completely wipe assets and leaflet cluster references seamlessly.

### 🌍 3. Bounded Global Geocoder (OSM Nominatim)
- **Strict Spatial Lock:** Re-engineered the search bar to execute live geocoding requests using the **OpenStreetMap Nominatim Geocoding API**.
- **Kerala Viewbox Bounding:** Binds all search queries strictly within Kerala coordinates (`viewbox=74.52,12.79,77.41,8.18&bounded=1`), preventing out-of-bounds results.
- **Combined Deduplicated Index:** Merges offline loaded layers (high-priority) with global geocoded matches on-the-fly.
- **Dynamic Map Pin Highlight:** Highlight pins render on click for any external geocoded place, flying the viewport to the target and launching a custom details popup.

### 🎨 4. Premium Glassmorphic Design Engineering
- **Advanced CSS custom curves:** Configured with custom easing variables (`--ease-out`, `--ease-drawer`) for buttery-smooth animations.
- **Press-Feedback Mechanics:** Fully responsive sidebar button downscaling (`scale(0.97)` on active press).
- **Aesthetic Dark Mode UI:** Set up with a deep dark glassmorphism background (`rgba(15, 23, 42, 0.72)`) utilizing **CartoDB Dark Matter** maps to deliver a sleek visual control experience.
- **District Boundary Overlays:** Renders district boundary GeoJSON polygons dynamically colored (Cyan/Blue based on light/dark mode) with hovering sticky district tooltips and click-to-zoom bounds-fitting.

### 🧹 5. Pristine Data Quality Control
- **Global Ingestion Filtering:** Intercepts loaded coordinates inside `overpassService.js` and strips out unlabelled features or pins carrying explicit `"Unnamed"` values in their name tags. Keeps all 16 layer indices clean and readable.

### 💾 6. Professional GIS Export Wizard
- **Layer & Boundary Filtering:** Extract customized datasets globally or filtered by individual layers.
- **Diverse Vector Specifications:** Support one-click exports directly into tabular **CSV** or geocoded **GeoJSON** vector specifications.

---

## 🛠️ Technology Stack

- **Core Framework:** React 19, Vite (Rolldown Compiler)
- **Interactive Mapping:** Leaflet 1.9, React-Leaflet 5.0, Leaflet MarkerCluster 1.5, Leaflet Fullscreen
- **Asynchronous Syncing:** TanStack React Query 5.0, Axios
- **Vector Icons:** React Icons (Feather & FontAwesome libraries)
- **Cloud Deployment:** Firebase Hosting, Firebase Web SDK

---

## 📂 Core Structure

```
d:\GIS\
├── public/
│   ├── data/                 # Clean Offline Layer GeoJSON files
│   └── kerala_districts.json # Simplified district boundary vectors
├── src/
│   ├── components/
│   │   ├── MapView.jsx       # Main Leaflet canvas & imperative layer rendering
│   │   ├── Sidebar.jsx       # Glassmorphic controls, stats, custom category panel
│   │   ├── LayerToggle.jsx   # iOS-style switch, download buttons, removal options
│   │   ├── SearchBar.jsx     # Bounded OSM Nominatim search & local matches
│   │   └── ExportModal.jsx   # Tabular/vector CSV & GeoJSON export wizard
│   ├── context/
│   │   └── MapContext.jsx    # Global state management (dynamic custom layers)
│   ├── hooks/
│   │   └── useOverpassQuery.js
│   ├── services/
│   │   └── overpassService.js# Dynamic local file maps & live API interpreter
│   ├── utils/
│   │   ├── iconFactory.js    # DivIcon caching & emoji marker builders
│   │   └── popupGenerator.js # Rich popup HTML card structure
│   ├── App.jsx               # Responsive main viewport grid
│   └── main.jsx              # Entry bootstrapper & Firebase initialization
├── exports/
│   └── fetch_tourist_attractions.js # Tourist attractions extraction script
├── firebase.json             # Firebase deployment configurations
└── package.json
```

---

## ⚙️ Local Development Guide

### Prerequisites
- Node.js (v18.x or later)
- npm package manager

### 1. Installation
Clone the repository and install all required modules:
```bash
npm install
```

### 2. Launch Development Server
Spins up the Vite server with hot module reloading (HMR) enabled:
```bash
npm run dev
```
Open **[http://localhost:5173/](http://localhost:5173/)** (or port indicated in the terminal) in your browser.

### 3. Extraction Scripts
To update pre-extracted local GIS files:
- **Consolidated Unified Queries:**
  ```bash
  node generate_all_geojson.js
  ```
- **Fetch Named Tourist Attractions (893 points):**
  ```bash
  node exports/fetch_tourist_attractions.js
  ```

### 4. Production Compile & Minify
Prepares production assets inside the `dist` folder:
```bash
npm run build
```

---

## 🔥 Firebase Deployments

The project is fully mapped to the `gis-kerala` Firebase project. To trigger a production release of the current codebase:

1. **Vite Compile:**
   ```bash
   npm run build
   ```
2. **Deploy to Firebase Hosting:**
   ```bash
   npx firebase deploy
   ```

---

## 📜 License
Distributed under the MIT License. See `LICENSE` for more information.
