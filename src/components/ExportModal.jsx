/**
 * ExportModal — High-end GIS Export Wizard allowing users to filter, search,
 * and selectively select/deselect items, districts, and layers before exporting.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { FiX, FiDownload, FiSearch, FiCheckSquare, FiSquare } from 'react-icons/fi';
import LAYER_CONFIG from '../layers/layerConfig';
import { toCSV, toGeoJSON, downloadFile, getDistrictForPoint } from '../utils/helpers';

const KERALA_DISTRICTS = [
  'Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam',
  'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta',
  'Thiruvananthapuram', 'Thrissur', 'Wayanad'
];

function ExportModal({ isOpen, onClose, initialLayerId, initialFileType, layerData, activeLayers, excludedFeatures, toggleExcludeFeature }) {
  const [fileType, setFileType] = useState('csv'); // 'csv' | 'geojson'
  const [selectedLayers, setSelectedLayers] = useState({});
  const [selectedDistricts, setSelectedDistricts] = useState({});
  const [deselectedItemIds, setDeselectedItemIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [districtsGeoJson, setDistrictsGeoJson] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Load districts GeoJSON for Point-in-Polygon calculations
  useEffect(() => {
    if (isOpen) {
      fetch('/kerala_districts.json')
        .then(res => res.json())
        .then(data => setDistrictsGeoJson(data))
        .catch(err => console.error('Error loading districts in ExportModal:', err));
    }
  }, [isOpen]);

  // Reset/Initialize selection states when modal opens
  useEffect(() => {
    if (isOpen) {
      // Initialize file format based on trigger
      setFileType(initialFileType || 'csv');

      // 1. Initialize selected layers based on active layers or initial layer trigger
      const initialLayers = {};
      LAYER_CONFIG.forEach(layer => {
        if (initialLayerId) {
          initialLayers[layer.id] = layer.id === initialLayerId;
        } else {
          initialLayers[layer.id] = !!activeLayers[layer.id];
        }
      });
      setSelectedLayers(initialLayers);

      // 2. Initialize selected districts (all true by default)
      const initialDistricts = {};
      KERALA_DISTRICTS.forEach(d => {
        initialDistricts[d] = true;
      });
      setSelectedDistricts(initialDistricts);

      // 3. Initialize deselected items with map exclusions
      const initiallyDeselected = new Set();
      Object.entries(excludedFeatures || {}).forEach(([key, isExcluded]) => {
        if (isExcluded) {
          const parts = key.split('-');
          const featId = parts.slice(1).join('-');
          // Try converting to number if possible, else keep string
          initiallyDeselected.add(isNaN(featId) ? featId : Number(featId));
        }
      });
      setDeselectedItemIds(initiallyDeselected);
      setSearchQuery('');
    }
  }, [isOpen, initialLayerId, activeLayers, excludedFeatures, initialFileType]);

  // Compute all available raw features based on layer selection
  const rawFeatures = useMemo(() => {
    const list = [];
    Object.entries(selectedLayers).forEach(([layerId, isSelected]) => {
      if (isSelected && layerData[layerId]) {
        const config = LAYER_CONFIG.find(l => l.id === layerId);
        layerData[layerId].forEach(feature => {
          list.push({
            ...feature,
            layerId,
            layerLabel: config ? config.label : layerId,
            layerColor: config ? config.color : '#888',
          });
        });
      }
    });
    return list;
  }, [selectedLayers, layerData]);

  // Dynamically assign and cache district names for all raw features
  const featuresWithDistrict = useMemo(() => {
    if (!districtsGeoJson) {
      return rawFeatures.map(f => ({ ...f, districtName: 'Loading…' }));
    }
    return rawFeatures.map(f => ({
      ...f,
      districtName: getDistrictForPoint(f.lat, f.lon, districtsGeoJson)
    }));
  }, [rawFeatures, districtsGeoJson]);

  // Apply district checklist filter and search queries to the feature list
  const filteredFeatures = useMemo(() => {
    return featuresWithDistrict.filter(f => {
      // 1. Filter by district checkbox
      const isDistrictSelected = selectedDistricts[f.districtName] !== false; // true by default or if not resolved yet
      if (!isDistrictSelected) return false;

      // 2. Filter by search input
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchesName = f.name?.toLowerCase().includes(query);
        const matchesDistrict = f.districtName?.toLowerCase().includes(query);
        const matchesCategory = f.layerLabel?.toLowerCase().includes(query);
        if (!matchesName && !matchesDistrict && !matchesCategory) return false;
      }

      return true;
    });
  }, [featuresWithDistrict, selectedDistricts, searchQuery]);

  // Features that are fully selected for export
  const exportableFeatures = useMemo(() => {
    return filteredFeatures.filter(f => !deselectedItemIds.has(f.id));
  }, [filteredFeatures, deselectedItemIds]);

  // Handlers for Layer checklist
  const handleToggleLayer = (layerId) => {
    setSelectedLayers(prev => ({ ...prev, [layerId]: !prev[layerId] }));
  };

  const handleSelectAllLayers = (val) => {
    const next = {};
    LAYER_CONFIG.forEach(l => {
      next[l.id] = val;
    });
    setSelectedLayers(next);
  };

  // Handlers for District checklist
  const handleToggleDistrict = (distName) => {
    setSelectedDistricts(prev => ({ ...prev, [distName]: !prev[distName] }));
  };

  const handleSelectAllDistricts = (val) => {
    const next = {};
    KERALA_DISTRICTS.forEach(d => {
      next[d] = val;
    });
    setSelectedDistricts(next);
  };

  // Handlers for Individual POI checklist
  const handleToggleItem = (itemId, layerId) => {
    setDeselectedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });

    if (toggleExcludeFeature) {
      toggleExcludeFeature(layerId, itemId);
    }
  };

  const handleToggleAllFilteredItems = () => {
    const allFilteredAreSelected = filteredFeatures.every(f => !deselectedItemIds.has(f.id));
    
    // 1. Update local checkboxes state
    setDeselectedItemIds(prev => {
      const next = new Set(prev);
      if (allFilteredAreSelected) {
        // Deselect all currently filtered features
        filteredFeatures.forEach(f => next.add(f.id));
      } else {
        // Select all currently filtered features (remove them from deselected set)
        filteredFeatures.forEach(f => next.delete(f.id));
      }
      return next;
    });

    // 2. Sync all these toggles to the global map state!
    if (toggleExcludeFeature) {
      filteredFeatures.forEach(f => {
        const key = `${f.layerId}-${f.id}`;
        const isCurrentlyExcluded = !!excludedFeatures[key];
        if (allFilteredAreSelected && !isCurrentlyExcluded) {
          toggleExcludeFeature(f.layerId, f.id);
        } else if (!allFilteredAreSelected && isCurrentlyExcluded) {
          toggleExcludeFeature(f.layerId, f.id);
        }
      });
    }
  };

  // Perform package and download
  const handleDownload = () => {
    if (exportableFeatures.length === 0) return;
    setIsProcessing(true);

    setTimeout(() => {
      try {
        if (fileType === 'csv') {
          // Format as merged CSV
          const csvContent = toCSV(exportableFeatures, 'Merged GIS Export');
          downloadFile(csvContent, `kerala_gis_export_${Date.now()}.csv`, 'text/csv');
        } else {
          // Format as merged GeoJSON
          const geojson = toGeoJSON(exportableFeatures, 'Kerala GIS Select Export');
          downloadFile(
            JSON.stringify(geojson, null, 2),
            `kerala_gis_export_${Date.now()}.geojson`,
            'application/geo+json'
          );
        }
        onClose();
      } catch (err) {
        console.error('Export failed:', err);
        alert('Export failed. Please try selecting fewer items.');
      } finally {
        setIsProcessing(false);
      }
    }, 100);
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '1000px',
          height: '85vh',
          maxHeight: '750px',
          background: 'var(--bg-primary)',
          borderRadius: '16px',
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'modalSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-secondary)',
          }}
        >
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              🗺️ Professional GIS Data Export Wizard
            </h3>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
              Select layers, filter by district, and check/uncheck individual rows to compose your custom dataset.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              padding: '6px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s',
            }}
            className="hover-bg-secondary"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
          {/* Left Panel: Configuration Filters */}
          <div
            style={{
              width: '320px',
              borderRight: '1px solid var(--border-color)',
              overflowY: 'auto',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              background: 'var(--bg-secondary)',
            }}
          >
            {/* File Format Selector */}
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                1. File Format
              </div>
              <div style={{ display: 'flex', gap: '6px', background: 'var(--bg-primary)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <button
                  onClick={() => setFileType('csv')}
                  style={{
                    flex: 1, padding: '8px', borderRadius: '6px', border: 'none',
                    background: fileType === 'csv' ? 'var(--accent)' : 'transparent',
                    color: fileType === 'csv' ? 'var(--bg-primary)' : 'var(--text-secondary)',
                    fontWeight: 600, fontSize: '12px', cursor: 'pointer',
                    transition: 'transform 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out), box-shadow 150ms var(--ease-out)',
                  }}
                >
                  CSV Spreadsheet
                </button>
                <button
                  onClick={() => setFileType('geojson')}
                  style={{
                    flex: 1, padding: '8px', borderRadius: '6px', border: 'none',
                    background: fileType === 'geojson' ? 'var(--accent)' : 'transparent',
                    color: fileType === 'geojson' ? 'var(--bg-primary)' : 'var(--text-secondary)',
                    fontWeight: 600, fontSize: '12px', cursor: 'pointer',
                    transition: 'transform 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out), box-shadow 150ms var(--ease-out)',
                  }}
                >
                  GeoJSON Vector
                </button>
              </div>
            </div>

            {/* Categories Layer Filter */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  2. Categories
                </span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button onClick={() => handleSelectAllLayers(true)} style={{ background: 'transparent', border: 'none', fontSize: '9px', fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}>All</button>
                  <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>|</span>
                  <button onClick={() => handleSelectAllLayers(false)} style={{ background: 'transparent', border: 'none', fontSize: '9px', fontWeight: 600, color: 'var(--text-muted)', cursor: 'pointer' }}>None</button>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '160px', overflowY: 'auto', background: 'var(--bg-primary)', padding: '8px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                {LAYER_CONFIG.map(layer => {
                  const hasData = !!(layerData[layer.id]?.length);
                  return (
                    <label
                      key={layer.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px',
                        color: hasData ? 'var(--text-primary)' : 'var(--text-muted)',
                        padding: '4px', borderRadius: '4px', cursor: 'pointer',
                        background: selectedLayers[layer.id] ? `${layer.color}08` : 'transparent',
                      }}
                      className="hover-bg-secondary"
                    >
                      <input
                        type="checkbox"
                        checked={!!selectedLayers[layer.id]}
                        onChange={() => handleToggleLayer(layer.id)}
                        disabled={!hasData && !initialLayerId}
                        style={{ cursor: 'pointer', accentColor: 'var(--accent)' }}
                      />
                      <span style={{ fontSize: '12px' }}>{layer.emoji}</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {layer.label}
                      </span>
                      <span style={{ fontSize: '9px', fontWeight: 600, color: layer.color }}>
                        ({layerData[layer.id]?.length || 0})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* District Spatial Filter */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '180px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  3. Kerala Districts
                </span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button onClick={() => handleSelectAllDistricts(true)} style={{ background: 'transparent', border: 'none', fontSize: '9px', fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}>All</button>
                  <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>|</span>
                  <button onClick={() => handleSelectAllDistricts(false)} style={{ background: 'transparent', border: 'none', fontSize: '9px', fontWeight: 600, color: 'var(--text-muted)', cursor: 'pointer' }}>None</button>
                </div>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto', background: 'var(--bg-primary)', padding: '8px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                {KERALA_DISTRICTS.map(dist => (
                  <label
                    key={dist}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px',
                      color: 'var(--text-primary)', padding: '3px 4px', borderRadius: '4px', cursor: 'pointer',
                    }}
                    className="hover-bg-secondary"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDistricts[dist] !== false}
                      onChange={() => handleToggleDistrict(dist)}
                      style={{ cursor: 'pointer', accentColor: 'var(--accent)' }}
                    />
                    <span>{dist}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel: Interactive Checklist Table */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px', minWidth: 0 }}>
            {/* Search & Bulk Toggle Controls */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
                <FiSearch style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)', fontSize: '14px' }} />
                <input
                  type="text"
                  placeholder="Search establishments by name, district, or category..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%', padding: '8px 12px 8px 32px', borderRadius: '8px',
                    border: '1px solid var(--border-color)', background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)', fontSize: '12px', fontFamily: 'inherit',
                  }}
                />
              </div>
              <button
                onClick={handleToggleAllFilteredItems}
                disabled={filteredFeatures.length === 0}
                style={{
                  display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 12px',
                  borderRadius: '8px', border: '1px solid var(--border-color)',
                  background: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '11px',
                  color: 'var(--text-secondary)', fontWeight: 500, fontFamily: 'inherit',
                }}
              >
                {filteredFeatures.every(f => !deselectedItemIds.has(f.id)) ? (
                  <>
                    <FiSquare size={12} /> Deselect Filtered
                  </>
                ) : (
                  <>
                    <FiCheckSquare size={12} /> Select Filtered
                  </>
                )}
              </button>
            </div>

            {/* Establishments Table */}
            <div
              style={{
                flex: 1, border: '1px solid var(--border-color)', borderRadius: '8px',
                background: 'var(--bg-primary)', overflow: 'hidden', display: 'flex',
                flexDirection: 'column', minHeight: 0,
              }}
            >
              {/* Table Header */}
              <div
                style={{
                  display: 'flex', padding: '10px 14px', background: 'var(--bg-secondary)',
                  borderBottom: '1px solid var(--border-color)', fontSize: '11px',
                  fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase',
                }}
              >
                <div style={{ width: '40px' }}>Use</div>
                <div style={{ flex: 2, overflow: 'hidden' }}>Establishment Name</div>
                <div style={{ width: '130px' }}>Category</div>
                <div style={{ width: '120px' }}>District</div>
                <div style={{ width: '130px', textAlign: 'right' }}>Coordinates</div>
              </div>

              {/* Table Body */}
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {filteredFeatures.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    {rawFeatures.length === 0 ? (
                      <div>⚠️ Select one or more categories on the left to start.</div>
                    ) : (
                      <div>🔍 No establishments match the search query or district filters.</div>
                    )}
                  </div>
                ) : (
                  filteredFeatures.map(f => {
                    const isChecked = !deselectedItemIds.has(f.id);
                    return (
                      <div
                        key={f.id}
                        onClick={() => handleToggleItem(f.id, f.layerId)}
                        style={{
                          display: 'flex', padding: '8px 14px', alignItems: 'center',
                          borderBottom: '1px solid var(--border-color)', fontSize: '11px',
                          color: isChecked ? 'var(--text-primary)' : 'var(--text-muted)',
                          background: isChecked ? 'transparent' : 'rgba(0,0,0,0.01)',
                          cursor: 'pointer',
                          transition: 'background 0.1s',
                        }}
                        className="hover-bg-secondary"
                      >
                        {/* Checkbox */}
                        <div style={{ width: '40px' }} onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleItem(f.id, f.layerId)}
                            style={{ cursor: 'pointer', accentColor: 'var(--accent)' }}
                          />
                        </div>
                        {/* Name */}
                        <div style={{ flex: 2, fontWeight: isChecked ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: '10px' }}>
                          {f.name}
                        </div>
                        {/* Category */}
                        <div style={{ width: '130px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '10px' }}>{LAYER_CONFIG.find(l => l.id === f.layerId)?.emoji}</span>
                          <span
                            style={{
                              background: `${f.layerColor}15`, color: f.layerColor,
                              padding: '2px 6px', borderRadius: '4px', fontSize: '9px', fontWeight: 600,
                            }}
                          >
                            {f.layerLabel}
                          </span>
                        </div>
                        {/* District */}
                        <div style={{ width: '120px', color: isChecked && f.districtName === 'Outside Kerala' ? '#e74c3c' : 'inherit' }}>
                          {f.districtName}
                        </div>
                        {/* Coordinates */}
                        <div style={{ width: '130px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                          {f.lat.toFixed(5)}, {f.lon.toFixed(5)}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-secondary)',
          }}
        >
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Selected <strong style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{exportableFeatures.length.toLocaleString()}</strong> of <strong style={{ fontFamily: 'var(--font-mono)' }}>{filteredFeatures.length.toLocaleString()}</strong> establishments for export
            {deselectedItemIds.size > 0 && <span style={{ color: 'var(--text-muted)' }}> ({deselectedItemIds.size} manually deselected)</span>}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={onClose}
              style={{
                padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-color)',
                background: 'var(--bg-primary)', color: 'var(--text-secondary)',
                fontWeight: 600, fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleDownload}
              disabled={exportableFeatures.length === 0 || isProcessing}
              style={{
                padding: '8px 16px', borderRadius: '8px', border: 'none',
                background: exportableFeatures.length === 0 ? 'var(--border-color)' : 'var(--accent)',
                color: exportableFeatures.length === 0 ? 'var(--text-muted)' : 'var(--bg-primary)',
                fontWeight: 600, fontSize: '12px', cursor: exportableFeatures.length === 0 ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'inherit',
                boxShadow: exportableFeatures.length === 0 ? 'none' : '0 4px 6px -1px rgba(34,197,94,0.2)',
                transition: 'transform 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out), box-shadow 150ms var(--ease-out)',
              }}
            >
              <FiDownload size={14} />
              {isProcessing ? 'Processing…' : `Export Selected (${exportableFeatures.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default React.memo(ExportModal);
