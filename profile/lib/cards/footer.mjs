// Card 9: "git push origin main", a bar of squares filling up, then
// "Everything up-to-date".
import { card, Delays, r, standardAnimations, textWidth } from '../svg.mjs';

const W = 1280;
const H = 170;
const T = 12;
const BAR = 50;

/** Build the footer card for one colour mode. */
export async function footerCard(ctx, theme) {
  const delays = new Delays();
  const command = 'git push origin main';
  const typed = textWidth(`$ ${command}`, 18);
  const p = (s) => `${r((100 * s) / T)}%`;
  const clear = 2.3;
  const typeCss =
    `@keyframes type{0%{transform:scaleX(0)}${p(0.9)},${p(T - clear)}{transform:scaleX(1)}${p(T - clear + 0.2)},100%{transform:scaleX(0)}}` +
    `.type{transform-box:fill-box;transform-origin:0 50%;animation:type ${T}s steps(${command.length + 2}) infinite backwards}`;

  const step = (W - 80) / BAR;
  const squares = [];
  for (let i = 0; i < BAR; i++) {
    const level = 1 + Math.min(3, Math.floor((i / BAR) * 4));
    squares.push(
      `<rect class="pop ${delays.cls(1 + i * 0.03)}" x="${r(40 + i * step)}" y="78" width="${r(step - 5)}" height="${r(step - 5)}" rx="3" fill="${theme.levels[level]}"/>`,
    );
  }
  const track = Array.from(
    { length: BAR },
    (_, i) => `<rect x="${r(40 + i * step)}" y="78" width="${r(step - 5)}" height="${r(step - 5)}" rx="3" fill="${theme.levels[0]}"/>`,
  ).join('');

  return card({
    w: W,
    h: H,
    theme,
    title: 'git push origin main: Everything up-to-date',
    body:
      `<defs><clipPath id="ty"><rect class="type" x="40" y="30" width="${r(typed + 4)}" height="28"/></clipPath></defs>` +
      `<text x="40" y="50" font-size="18" fill="${theme.text}" clip-path="url(#ty)"><tspan fill="${theme.levels[3]}">$</tspan> ${command}</text>` +
      track +
      squares.join('') +
      `<text class="rise ${delays.cls(2.6)}" x="40" y="${H - 28}" font-size="18" fill="${theme.muted}">Everything up-to-date</text>`,
    css: standardAnimations({ T, spread: 2.6 }) + typeCss + delays.css(),
  });
}
