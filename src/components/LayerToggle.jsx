/**
 * LayerToggle — Individual layer toggle switch with icon, label, count, and export buttons.
 */
import React, { useCallback, useMemo } from 'react';
import { FiDownload, FiTrash2 } from 'react-icons/fi';
import { useMapContext } from '../context/MapContext';

function LayerToggle({ layer, openExport }) {
  const { state, toggleLayer, removeCustomLayer } = useMapContext();
  const isActive = !!state.activeLayers[layer.id];
  const isLoading = !!state.loadingLayers[layer.id];
  const error = state.layerErrors[layer.id];
  const data = state.layerData[layer.id] || [];
  const count = useMemo(() => {
    return data.filter(f => !state.excludedFeatures[`${layer.id}-${f.id}`]).length;
  }, [data, state.excludedFeatures, layer.id]);

  const handleToggle = useCallback(() => {
    toggleLayer(layer.id);
  }, [layer.id, toggleLayer]);

  const handleExportGeoJSON = useCallback((e) => {
    e.stopPropagation();
    if (!data.length) return;
    openExport(layer.id, 'geojson');
  }, [data.length, layer.id, openExport]);

  const handleExportCSV = useCallback((e) => {
    e.stopPropagation();
    if (!data.length) return;
    openExport(layer.id, 'csv');
  }, [data.length, layer.id, openExport]);

  const Icon = layer.icon;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '8px 12px',
        borderRadius: '8px',
        background: isActive ? `${layer.color}15` : 'transparent',
        border: `1px solid ${isActive ? `${layer.color}30` : 'transparent'}`,
        transition: 'transform 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out)',
        cursor: 'pointer',
      }}
      onClick={handleToggle}
      onMouseOver={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-tertiary)'; }}
      onMouseOut={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
    >
      {/* Icon */}
      <div
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '6px',
          background: isActive ? `${layer.color}25` : 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transition: 'transform 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out)',
        }}
      >
        <Icon style={{ color: isActive ? layer.color : 'var(--text-muted)', fontSize: '14px' }} />
      </div>

      {/* Label + count */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            transition: 'color 0.2s ease',
          }}
        >
          {layer.label}
        </div>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          {isLoading ? (
            <span style={{ color: layer.color }}>Loading…</span>
          ) : error ? (
            <span style={{ color: 'var(--color-destructive)' }}>Error</span>
          ) : isActive && count > 0 ? (
            <span style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-secondary)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>
              {count.toLocaleString()}
            </span>
          ) : isActive ? (
            <span>No data</span>
          ) : (
            <span>Off</span>
          )}
        </div>
      </div>

      {/* Export buttons — only when data is loaded */}
      {isActive && count > 0 && (
        <div style={{ display: 'flex', gap: '4px', flexShrink: 0, marginRight: '4px' }}>
          <button
            onClick={handleExportCSV}
            title="Export CSV"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '24px',
              height: '24px',
              borderRadius: '4px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-primary)',
              cursor: 'pointer',
              fontSize: '8px',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              transition: 'transform 150ms var(--ease-out), background-color 150ms var(--ease-out)',
            }}
            onMouseEnter={e => { e.target.style.background = layer.color; e.target.style.color = 'white'; e.target.style.borderColor = layer.color; }}
            onMouseLeave={e => { e.target.style.background = 'var(--bg-primary)'; e.target.style.color = 'var(--text-secondary)'; e.target.style.borderColor = 'var(--border-color)'; }}
          >
            CSV
          </button>
          <button
            onClick={handleExportGeoJSON}
            title="Export GeoJSON"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '24px',
              height: '24px',
              borderRadius: '4px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-primary)',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              transition: 'transform 150ms var(--ease-out), background-color 150ms var(--ease-out)',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = layer.color; e.currentTarget.style.color = 'white'; e.currentTarget.style.borderColor = layer.color; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-primary)'; e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border-color)'; }}
          >
            <FiDownload size={10} />
          </button>
        </div>
      )}

      {/* Remove dynamic layer button */}
      {layer.isCustom && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            removeCustomLayer(layer.id);
          }}
          title="Remove Dynamic Category"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '24px',
            height: '24px',
            borderRadius: '4px',
            border: 'none',
            background: 'transparent',
            color: '#e74c3c',
            cursor: 'pointer',
            transition: 'background-color 150ms var(--ease-out), color 150ms var(--ease-out)',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#e74c3c20'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
        >
          <FiTrash2 size={12} />
        </button>
      )}

      {/* Toggle switch */}
      <div
        className={`toggle-switch ${isActive ? 'active' : ''}`}
        style={isActive ? { background: layer.color, transform: 'scale(0.85)' } : { transform: 'scale(0.85)' }}
      />
    </div>
  );
}

export default React.memo(LayerToggle);
