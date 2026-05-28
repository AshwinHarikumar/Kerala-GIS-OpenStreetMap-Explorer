import React from 'react';
import { formatCoords, formatTagValue } from '../utils/helpers';
import { useMapContext } from '../context/MapContext';

/** Tags worth displaying in the popup (label → OSM key) */
const DISPLAY_TAGS = [
  { label: 'Address', key: 'addr:full' },
  { label: 'Street', key: 'addr:street' },
  { label: 'City', key: 'addr:city' },
  { label: 'Postcode', key: 'addr:postcode' },
  { label: 'Phone', key: 'phone' },
  { label: 'Website', key: 'website' },
  { label: 'Hours', key: 'opening_hours' },
  { label: 'Operator', key: 'operator' },
  { label: 'Religion', key: 'religion' },
  { label: 'Denomination', key: 'denomination' },
  { label: 'Speciality', key: 'healthcare:speciality' },
  { label: 'Cuisine', key: 'cuisine' },
  { label: 'Wheelchair', key: 'wheelchair' },
];

function MarkerPopup({ feature, layerConfig }) {
  const { toggleExcludeFeature } = useMapContext();
  const { name, lat, lon, tags } = feature;

  // Filter to tags that actually have values
  const visibleTags = DISPLAY_TAGS.filter(t => tags?.[t.key]);

  return (
    <div className="popup-content">
      {/* Header */}
      <div className="popup-header">
        <span style={{ fontSize: '24px' }}>{layerConfig.emoji}</span>
        <div>
          <div style={{ fontWeight: 600, fontSize: '15px', lineHeight: 1.3 }}>
            {name}
          </div>
          <span
            className="popup-category-badge"
            style={{
              background: `${layerConfig.color}18`,
              color: layerConfig.color,
            }}
          >
            {layerConfig.label}
          </span>
        </div>
      </div>

      {/* Coordinates */}
      <div className="popup-row">
        <span className="popup-label">📍 Coords</span>
        <span className="popup-value" style={{ fontSize: '12px', fontFamily: 'monospace' }}>
          {formatCoords(lat, lon)}
        </span>
      </div>

      {/* OSM Tags */}
      {visibleTags.map(({ label, key }) => (
        <div className="popup-row" key={key}>
          <span className="popup-label">{label}</span>
          <span className="popup-value">
            {key === 'website' ? (
              <a
                href={tags[key]}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent)', textDecoration: 'none' }}
              >
                Link ↗
              </a>
            ) : (
              formatTagValue(key, tags[key])
            )}
          </span>
        </div>
      ))}

      {/* OSM ID */}
      <div
        className="popup-row"
        style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}
      >
        <span className="popup-label" style={{ fontSize: '11px' }}>OSM ID</span>
        <span className="popup-value" style={{ fontSize: '11px', fontFamily: 'monospace' }}>
          <a
            href={`https://www.openstreetmap.org/${feature.type}/${feature.id}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--accent)', textDecoration: 'none' }}
          >
            {feature.type}/{feature.id}
          </a>
        </span>
      </div>

      {/* Deselect / Exclude Button */}
      <div style={{ marginTop: '12px' }}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleExcludeFeature(layerConfig.id, feature.id);
          }}
          style={{
            width: '100%',
            padding: '6px 10px',
            borderRadius: '8px',
            border: '1px solid #e74c3c',
            background: 'transparent',
            color: '#e74c3c',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            fontFamily: 'inherit',
            transition: 'all 0.2s ease',
          }}
          className="hover-exclude-btn"
        >
          ❌ Deselect / Hide Point
        </button>
      </div>
    </div>
  );
}

export default React.memo(MarkerPopup);
