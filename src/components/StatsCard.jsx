import React from 'react';
import { FiLayers, FiMapPin } from 'react-icons/fi';

const ICON_MAP = {
  Layers: <FiLayers size={16} />,
  Points: <FiMapPin size={16} />
};

function StatsCard({ icon, label, value, color }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 14px',
        background: 'var(--bg-secondary)',
        borderRadius: '12px',
        border: '1px solid var(--border-color)',
        flex: 1,
        minWidth: '140px',
      }}
    >
      <div
        style={{
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          background: `${color}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '18px',
          flexShrink: 0,
          color: color, // Set icon color to highlight color
        }}
      >
        {ICON_MAP[icon] || icon}
      </div>
      <div>
        <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, marginTop: '2px' }}>
          {label}
        </div>
      </div>
    </div>
  );
}

export default React.memo(StatsCard);
