/**
 * MobileDrawer — Slide-out sidebar drawer for mobile viewports.
 * Shows a hamburger button that opens the sidebar as an overlay.
 */
import React from 'react';
import { FiMenu, FiX } from 'react-icons/fi';
import { useMapContext } from '../context/MapContext';
import Sidebar from './Sidebar';

function MobileDrawer({ openExport }) {
  const { state, toggleSidebar } = useMapContext();

  return (
    <>
      {/* Hamburger button — visible only on mobile */}
      <button
        onClick={toggleSidebar}
        style={{
          position: 'fixed',
          top: '14px',
          left: '14px',
          zIndex: 1100,
          width: '42px',
          height: '42px',
          borderRadius: '12px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-glass)',
          backdropFilter: 'blur(12px)',
          boxShadow: 'var(--shadow-lg)',
          display: 'none', /* hidden on desktop */
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'var(--text-primary)',
          fontSize: '20px',
        }}
        className="mobile-menu-btn"
      >
        {state.sidebarOpen ? <FiX /> : <FiMenu />}
      </button>

      {/* Overlay */}
      {state.sidebarOpen && (
        <div
          onClick={toggleSidebar}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1050,
            background: 'rgba(0,0,0,0.4)',
            backdropFilter: 'blur(2px)',
          }}
          className="mobile-overlay"
        />
      )}

      {/* Drawer */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: '320px',
          maxWidth: '85vw',
          zIndex: 1060,
          transform: state.sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: state.sidebarOpen ? 'var(--shadow-xl)' : 'none',
        }}
        className="mobile-drawer"
      >
        <Sidebar openExport={openExport} />
      </div>

      {/* CSS for mobile visibility */}
      <style>{`
        @media (max-width: 768px) {
          .mobile-menu-btn { display: flex !important; }
        }
        @media (min-width: 769px) {
          .mobile-overlay { display: none !important; }
          .mobile-drawer { display: none !important; }
        }
      `}</style>
    </>
  );
}

export default MobileDrawer;
