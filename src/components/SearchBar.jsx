/**
 * SearchBar — Debounced search with autocomplete dropdown.
 * Searches across all loaded features by name.
 */
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { FiSearch, FiX, FiMapPin } from 'react-icons/fi';
import { useMapContext } from '../context/MapContext';
import { useDebounce } from '../hooks/useDebounce';
import LAYER_CONFIG from '../layers/layerConfig';

function SearchBar() {
  const { state, flyTo, setSelectedFeature, setSidebar } = useMapContext();
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const debouncedQuery = useDebounce(query, 250);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Build a flat searchable list from all loaded layer data
  const allFeatures = useMemo(() => {
    const features = [];
    const layers = [...LAYER_CONFIG, ...(state.customLayers || [])];
    for (const layer of layers) {
      const data = state.layerData[layer.id];
      if (!data) continue;
      for (const f of data) {
        features.push({ ...f, layerId: layer.id, layerLabel: layer.label, layerEmoji: layer.emoji, layerColor: layer.color });
      }
    }
    return features;
  }, [state.layerData, state.customLayers]);

  // Filter by debounced query
  const results = useMemo(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) return [];
    const q = debouncedQuery.toLowerCase();
    return allFeatures
      .filter(f => f.name.toLowerCase().includes(q))
      .slice(0, 10);
  }, [debouncedQuery, allFeatures]);

  const [externalResults, setExternalResults] = useState([]);
  const [isLoadingExternal, setIsLoadingExternal] = useState(false);

  // Search Nominatim, bounding strictly to Kerala viewbox
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 3) {
      setExternalResults([]);
      return;
    }

    setIsLoadingExternal(true);
    const controller = new AbortController();
    
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(debouncedQuery)}&viewbox=74.52,12.79,77.41,8.18&bounded=1&limit=5&addressdetails=1`;
    
    fetch(url, { signal: controller.signal })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const mapped = data.map(item => {
            const displayName = item.display_name.split(',')[0];
            const subtext = item.display_name.split(',').slice(1, 4).join(',').trim();
            return {
              id: `external-${item.place_id}`,
              name: displayName,
              subtext: subtext || item.type,
              lat: parseFloat(item.lat),
              lon: parseFloat(item.lon),
              isExternal: true,
              layerColor: '#3498db',
              layerEmoji: '🗺️',
              layerLabel: item.class ? item.class.charAt(0).toUpperCase() + item.class.slice(1) : 'Location'
            };
          });
          setExternalResults(mapped);
        }
        setIsLoadingExternal(false);
      })
      .catch(err => {
        if (err.name !== 'AbortError') {
          console.error('Nominatim Geocoding Error:', err);
          setIsLoadingExternal(false);
        }
      });

    return () => controller.abort();
  }, [debouncedQuery]);

  // Combine local and external results
  const combinedResults = useMemo(() => {
    const localMatches = results;
    const filteredExternal = externalResults.filter(ext => {
      return !localMatches.some(loc => {
        const distance = Math.sqrt(Math.pow(loc.lat - ext.lat, 2) + Math.pow(loc.lon - ext.lon, 2));
        return distance < 0.0001;
      });
    });
    return [...localMatches, ...filteredExternal];
  }, [results, externalResults]);

  const handleSelect = (feature) => {
    flyTo({ lat: feature.lat, lon: feature.lon, zoom: 15 });
    setSelectedFeature(feature);
    setQuery(feature.name);
    setIsFocused(false);
    // Close mobile sidebar
    setSidebar(false);
  };

  const handleClear = () => {
    setQuery('');
    setSelectedFeature(null);
    inputRef.current?.focus();
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const showDropdown = isFocused && debouncedQuery.length >= 2;

  return (
    <div ref={dropdownRef} style={{ position: 'relative', width: '100%' }}>
      {/* Input */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 14px',
          background: 'var(--bg-secondary)',
          borderRadius: '12px',
          border: `1.5px solid ${isFocused ? 'var(--accent)' : 'var(--border-color)'}`,
          transition: 'border-color 0.2s ease',
        }}
      >
        <FiSearch style={{ color: 'var(--text-muted)', fontSize: '16px', flexShrink: 0 }} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder="Search places…"
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--text-primary)',
            fontSize: '14px',
            fontFamily: 'inherit',
          }}
        />
        {query && (
          <button
            onClick={handleClear}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: 'none',
              background: 'var(--bg-tertiary)',
              borderRadius: '6px',
              width: '22px',
              height: '22px',
              cursor: 'pointer',
              color: 'var(--text-muted)',
            }}
          >
            <FiX size={12} />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: '6px',
            background: 'var(--bg-primary)',
            borderRadius: '12px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-xl)',
            maxHeight: '320px',
            overflowY: 'auto',
            zIndex: 100,
          }}
          className="fade-in"
        >
          {isLoadingExternal && (
            <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--border-color)', fontSize: '11px', color: 'var(--accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="spinner" style={{ width: '12px', height: '12px', borderWidth: '1.5px', borderTopColor: 'var(--accent)' }}></span>
              Searching OSM Geocoder live…
            </div>
          )}
          {combinedResults.length === 0 ? (
            <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              {isLoadingExternal ? 'Searching…' : 'No results found in Kerala'}
            </div>
          ) : (
            combinedResults.map((f) => (
              <div
                key={f.id}
                onClick={() => handleSelect(f)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--border-color)',
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <FiMapPin style={{ color: f.layerColor, fontSize: '14px', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 500,
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {f.name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {f.isExternal ? f.subtext : f.layerLabel}
                  </div>
                </div>
                <span style={{ fontSize: '16px' }}>{f.layerEmoji}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default React.memo(SearchBar);
