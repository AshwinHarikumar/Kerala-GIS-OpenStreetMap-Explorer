import { formatCoords, formatTagValue } from './helpers';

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
  { label: 'Attraction', key: 'tourism' },
  { label: 'Historic', key: 'historic' },
  { label: 'Natural', key: 'natural' },
  { label: 'Description', key: 'description' },
];

export function generatePopupHtml(feature, layerConfig) {
  const { name, lat, lon, tags } = feature;
  const visibleTags = DISPLAY_TAGS.filter(t => tags?.[t.key]);

  let tagsHtml = visibleTags.map(({ label, key }) => {
    let valueHtml = '';
    if (key === 'website') {
      valueHtml = `<a href="${tags[key]}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: none;">Link ↗</a>`;
    } else {
      valueHtml = formatTagValue(key, tags[key]);
    }
    return `
      <div class="popup-row">
        <span class="popup-label">${label}</span>
        <span class="popup-value">${valueHtml}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="popup-content">
      <div class="popup-header">
        <span style="font-size: 24px;">${layerConfig.emoji}</span>
        <div>
          <div style="font-weight: 600; font-size: 15px; line-height: 1.3;">
            ${name}
          </div>
          <span class="popup-category-badge" style="background: ${layerConfig.color}18; color: ${layerConfig.color};">
            ${layerConfig.label}
          </span>
        </div>
      </div>

      <div class="popup-row">
        <span class="popup-label">📍 Coords</span>
        <span class="popup-value" style="font-size: 12px; font-family: var(--font-mono);">${formatCoords(lat, lon)}</span>
      </div>

      ${tagsHtml}

      <div class="popup-row" style="margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-color);">
        <span class="popup-label" style="font-size: 11px;">OSM ID</span>
        <span class="popup-value" style="font-size: 11px; font-family: var(--font-mono);">
          <a href="https://www.openstreetmap.org/${feature.type}/${feature.id}" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: none;">
            ${feature.type}/${feature.id}
          </a>
        </span>
      </div>

      <div style="margin-top: 12px;">
        <button
          id="exclude-btn-${feature.id}"
          class="hover-exclude-btn"
          style="
            width: 100%; padding: 6px 10px; border-radius: 8px; border: 1px solid #e74c3c;
            background: transparent; color: #e74c3c; font-size: 11px; font-weight: 600;
            cursor: pointer; display: flex; align-items: center; justify-content: center;
            gap: 4px; font-family: inherit; transition: all 0.2s ease;
          "
        >
          ❌ Deselect / Hide Point
        </button>
      </div>
    </div>
  `;
}
