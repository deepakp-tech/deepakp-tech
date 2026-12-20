// Logos from simple-icons, plus simple line icons for logos it doesn't have.
import * as simpleIcons from 'simple-icons';

const BY_SLUG = new Map(
  Object.values(simpleIcons)
    .filter((icon) => icon && typeof icon === 'object' && icon.slug)
    .map((icon) => [icon.slug, icon]),
);

// Line icons on a 24x24 grid, drawn with a stroke.
const LINE_ICONS = {
  database:
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  barchart: '<path d="M3 21h18"/><rect x="5" y="11" width="3" height="7"/><rect x="10.5" y="6" width="3" height="12"/><rect x="16" y="3" width="3" height="15"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M3 14.5h18M9 9v11"/>',
  nodes: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="9" y="15" width="6" height="6" rx="1"/><path d="M6 9v3h12V9M12 12v3"/>',
  pulse: '<path d="M2 12h4l3-7 4 14 3-7h6"/>',
  mail: '<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M3 6l9 7 9-7"/>',
  linkedin: '<rect x="2.5" y="2.5" width="19" height="19" rx="2.5"/><path d="M7.5 10.5v6.5M7.5 7v.5M11.5 17v-6.5M11.5 13.5c0-1.7 1.2-3 2.8-3s2.7 1.1 2.7 3V17"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
};

/**
 * SVG markup for an icon of `size` px whose top-left corner is at (x, y).
 * `name` is a simple-icons slug or "line:<name>". Unknown names fall back to
 * the link line icon.
 */
export function icon(name, x, y, size, color) {
  const scale = size / 24;
  const place = `transform="translate(${x} ${y}) scale(${scale})"`;
  if (!name.startsWith('line:') && BY_SLUG.has(name)) {
    return `<path ${place} fill="${color}" d="${BY_SLUG.get(name).path}"/>`;
  }
  const line = LINE_ICONS[name.replace(/^line:/, '')] ?? LINE_ICONS.link;
  return (
    `<g ${place} fill="none" stroke="${color}" stroke-width="1.8" ` +
    `stroke-linecap="round" stroke-linejoin="round">${line}</g>`
  );
}

/** True when simple-icons has a logo for this slug. */
export function hasLogo(name) {
  return !name.startsWith('line:') && BY_SLUG.has(name);
}
