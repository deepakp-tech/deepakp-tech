// Card 5: languages as a 10x10 grid, one square per percent, with a legend.
import { card, Delays, esc, fit, standardAnimations, titleBar } from '../svg.mjs';
import { languageShares } from '../data.mjs';
import { HALF_H, HALF_W } from './stats.mjs';

const T = 12;
const CELL = 22;
const GAP = 4;

/** Colour for the n-th language: strongest first, "Other" in the muted colour. */
function languageColour(theme, name, i) {
  if (name === 'Other') return theme.muted;
  return [theme.levels[4], theme.levels[3], theme.levels[2], theme.levels[1], theme.text][i] ?? theme.muted;
}

/** Build the languages card for one colour mode. */
export async function languagesCard({ config, data }, theme) {
  const delays = new Delays();
  const shares = languageShares(data.languages, config.languages);
  const colours = [];
  shares.forEach((s, i) => {
    for (let k = 0; k < s.pct; k++) colours.push(languageColour(theme, s.name, i));
  });

  const gx = 28;
  const gy = 62;
  const cells = [];
  for (let i = 0; i < 100; i++) {
    const x = gx + (i % 10) * (CELL + GAP);
    const y = gy + Math.floor(i / 10) * (CELL + GAP);
    const fill = colours[i] ?? theme.levels[0];
    const cls = colours[i] ? ` class="pop ${delays.cls(i * 0.02)}"` : '';
    cells.push(`<rect${cls} x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="3" fill="${fill}"/>`);
  }

  const lx = gx + 10 * (CELL + GAP) + 28;
  const legend = shares.map((s, i) => {
    const y = gy + 14 + i * 36;
    const pct = `${s.pct}%`;
    return (
      `<g class="rise ${delays.cls(0.3 + i * 0.25)}">` +
      `<rect x="${lx}" y="${y - 12}" width="14" height="14" rx="3" fill="${languageColour(theme, s.name, i)}"/>` +
      `<text x="${lx + 26}" y="${y}" font-size="15" fill="${theme.text}">${esc(fit(s.name, 15, HALF_W - lx - 100))}</text>` +
      `<text x="${HALF_W - 28}" y="${y}" font-size="15" font-weight="700" text-anchor="end" fill="${theme.text}">${pct}</text></g>`
    );
  });
  if (!shares.length) {
    legend.push(`<text x="${lx}" y="${gy + 14}" font-size="15" fill="${theme.muted}">No language data</text>`);
  }

  return card({
    w: HALF_W,
    h: HALF_H,
    theme,
    title: `Languages by code size: ${shares.map((s) => `${s.name} ${s.pct}%`).join(', ')}`,
    body:
      titleBar(theme, 'git languages') +
      cells.join('') +
      legend.join('') +
      `<text x="28" y="${HALF_H - 18}" font-size="12" fill="${theme.muted}">1 square = 1% of code in public repos</text>`,
    css: standardAnimations({ T, spread: 2 }) + delays.css(),
    sample: data.source === 'sample',
  });
}
