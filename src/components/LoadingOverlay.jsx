/**
 * LoadingOverlay — Displays a spinner overlay on the map while layers load.
 */
import React from 'react';
import { useMapContext } from '../context/MapContext';

function LoadingOverlay() {
  const { state } = useMapContext();

  // Check if any layer is currently loading
  const loadingLayers = Object.entries(state.loadingLayers)
    .filter(([, loading]) => loading)
    .map(([id]) => id);

  if (loadingLayers.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '10px 20px',
        background: 'var(--bg-glass)',
        backdropFilter: 'blur(12px)',
        borderRadius: '12px',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--border-color)',
        fontSize: '13px',
        fontWeight: 500,
        color: 'var(--text-secondary)',
      }}
      className="fade-in"
    >
      <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }} />
      <span>Loading {loadingLayers.length} layer{loadingLayers.length > 1 ? 's' : ''}…</span>
    </div>
  );
}

export default React.memo(LoadingOverlay);
