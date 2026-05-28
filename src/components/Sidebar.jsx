/**
 * Sidebar — Main sidebar with search, stats, layer toggles, and export controls.
 */
import React, { useMemo, useState } from 'react';
import { FiLayers, FiSun, FiMoon, FiCheckSquare, FiSquare, FiDownload, FiPlus, FiMapPin } from 'react-icons/fi';
import { useMapContext } from '../context/MapContext';
import LAYER_CONFIG from '../layers/layerConfig';
import SearchBar from './SearchBar';
import StatsCard from './StatsCard';
import LayerToggle from './LayerToggle';
function getCustomLayerMetadata(keyword) {
  const k = keyword.trim().toLowerCase();
  let emoji = '🔍';
  
  if (k.includes('park') || k.includes('garden') || k.includes('playground') || k.includes('leisure')) emoji = '🌳';
  else if (k.includes('restau') || k.includes('food') || k.includes('dine') || k.includes('eat')) emoji = '🍔';
  else if (k.includes('cafe') || k.includes('coffee') || k.includes('tea')) emoji = '☕';
  else if (k.includes('fuel') || k.includes('gas') || k.includes('petrol')) emoji = '⛽';
  else if (k.includes('atm') || k.includes('cash') || k.includes('money')) emoji = '💵';
  else if (k.includes('police') || k.includes('cop') || k.includes('security')) emoji = '👮';
  else if (k.includes('fire') || k.includes('brigade')) emoji = '🚒';
  else if (k.includes('library') || k.includes('book') || k.includes('read')) emoji = '📚';
  else if (k.includes('pharm') || k.includes('drug') || k.includes('med')) emoji = '💊';
  else if (k.includes('hotel') || k.includes('resort') || k.includes('stay') || k.includes('hostel')) emoji = '🏨';
  else if (k.includes('beach') || k.includes('coast') || k.includes('sea') || k.includes('sand')) emoji = '🏖️';
  else if (k.includes('waterfall') || k.includes('stream') || k.includes('river') || k.includes('lake')) emoji = '🌊';
  else if (k.includes('stadium') || k.includes('arena') || k.includes('sport') || k.includes('ground')) emoji = '🏟️';
  else if (k.includes('gym') || k.includes('fit') || k.includes('workout') || k.includes('health')) emoji = '💪';
  else if (k.includes('shop') || k.includes('store') || k.includes('market') || k.includes('grocer')) emoji = '🛒';
  else if (k.includes('bar') || k.includes('pub') || k.includes('beer') || k.includes('wine')) emoji = '🍻';
  else if (k.includes('zoo') || k.includes('animal') || k.includes('wild') || k.includes('forest')) emoji = '🦁';
  else if (k.includes('museum') || k.includes('art') || k.includes('gallery') || k.includes('exhibit')) emoji = '🏛️';

  const colors = ['#e74c3c', '#2ecc71', '#3498db', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22', '#e84393', '#00cec9', '#d63031', '#fd79a8', '#6c5ce7'];
  let hash = 0;
  for (let i = 0; i < k.length; i++) {
    hash = k.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = colors[Math.abs(hash) % colors.length];

  return { emoji, color };
}

function buildCustomQuery(keyword) {
  const k = keyword.trim().toLowerCase();
  
  const dict = {
    park: 'leisure"="park',
    parks: 'leisure"="park',
    garden: 'leisure"="garden',
    gardens: 'leisure"="garden',
    playground: 'leisure"="playground',
    playgrounds: 'leisure"="playground',
    restaurant: 'amenity"="restaurant',
    restaurants: 'amenity"="restaurant',
    food: 'amenity"="restaurant',
    cafe: 'amenity"="cafe',
    cafes: 'amenity"="cafe',
    coffee: 'amenity"="cafe',
    pub: 'amenity"="pub',
    pubs: 'amenity"="pub',
    bar: 'amenity"="bar',
    bars: 'amenity"="bar',
    fuel: 'amenity"="fuel',
    gas: 'amenity"="fuel',
    petrol: 'amenity"="fuel',
    atm: 'amenity"="atm',
    atms: 'amenity"="atm',
    cash: 'amenity"="atm',
    police: 'amenity"="police',
    police_station: 'amenity"="police',
    fire_station: 'amenity"="fire_station',
    library: 'amenity"="library',
    libraries: 'amenity"="library',
    pharmacy: 'amenity"="pharmacy',
    pharmacies: 'amenity"="pharmacy',
    medical_shop: 'amenity"="pharmacy',
    hotel: 'tourism"="hotel',
    hotels: 'tourism"="hotel',
    hostel: 'tourism"="hostel',
    hostels: 'tourism"="hostel',
    beach: 'natural"="beach',
    beaches: 'natural"="beach',
    waterfall: 'natural"="waterfall',
    waterfalls: 'natural"="waterfall',
    stadium: 'leisure"="stadium',
    stadiums: 'leisure"="stadium',
    gym: 'leisure"="fitness_centre',
    gyms: 'leisure"="fitness_centre',
    fitness: 'leisure"="fitness_centre',
    supermarket: 'shop"="supermarket',
    supermarkets: 'shop"="supermarket',
    grocery: 'shop"="supermarket',
    bakery: 'shop"="bakery',
    bakeries: 'shop"="bakery',
    dentist: 'amenity"="dentist',
    veterinary: 'amenity"="veterinary',
    cinema: 'amenity"="cinema',
    cinemas: 'amenity"="cinema',
    zoo: 'tourism"="zoo',
    aquarium: 'tourism"="aquarium',
    museum: 'tourism"="museum',
    museums: 'tourism"="museum',
    gallery: 'tourism"="gallery',
    galleries: 'tourism"="gallery'
  };

  let filter = '';
  if (dict[k]) {
    filter = `node["${dict[k]}"](area.searchArea);\n  way["${dict[k]}"](area.searchArea);`;
  } else {
    filter = `node["amenity"~"${k}",i](area.searchArea);
  way["amenity"~"${k}",i](area.searchArea);
  node["leisure"~"${k}",i](area.searchArea);
  way["leisure"~"${k}",i](area.searchArea);
  node["shop"~"${k}",i](area.searchArea);
  way["shop"~"${k}",i](area.searchArea);
  node["tourism"~"${k}",i](area.searchArea);
  way["tourism"~"${k}",i](area.searchArea);
  node["historic"~"${k}",i](area.searchArea);
  way["historic"~"${k}",i](area.searchArea);
  node["natural"~"${k}",i](area.searchArea);
  way["natural"~"${k}",i](area.searchArea);`;
  }

  return `[out:json][timeout:90];
area["ISO3166-2"="IN-KL"]->.searchArea;
(
  ${filter}
);
out center;`;
}

function Sidebar({ openExport }) {
  const { state, toggleTheme, selectAllLayers, addCustomLayer } = useMapContext();
  const [customKeyword, setCustomKeyword] = useState('');

  const handleAddCustomCategory = (e) => {
    e.preventDefault();
    if (!customKeyword.trim()) return;
    
    const word = customKeyword.trim();
    // Unique ID
    const id = 'custom_' + word.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') + '_' + Math.random().toString(36).substr(2, 4);
    
    const { emoji, color } = getCustomLayerMetadata(word);
    const query = buildCustomQuery(word);
    
    const newLayer = {
      id,
      label: word.charAt(0).toUpperCase() + word.slice(1),
      emoji,
      color,
      icon: FiMapPin,
      query,
      isCustom: true
    };
    
    addCustomLayer(newLayer);
    setCustomKeyword('');
  };

  // Stats
  const activeCount = useMemo(
    () => Object.values(state.activeLayers).filter(Boolean).length,
    [state.activeLayers]
  );

  const totalFeatures = useMemo(
    () =>
      Object.entries(state.layerData).reduce((sum, [id, data]) => {
        if (state.activeLayers[id]) {
          // Count only non-excluded visible markers
          const visibleCount = data.filter(f => !state.excludedFeatures[`${id}-${f.id}`]).length;
          return sum + visibleCount;
        }
        return sum;
      }, 0),
    [state.layerData, state.activeLayers, state.excludedFeatures]
  );

  const allLayers = useMemo(() => {
    return [...LAYER_CONFIG, ...(state.customLayers || [])];
  }, [state.customLayers]);

  const layerIds = useMemo(() => allLayers.map(l => l.id), [allLayers]);

  const handleSelectAll = () => selectAllLayers(layerIds, true);
  const handleDeselectAll = () => selectAllLayers(layerIds, false);

  const handleExportAllCSV = () => {
    openExport(null, 'csv');
  };

  const handleExportAllGeoJSON = () => {
    openExport(null, 'geojson');
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-glass)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRadius: '16px',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-xl)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 16px 12px',
          borderBottom: '1px solid var(--border-color)',
          background: 'rgba(0,0,0,0.02)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, var(--accent), var(--accent-light))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
                color: 'white'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon><line x1="9" y1="3" x2="9" y2="18"></line><line x1="15" y1="6" x2="15" y2="21"></line></svg>
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}>
                Kerala GIS
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, marginTop: '2px' }}>
                Spatial Dashboard
              </div>
            </div>
          </div>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: 'transparent',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              padding: '6px',
              transition: 'background-color 150ms var(--ease-out)',
            }}
            title={state.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {state.theme === 'light' ? <FiMoon size={14} /> : <FiSun size={14} />}
          </button>
        </div>

        {/* Search */}
        <SearchBar />
      </div>

      {/* Stats */}
      <div style={{ padding: '12px 16px', display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)' }}>
        <StatsCard icon="Layers" label="Active Layers" value={activeCount} color="var(--text-primary)" />
        <StatsCard icon="Points" label="Features" value={totalFeatures} color="var(--accent)" />
      </div>

      {/* Custom Category Search Panel */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--border-color)',
          background: 'rgba(0,0,0,0.01)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Discover Custom Category
        </div>
        <form onSubmit={handleAddCustomCategory} style={{ display: 'flex', gap: '6px' }}>
          <input
            type="text"
            value={customKeyword}
            onChange={(e) => setCustomKeyword(e.target.value)}
            placeholder="e.g. Parks, ATMs, Cafes..."
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1.5px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              outline: 'none',
              fontFamily: 'inherit',
              transition: 'border-color 0.15s ease',
            }}
            onFocus={e => e.target.style.borderColor = 'var(--accent)'}
            onBlur={e => e.target.style.borderColor = 'var(--border-color)'}
          />
          <button
            type="submit"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: 'none',
              background: 'var(--accent)',
              color: 'var(--bg-primary)',
              cursor: 'pointer',
              transition: 'transform 0.15s var(--ease-out), background-color 0.15s ease',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--accent-light)'}
            onMouseLeave={e => e.currentTarget.style.background = 'var(--accent)'}
            title="Search and Add Category Live"
          >
            <FiPlus size={16} strokeWidth={2.5} />
          </button>
        </form>
      </div>

      {/* Layer Controls Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px 8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          <FiLayers size={12} />
          Layer Control
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={handleSelectAll}
            title="Select All"
            style={{
              display: 'flex', alignItems: 'center', gap: '4px',
              padding: '4px 8px', borderRadius: '6px', border: '1px solid transparent',
              background: 'transparent', cursor: 'pointer', fontSize: '11px',
              color: 'var(--text-secondary)', fontWeight: 600, fontFamily: 'inherit',
            }}
            onMouseOver={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
            onMouseOut={e => e.currentTarget.style.background = 'transparent'}
          >
            All
          </button>
          <button
            onClick={handleDeselectAll}
            title="Deselect All"
            style={{
              display: 'flex', alignItems: 'center', gap: '4px',
              padding: '4px 8px', borderRadius: '6px', border: '1px solid transparent',
              background: 'transparent', cursor: 'pointer', fontSize: '11px',
              color: 'var(--text-secondary)', fontWeight: 600, fontFamily: 'inherit',
            }}
            onMouseOver={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
            onMouseOut={e => e.currentTarget.style.background = 'transparent'}
          >
            None
          </button>
        </div>
      </div>

      {/* Layer List */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '4px 12px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        {allLayers.map((layer) => (
          <LayerToggle key={layer.id} layer={layer} openExport={openExport} />
        ))}
      </div>

      {/* Export All Footer */}
      <div
        style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          gap: '8px',
          background: 'rgba(0,0,0,0.02)'
        }}
      >
        <button
          onClick={handleExportAllCSV}
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '12px 16px', borderRadius: '8px', background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)', border: 'none', fontWeight: 600, fontSize: '13px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)',
          }}
          onMouseOver={e => e.currentTarget.style.background = 'var(--bg-tertiary)'}
          onMouseOut={e => e.currentTarget.style.background = 'transparent'}
          title="Export all active layers as CSV"
        >
          <FiDownload size={14} />
          CSV
        </button>
        <button
          onClick={handleExportAllGeoJSON}
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: '6px', padding: '8px', borderRadius: '8px',
            border: 'none', background: 'var(--accent)',
            cursor: 'pointer', fontSize: '12px', fontWeight: 600,
            color: 'var(--bg-primary)', fontFamily: 'inherit',
            transition: 'all 0.2s ease',
          }}
          onMouseOver={e => e.currentTarget.style.background = 'var(--accent-light)'}
          onMouseOut={e => e.currentTarget.style.background = 'var(--accent)'}
          title="Export all active layers as GeoJSON"
        >
          <FiDownload size={14} />
          GeoJSON
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
