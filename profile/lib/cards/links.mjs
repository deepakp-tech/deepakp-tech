// Card 8: one small button per link, with its logo.
import { card, Delays, esc, fit, standardAnimations } from '../svg.mjs';
import { icon } from '../icons.mjs';

const T = 12;
const W = 300;
const H = 84;

/** One link button. */
export async function linkCard(ctx, theme, link) {
  const delays = new Delays();
  const squares = [0, 1, 2, 3]
    .map(
      (i) =>
        `<rect class="pop ${delays.cls(0.4 + i * 0.1)}" x="${W - 76 + i * 13}" y="${H / 2 - 5}" width="10" height="10" rx="2" fill="${theme.levels[1 + i]}"/>`,
    )
    .join('');
  return card({
    w: W,
    h: H,
    theme,
    title: `${link.label}: ${link.url.replace(/^mailto:/, '')}`,
    body:
      `<g class="pop ${delays.cls(0)}">${icon(link.icon, 24, H / 2 - 16, 32, theme.text)}</g>` +
      `<text class="rise ${delays.cls(0.15)}" x="72" y="${H / 2 + 7}" font-size="20" font-weight="700" fill="${theme.text}">${esc(fit(link.label, 20, W - 160))}</text>` +
      squares,
    css: standardAnimations({ T, spread: 0.8 }) + delays.css(),
  });
}
