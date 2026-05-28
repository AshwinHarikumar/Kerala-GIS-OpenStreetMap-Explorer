/**
 * iconFactory — Creates Leaflet DivIcons with colored circles and emojis.
 */
import L from 'leaflet';

// Cache icons to avoid recreating on every render
const iconCache = new Map();

/**
 * Create a custom Leaflet DivIcon for a layer.
 * @param {string} emoji - Emoji character
 * @param {string} color - Hex color
 * @param {number} size - Icon size in pixels (default 32)
 * @returns {L.DivIcon}
 */
export function createLayerIcon(emoji, color, size = 16) {
  const key = `${emoji}-${color}-${size}`;
  if (iconCache.has(key)) return iconCache.get(key);

  const icon = L.divIcon({
    className: 'custom-marker-icon',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      border: 2px solid var(--bg-primary, #020617);
      border-radius: 50%;
      box-shadow: 0 0 8px ${color}80;
      transition: transform 0.2s;
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });

  iconCache.set(key, icon);
  return icon;
}

/**
 * Get a worship sub-category icon based on religion tag.
 */
export function getWorshipIcon(tags) {
  const religion = (tags?.religion || '').toLowerCase();
  if (religion === 'hindu') return createLayerIcon('🛕', '#e17055');
  if (religion === 'christian') return createLayerIcon('⛪', '#0984e3');
  if (religion === 'muslim') return createLayerIcon('🕌', '#00b894');
  return createLayerIcon('🙏', '#f39c12');
}
