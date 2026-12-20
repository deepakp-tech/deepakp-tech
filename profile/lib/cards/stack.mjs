// Card 3: the tech stack as square tiles, 8 per row, flipping in one by one.
import { card, Delays, esc, fit, standardAnimations, titleBar } from '../svg.mjs';
import { icon } from '../icons.mjs';

const W = 1280;
const T = 12;
const PER_ROW = 8;
const TILE = 136;
const GAP = 14;

/** Build the stack card for one colour mode. */
export async function stackCard({ config }, theme) {
  const delays = new Delays();
  const items = config.stack;
  const rows = Math.ceil(items.length / PER_ROW);
  const left = (W - (PER_ROW * TILE + (PER_ROW - 1) * GAP)) / 2;
  const top = 64;
  const h = top + rows * (TILE + GAP) + 18;
  const step = Math.min(0.09, 2 / Math.max(1, items.length));

  const tiles = items.map((item, i) => {
    const x = left + (i % PER_ROW) * (TILE + GAP);
    const y = top + Math.floor(i / PER_ROW) * (TILE + GAP);
    return (
      `<g class="flip ${delays.cls(i * step)}">` +
      `<rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="8" fill="${theme.levels[0]}" stroke="${theme.border}"/>` +
      `<rect x="${x + 10}" y="${y + 10}" width="8" height="8" rx="2" fill="${theme.levels[3]}"/>` +
      icon(item.icon, x + TILE / 2 - 24, y + 28, 48, theme.text) +
      `<text x="${x + TILE / 2}" y="${y + TILE - 22}" font-size="15" text-anchor="middle" fill="${theme.text}">${esc(fit(item.name, 15, TILE - 14))}</text>` +
      `</g>`
    );
  });

  return card({
    w: W,
    h,
    theme,
    title: `Tech stack: ${items.map((s) => s.name).join(', ')}`,
    body: titleBar(theme, 'ls ~/stack') + tiles.join(''),
    css: standardAnimations({ T, spread: items.length * step }) + delays.css(),
  });
}
