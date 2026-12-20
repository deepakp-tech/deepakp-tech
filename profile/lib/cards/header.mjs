// Card 1: pixel portrait on one side, name in a 5x7 pixel font on the other.
// The portrait goes on the side that makes the face look towards the text
// (config photo.side), so the viewer's eye follows the gaze to the name.
import { card, Delays, esc, r, standardAnimations } from '../svg.mjs';
import { pixelText, pixelWidth, splitName } from '../pixelfont.mjs';
import { seeded } from '../data.mjs';

const W = 1280;
const H = 420;
const T = 13;

/** Mix two hex colours; t = 0 gives a, t = 1 gives b. */
function mix(a, b, t) {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** `n` shades spread evenly along the non-empty levels (weakest to strongest). */
export function shades(levels, n = 7) {
  const stops = levels.slice(1);
  return Array.from({ length: n }, (_, i) => {
    const pos = (i / (n - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(pos));
    return mix(stops[k], stops[k + 1], pos - k);
  });
}

/**
 * The portrait. In light mode dark parts of the photo get the strongest
 * shades; in dark mode bright parts do. That flip keeps it reading as a face
 * on both backgrounds. With halftone on, stronger cells also get bigger
 * squares, which carries much more detail than colour alone.
 */
function portrait(grid, theme, mode, delays, halftone, left) {
  const ramp = shades(theme.levels);
  const size = grid.length;
  const cell = 340 / size;
  const out = [];
  grid.forEach((row, y) =>
    row.forEach((b, x) => {
      if (b === null) {
        const sq = r(cell * 0.82);
        const o = (cell - cell * 0.82) / 2;
        out.push(`<rect x="${r(left + x * cell + o)}" y="${r(40 + y * cell + o)}" width="${sq}" height="${sq}" rx="1.4" fill="${theme.levels[0]}"/>`);
        return;
      }
      const strength = mode === 'dark' ? b : 1 - b;
      const idx = Math.round(strength * (ramp.length - 1));
      const side = cell * (halftone ? 0.35 + 0.6 * strength : 0.82);
      const o = (cell - side) / 2;
      const delay = ((x + y) / (2 * size - 2)) * 1.6;
      out.push(
        `<rect class="pop ${delays.cls(delay)}" x="${r(left + x * cell + o)}" y="${r(40 + y * cell + o)}" ` +
          `width="${r(side)}" height="${r(side)}" rx="${r(side * 0.2)}" fill="${ramp[idx]}"/>`,
      );
    }),
  );
  return out.join('');
}

/** A random contribution-graph level: mostly empty, a few strong. */
function randomLevel(rand) {
  const v = rand();
  return v < 0.45 ? 0 : v < 0.68 ? 1 : v < 0.85 ? 2 : v < 0.95 ? 3 : 4;
}

/** Keyframes for the name grid: background cells dim, name cells light up. */
function nameKeyframes(levels) {
  const p = (s) => `${r((100 * s) / T)}%`;
  const rules = [];
  for (let from = 0; from < 5; from++) {
    rules.push(
      `@keyframes n${from}{0%{fill:${levels[from]}}${p(0.4)},${p(T - 1.6)}{fill:${levels[4]}}${p(T - 1.2)},100%{fill:${levels[from]}}}`,
    );
    for (const to of [0, 1]) {
      rules.push(
        `@keyframes g${from}${to}{0%,${p(0.5)}{fill:${levels[from]}}${p(1.3)},${p(T - 1.4)}{fill:${levels[to]}}${p(T - 0.9)},100%{fill:${levels[from]}}}`,
      );
    }
  }
  const run = `${T}s ease-in-out infinite backwards`;
  for (let from = 0; from < 5; from++) {
    rules.push(`.n${from}{animation:n${from} ${run}}`);
    for (const to of [0, 1]) rules.push(`.g${from}${to}{animation:g${from}${to} ${run}}`);
  }
  return rules.join('');
}

/** The name grid with its light sweep, and the role and location below it. */
function nameBlock(config, theme, delays, x0) {
  const lines = splitName(config.name);
  const maxCols = Math.max(...lines.map(pixelWidth));
  const cols = maxCols + 4;
  const rows = lines.length * 7 + (lines.length - 1) * 2 + 2;
  const cell = Math.min(14, Math.floor(810 / cols));
  const y0 = 40;
  const lit = new Set();
  lines.forEach((line, i) => {
    for (const { col, row } of pixelText(line)) lit.add(`${col + 2},${row + 1 + i * 9}`);
  });

  const rand = seeded(42);
  const cells = [];
  const clip = [];
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      const x = x0 + col * cell;
      const y = y0 + row * cell;
      const geom = `x="${x}" y="${y}" width="${cell - 3}" height="${cell - 3}" rx="2"`;
      const start = randomLevel(rand);
      if (lit.has(`${col},${row}`)) {
        const delay = 0.6 + (col / cols) * 1.6;
        cells.push(`<rect class="n${start} ${delays.cls(delay)}" ${geom} fill="${theme.levels[4]}"/>`);
        clip.push(`<rect ${geom}/>`);
      } else {
        const end = 0;
        cells.push(`<rect class="g${start}${end} ${delays.cls(rand() * 0.5)}" ${geom} fill="${theme.levels[end]}"/>`);
      }
    }
  }

  const gw = cols * cell;
  const gh = rows * cell;
  const p = (s) => `${r((100 * s) / T)}%`;
  const off = `translateX(${x0 - 220}px)`;
  const on = `translateX(${x0 + gw + 20}px)`;
  const css =
    nameKeyframes(theme.levels) +
    `@keyframes sweep{0%,${p(3.4)}{transform:${off}}${p(5)}{transform:${on}}${p(5.01)},${p(8.2)}{transform:${off}}${p(9.8)},100%{transform:${on}}}` +
    `.sweep{transform:${on};animation:sweep ${T}s ease-in-out infinite}`;

  const ty = y0 + gh + 44;
  const body =
    `<defs><clipPath id="nm">${clip.join('')}</clipPath>` +
    `<linearGradient id="sw" x1="0" x2="1" y1="0" y2="0">` +
    `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/>` +
    `<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>` +
    cells.join('') +
    `<g clip-path="url(#nm)"><rect class="sweep" x="0" y="${y0}" width="200" height="${gh}" fill="url(#sw)"/></g>` +
    `<text class="rise ${delays.cls(2.3)}" x="${x0}" y="${ty}" font-size="26" font-weight="700" fill="${theme.text}">${esc(config.role)}</text>` +
    `<g class="rise ${delays.cls(2.5)}"><rect x="${x0}" y="${ty + 22}" width="11" height="11" rx="2" fill="${theme.levels[3]}"/>` +
    `<text x="${x0 + 22}" y="${ty + 33}" font-size="18" fill="${theme.muted}">${esc(config.location)}</text></g>`;
  return { body, css };
}

/** Build the header card for one colour mode. */
export async function headerCard({ config, photo }, theme, mode) {
  const delays = new Delays();
  const photoRight = (config.photo.side ?? 'right') === 'right';
  const photoX = photoRight ? W - 40 - 340 : 40;
  const textX = photoRight ? 40 : 430;
  const face = portrait(photo, theme, mode, delays, config.photo.halftone !== false, photoX);
  const name = nameBlock(config, theme, delays, textX);
  return card({
    w: W,
    h: H,
    theme,
    title: `${config.name}, ${config.role}, ${config.location}`,
    body: face + name.body,
    css: standardAnimations({ T, spread: 2.6 }) + name.css + delays.css(),
  });
}
