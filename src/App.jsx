/**
 * App.jsx — Root layout for Kerala GIS Dashboard.
 * Desktop: sidebar on left + map on right.
 * Mobile: full-screen map + slide-out drawer.
 */
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import MapView from './components/MapView';
import MobileDrawer from './components/MobileDrawer';
import ExportModal from './components/ExportModal';
import { useMapContext } from './context/MapContext';

function App() {
  const { state, toggleExcludeFeature } = useMapContext();
  const [exportOpen, setExportOpen] = useState(false);
  const [exportInitialLayer, setExportInitialLayer] = useState(null);
  const [exportInitialFileType, setExportInitialFileType] = useState('csv');

  const openExport = (layerId = null, fileType = 'csv') => {
    setExportInitialLayer(layerId);
    setExportInitialFileType(fileType);
    setExportOpen(true);
  };

  return (
    <div
      style={{
        display: 'flex',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      {/* Map (Full Screen) */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}>
        <MapView />
      </div>

      {/* Desktop Floating Sidebar */}
      <div
        className="desktop-sidebar"
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          bottom: '20px',
          width: 'var(--sidebar-width)',
          zIndex: 1000,
          pointerEvents: 'none', // Allow clicks to pass through wrapper
        }}
      >
        <div style={{ pointerEvents: 'auto', width: '100%', height: '100%' }}>
          <Sidebar openExport={openExport} />
        </div>
      </div>

      {/* Mobile Drawer (hidden on desktop) */}
      <div style={{ zIndex: 1000, position: 'relative' }}>
         <MobileDrawer openExport={openExport} />
      </div>

      {/* Professional GIS Export Wizard Modal */}
      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        initialLayerId={exportInitialLayer}
        initialFileType={exportInitialFileType}
        layerData={state.layerData}
        activeLayers={state.activeLayers}
        excludedFeatures={state.excludedFeatures}
        toggleExcludeFeature={toggleExcludeFeature}
      />

      {/* Responsive CSS */}
      <style>{`
        @media (max-width: 768px) {
          .desktop-sidebar {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
