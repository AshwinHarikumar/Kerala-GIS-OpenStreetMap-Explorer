/**
 * MapView — Main Leaflet map component with clustered layers.
 * Renders active layers as MarkerClusterGroups with custom icons and popups.
 */
import React, { useMemo, useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap, GeoJSON, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet-fullscreen';
import 'leaflet.markercluster';


import LoadingOverlay from './LoadingOverlay';
import { useMapContext } from '../context/MapContext';
import { useOverpassQuery } from '../hooks/useOverpassQuery';
import LAYER_CONFIG from '../layers/layerConfig';
import { createLayerIcon, getWorshipIcon } from '../utils/iconFactory';

// Fix default marker icon path issue in webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

/** Kerala center and default zoom */
const KERALA_CENTER = [10.85, 76.27];
const DEFAULT_ZOOM = 7;

/**
 * Inner component to handle flyTo, fullscreen, and locate controls.
 */
function MapControls() {
  const map = useMap();
  const { state, clearFlyTo } = useMapContext();

  // Add zoom control to bottom right
  useEffect(() => {
    const zoomCtrl = L.control.zoom({ position: 'bottomright' });
    zoomCtrl.addTo(map);
    return () => zoomCtrl.remove();
  }, [map]);

  // Add locate button
  useEffect(() => {
    const locateBtn = L.control({ position: 'bottomright' });
    locateBtn.onAdd = () => {
      const div = L.DomUtil.create('div', 'leaflet-bar');
      div.innerHTML = `<a href="#" title="My Location" aria-label="My Location">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
        </svg>
      </a>`;
      div.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        map.locate({ setView: true, maxZoom: 14 });
      };
      return div;
    };
    locateBtn.addTo(map);
    return () => locateBtn.remove();
  }, [map]);

  // Handle flyTo requests from context
  useEffect(() => {
    if (state.flyTo) {
      map.flyTo([state.flyTo.lat, state.flyTo.lon], state.flyTo.zoom || 16, {
        duration: 1.2,
      });
      clearFlyTo();
    }
  }, [state.flyTo, map, clearFlyTo]);

  return null;
}

/**
 * Renders a single layer's markers imperatively using Leaflet directly to bypass React VDOM overhead.
 */
function LayerRenderer({ layerConfig }) {
  const map = useMap();
  const { state, toggleExcludeFeature } = useMapContext();
  useOverpassQuery(layerConfig);

  const clusterGroupRef = useRef(null);
  const markersRef = useRef(new Map());

  const isActive = !!state.activeLayers[layerConfig.id];
  const data = state.layerData[layerConfig.id];

  // 1. Initialize Cluster Group Once
  useEffect(() => {
    if (!clusterGroupRef.current) {
      clusterGroupRef.current = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 50,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        iconCreateFunction: (cluster) => {
          const count = cluster.getChildCount();
          const size = count < 10 ? 30 : count < 100 ? 36 : 42;
          return L.divIcon({
            html: `<div style="
              width: ${size}px; height: ${size}px;
              background: ${layerConfig.color}20;
              border: 2px solid ${layerConfig.color};
              border-radius: 50%;
              display: flex; align-items: center; justify-content: center;
              color: ${layerConfig.color}; font-weight: 600; font-size: ${size * 0.35}px;
              font-family: 'Fira Code', monospace;
              box-shadow: 0 0 15px ${layerConfig.color}40;
              backdrop-filter: blur(4px);
            ">${count}</div>`,
            className: 'custom-cluster-icon',
            iconSize: [size, size],
          });
        }
      });
    }

    // Cleanup on unmount
    return () => {
      if (clusterGroupRef.current && map.hasLayer(clusterGroupRef.current)) {
        map.removeLayer(clusterGroupRef.current);
      }
    };
  }, [map, layerConfig.color]);

  // 2. Load markers when data arrives
  useEffect(() => {
    if (!data || data.length === 0) return;

    // Clear existing markers if any
    clusterGroupRef.current.clearLayers();
    markersRef.current.clear();

    const icon = createLayerIcon(layerConfig.emoji, layerConfig.color);
    const markersToAdd = [];

    // Import the popup generator locally here to avoid circular dependency issues at the top level
    import('../utils/popupGenerator').then(({ generatePopupHtml }) => {
      data.forEach(feature => {
        const markerIcon = layerConfig.id === 'worship_places' ? getWorshipIcon(feature.tags) : icon;
        const marker = L.marker([feature.lat, feature.lon], { icon: markerIcon });
        
        marker.bindPopup(generatePopupHtml(feature, layerConfig));
        
        marker.on('popupopen', () => {
          const btn = document.getElementById(`exclude-btn-${feature.id}`);
          if (btn) {
            btn.onclick = () => {
              toggleExcludeFeature(layerConfig.id, feature.id);
              marker.closePopup();
            };
          }
        });

        markersRef.current.set(feature.id, marker);
        markersToAdd.push(marker);
      });

      clusterGroupRef.current.addLayers(markersToAdd);
    });
  }, [data, layerConfig, toggleExcludeFeature]);

  // 3. Handle visibility toggle and exclusion filtering without re-rendering everything
  useEffect(() => {
    if (!clusterGroupRef.current || !data) return;

    if (isActive) {
      if (!map.hasLayer(clusterGroupRef.current)) {
        map.addLayer(clusterGroupRef.current);
      }

      // Filter out excluded markers dynamically
      data.forEach(feature => {
        const isExcluded = !!state.excludedFeatures[`${layerConfig.id}-${feature.id}`];
        const marker = markersRef.current.get(feature.id);
        if (marker) {
          if (isExcluded && clusterGroupRef.current.hasLayer(marker)) {
            clusterGroupRef.current.removeLayer(marker);
          } else if (!isExcluded && !clusterGroupRef.current.hasLayer(marker)) {
            clusterGroupRef.current.addLayer(marker);
          }
        }
      });
    } else {
      if (map.hasLayer(clusterGroupRef.current)) {
        map.removeLayer(clusterGroupRef.current);
      }
    }
  }, [isActive, state.excludedFeatures, map, data, layerConfig.id]);

  return null;
}

