// Card 4: commits, PRs, issues, stars and repos as towers of blocks
// (log scale, so small numbers still show).
import { card, Delays, esc, r, standardAnimations, titleBar } from '../svg.mjs';

export const HALF_W = 630;
export const HALF_H = 360;
const T = 12;
const MAX_ROWS = 10;
const BLOCK = 16;
const GAP = 3;

/** Tower height in blocks: log scale relative to the largest value, at least 1 if non-zero. */
export function towerRows(value, max) {
  if (value <= 0) return 0;
  const scaled = Math.log10(value + 1) / Math.log10(Math.max(max, 9) + 1);
  return Math.max(1, Math.round(scaled * MAX_ROWS));
}

/** Build the stats card for one colour mode. */
export async function statsCard({ data }, theme) {
  const delays = new Delays();
  const t = data.totals;
  const items = [
    ['Commits', t.commits],
    ['PRs', t.pullRequests],
    ['Issues', t.issues],
    ['Stars', t.stars],
    ['Repos', t.repos],
  ];
  const max = Math.max(...items.map(([, v]) => v));
  const base = 290;
  const spacing = (HALF_W - 56) / items.length;
  const parts = [titleBar(theme, 'git stats --all-time')];

  items.forEach(([label, value], i) => {
    const cx = 28 + spacing * (i + 0.5);
    const rows = towerRows(value, max);
    const left = cx - (3 * BLOCK + 2 * GAP) / 2;
    for (let row = 0; row < rows; row++) {
      const shade = theme.levels[Math.min(4, 1 + Math.floor((row / MAX_ROWS) * 4))];
      const y = base - (row + 1) * (BLOCK + GAP);
      const delay = i * 0.3 + row * 0.07;
      const blocks = [0, 1, 2]
        .map((k) => `<rect x="${r(left + k * (BLOCK + GAP))}" y="${y}" width="${BLOCK}" height="${BLOCK}" rx="2" fill="${shade}"/>`)
        .join('');
      parts.push(`<g class="drop ${delays.cls(delay)}">${blocks}</g>`);
    }
    const topY = base - rows * (BLOCK + GAP) - 12;
    parts.push(
      `<text class="rise ${delays.cls(i * 0.3 + rows * 0.07 + 0.1)}" x="${r(cx)}" y="${topY}" font-size="20" font-weight="700" text-anchor="middle" fill="${theme.text}">${value.toLocaleString('en-US')}</text>`,
      `<text x="${r(cx)}" y="${base + 24}" font-size="14" text-anchor="middle" fill="${theme.muted}">${esc(label)}</text>`,
    );
  });

  parts.push(
    `<rect x="28" y="${base + 2}" width="${HALF_W - 56}" height="2" fill="${theme.border}"/>`,
    `<text x="28" y="${HALF_H - 18}" font-size="12" fill="${theme.muted}">block height: log scale · ${t.followers.toLocaleString('en-US')} follower${t.followers === 1 ? '' : 's'}</text>`,
  );

  return card({
    w: HALF_W,
    h: HALF_H,
    theme,
    title: `GitHub stats: ${items.map(([l, v]) => `${v} ${l.toLowerCase()}`).join(', ')}, ${t.followers} followers`,
    body: parts.join(''),
    css: standardAnimations({ T, spread: 2.2 }) + delays.css(),
    sample: data.source === 'sample',
  });
}
