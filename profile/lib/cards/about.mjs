// Card 2: the "about" lines drawn as a `git log --graph` panel.
import { createHash } from 'node:crypto';
import { card, Delays, esc, fit, standardAnimations, textWidth, titleBar } from '../svg.mjs';
import { niceDate } from '../data.mjs';

const W = 1280;
const T = 12;
const ROW = 52;

/** Short commit-style hash made from the message text. */
export function shortHash(text) {
  return createHash('sha1').update(text).digest('hex').slice(0, 7);
}

/** Build the about card for one colour mode. */
export async function aboutCard({ config }, theme) {
  const delays = new Delays();
  const entries = config.about;
  const top = 74;
  const h = top + entries.length * ROW + 24;
  const gx = 44;
  const parts = [titleBar(theme, 'git log --graph --oneline')];

  // The branch line, drawn downwards as the commits appear.
  const lineTop = top + 8;
  const lineBottom = top + (entries.length - 1) * ROW + 30;
  parts.push(
    `<rect class="draw ${delays.cls(0)}" x="${gx + 5}" y="${lineTop}" width="4" height="${lineBottom - lineTop}" rx="1" fill="${theme.levels[2]}"/>`,
  );

  entries.forEach((entry, i) => {
    const y = top + i * ROW + 22;
    const delay = 0.25 + i * 0.5;
    const hash = shortHash(entry.message);
    let x = gx + 34;
    const pieces = [`<tspan fill="${theme.levels[3]}">${hash}</tspan>`];
    x += textWidth(hash + ' ', 17);
    if (i === 0) {
      const head = '(HEAD -> main)';
      pieces.push(` <tspan font-weight="700" fill="${theme.levels[4]}">${esc(head)}</tspan>`);
      x += textWidth(head + ' ', 17);
    }
    const date = entry.date ? niceDate(entry.date) : '';
    const room = W - x - 48 - (date ? textWidth(date, 15) + 24 : 0);
    pieces.push(` <tspan fill="${theme.text}">${esc(fit(entry.message, 17, room))}</tspan>`);

    parts.push(
      `<rect class="pop ${delays.cls(delay)}" x="${gx}" y="${y - 13}" width="14" height="14" rx="3" fill="${theme.levels[i === 0 ? 4 : 3]}"/>`,
      `<text class="rise ${delays.cls(delay + 0.15)}" x="${gx + 34}" y="${y}" font-size="17">${pieces.join('')}</text>`,
    );
    if (date) {
      parts.push(
        `<text class="fade ${delays.cls(delay + 0.3)}" x="${W - 40}" y="${y}" font-size="15" text-anchor="end" fill="${theme.muted}">${esc(date)}</text>`,
      );
    }
  });

  return card({
    w: W,
    h,
    theme,
    title: `About: ${entries.map((e) => e.message).join('; ')}`,
    body: parts.join(''),
    css: standardAnimations({ T, spread: 0.6 + entries.length * 0.5 }) + delays.css(),
  });
}