/**
 * Dark / light tile layers
 */
const TILE_LAYERS = {
  light: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
  },
};

/** Kerala geographical boundary limits for strict map locks */
const KERALA_BOUNDS = [
  [8.0, 74.4],  // South-West corner
  [13.0, 77.6]  // North-East corner
];

function MapView() {
  const { state } = useMapContext();
  const tileLayer = TILE_LAYERS[state.theme] || TILE_LAYERS.light;
  const [districtsData, setDistrictsData] = useState(null);

  // Load simplified districts boundary on component mount
  useEffect(() => {
    fetch('/kerala_districts.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load boundary');
        return res.json();
      })
      .then((data) => setDistrictsData(data))
      .catch((err) => console.error('Error loading Kerala boundary GeoJSON:', err));
  }, []);

  // District styling: Dynamic based on current theme
  const geojsonStyle = useMemo(() => {
    const isDark = state.theme === 'dark';
    return {
      color: isDark ? '#00e0d3' : '#1e3799', // Cyan in dark, Deep Blue in light
      weight: 1.8,
      opacity: 0.6,
      fillColor: isDark ? '#0a0f1d' : '#f8f9fa',
      fillOpacity: isDark ? 0.15 : 0.08,
      dashArray: '3',
    };
  }, [state.theme]);

  // District interaction setup
  const onEachFeature = (feature, layer) => {
    const distName = feature.properties.Dist_Name || feature.properties.name || 'District';
    
    // Bind district tooltip (shows on hover)
    layer.bindTooltip(
      `<div class="font-sans text-xs px-2 py-1 bg-neutral-900 dark:bg-neutral-800 text-white font-medium rounded shadow-md border-0">${distName}</div>`,
      {
        sticky: true,
        direction: 'top',
        opacity: 0.95,
      }
    );

    // Interactive event handlers
    layer.on({
      mouseover: (e) => {
        const isDark = state.theme === 'dark';
        const target = e.target;
        target.setStyle({
          weight: 2.8,
          opacity: 0.9,
          color: isDark ? '#55efc4' : '#0984e3', // Mint green in dark, Royal blue in light
          fillColor: isDark ? '#00e0d3' : '#74b9ff',
          fillOpacity: 0.25,
          dashArray: '',
        });
      },
      mouseout: (e) => {
        const target = e.target;
        target.setStyle(geojsonStyle);
      },
      click: (e) => {
        const map = e.target._map;
        if (map) {
          map.fitBounds(e.target.getBounds(), {
            padding: [40, 40],
            maxZoom: 11,
            animate: true,
            duration: 1.0,
          });
        }
      },
    });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <MapContainer
        center={KERALA_CENTER}
        zoom={DEFAULT_ZOOM}
        minZoom={7}
        maxZoom={18}
        maxBounds={KERALA_BOUNDS}
        maxBoundsViscosity={1.0} // Hard bounce back to keep the user strictly inside Kerala
        zoomSnap={0.5} // Allow fractional zooms (e.g. 7.5) to fit the thin profile of Kerala
        style={{ width: '100%', height: '100%', background: 'var(--bg-primary)' }}
        zoomControl={false}
        scrollWheelZoom={true}
      >
        <TileLayer url={tileLayer.url} attribution={tileLayer.attribution} />
        <MapControls />

        {/* Visual Kerala Districts Boundary GeoJSON Overlay */}
        {districtsData && (
          <GeoJSON
            key={`kerala-boundary-${state.theme}`} // Recreate on theme toggle to apply correct initial styles
            data={districtsData}
            style={geojsonStyle}
            onEachFeature={onEachFeature}
          />
        )}

        {/* Render each layer */}
        {(state.customLayers ? [...LAYER_CONFIG, ...state.customLayers] : LAYER_CONFIG).map((layer) => (
          <LayerRenderer key={layer.id} layerConfig={layer} />
        ))}

        {/* Dynamic Geocoded Search Result Highlight Pin */}
        {state.selectedFeature && (
          <Marker
            position={[state.selectedFeature.lat, state.selectedFeature.lon]}
            icon={createLayerIcon(
              state.selectedFeature.layerEmoji || '📍',
              state.selectedFeature.layerColor || 'var(--accent)',
              20 // prominent 20px size
            )}
          >
            <Popup>
              <div style={{ padding: '4px 6px', maxWidth: '200px' }}>
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {state.selectedFeature.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.3 }}>
                  {state.selectedFeature.subtext || state.selectedFeature.layerLabel || 'Search Result'}
                </div>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* Loading overlay */}
      <LoadingOverlay />
    </div>
  );
}

export default MapView;
