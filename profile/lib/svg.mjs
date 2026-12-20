// Shared SVG helpers: escaping, text measuring, the card frame, the embedded
// font and the looping CSS animations every card uses.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const FONT_FILES = {
  400: require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'),
  700: require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'),
};
const fontCache = {};

/** Escape text for use inside XML text and attributes. */
export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Width of a string in JetBrains Mono (every glyph is 0.6 em wide). */
export function textWidth(text, size) {
  return [...String(text)].length * size * 0.6;
}

/** Cut a string to fit a width, adding an ellipsis when it was cut. */
export function fit(text, size, maxWidth) {
  const max = Math.floor(maxWidth / (size * 0.6));
  const chars = [...String(text)];
  return chars.length <= max ? String(text) : chars.slice(0, max - 1).join('') + '…';
}

/** Word-wrap a string into lines of at most `max` characters. */
export function wrap(text, max) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if ([...next].length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Round a number for SVG output. */
export const r = (n) => Math.round(n * 100) / 100;

/**
 * Keeps track of animation delays for one card and gives each delay a short
 * CSS class, so thousands of squares don't each carry an inline style.
 */
export class Delays {
  constructor() {
    this.map = new Map();
  }

  /** Class name for a delay in seconds. */
  cls(seconds) {
    const key = Math.round(seconds * 100) / 100;
    if (!this.map.has(key)) this.map.set(key, `d${this.map.size.toString(36)}`);
    return this.map.get(key);
  }

  /** CSS rules for every delay used. */
  css() {
    return [...this.map].map(([s, c]) => `.${c}{animation-delay:${s}s}`).join('');
  }
}

/**
 * One looping keyframe set. Each element starts hidden, appears within
 * 0.45 s of its own delay, holds, then clears and starts again.
 *   T: period in seconds, spread: the largest delay used in the card.
 * The clear phase is long enough that the whole card goes back to its start
 * before the next build ripples through.
 */
export function loopKeyframes(name, { T, spread }, hidden, shown, overshoot) {
  const clear = Math.min(spread * 0.5 + 1, T * 0.2);
  const p = (s) => `${r((100 * s) / T)}%`;
  const mid = overshoot ? `${p(0.25)}{${overshoot}}` : '';
  return (
    `@keyframes ${name}{0%{${hidden}}${mid}` +
    `${p(0.45)},${p(T - clear)}{${shown}}` +
    `${p(T - clear + 0.35)},100%{${hidden}}}`
  );
}

/** The standard animation classes, all sharing one period. */
export function standardAnimations(timing) {
  const { T } = timing;
  const base = `${T}s cubic-bezier(.2,.7,.3,1) infinite backwards`;
  return [
    loopKeyframes('pop', timing, 'opacity:0;transform:scale(.2)', 'opacity:1;transform:scale(1)', 'opacity:1;transform:scale(1.15)'),
    loopKeyframes('fade', timing, 'opacity:0', 'opacity:1'),
    loopKeyframes('rise', timing, 'opacity:0;transform:translateY(8px)', 'opacity:1;transform:translateY(0)'),
    loopKeyframes('drop', timing, 'opacity:0;transform:translateY(-36px)', 'opacity:1;transform:translateY(0)', 'opacity:1;transform:translateY(2px)'),
    loopKeyframes('flip', timing, 'opacity:0;transform:scaleX(0)', 'opacity:1;transform:scaleX(1)', 'opacity:1;transform:scaleX(1.06)'),
    loopKeyframes('draw', timing, 'transform:scaleY(0)', 'transform:scaleY(1)'),
    loopKeyframes('grow', timing, 'transform:scaleX(0)', 'transform:scaleX(1)'),
    `.pop,.flip{transform-box:fill-box;transform-origin:center}`,
    `.draw{transform-box:fill-box;transform-origin:50% 0}`,
    `.grow{transform-box:fill-box;transform-origin:0 50%}`,
    `.pop{animation:pop ${base}}.fade{animation:fade ${base}}.rise{animation:rise ${base}}`,
    `.drop{animation:drop ${base}}.flip{animation:flip ${base}}.draw{animation:draw ${base}}`,
    `.grow{animation:grow ${base}}`,
  ].join('');
}

/** Collect the characters drawn by <text> elements, for the font subset. */
function usedCharacters(body) {
  const chars = new Set(' ');
  for (const match of body.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)) {
    const plain = match[1]
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&');
    for (const ch of plain) chars.add(ch);
  }
  return [...chars].join('');
}

/** @font-face rules with JetBrains Mono cut down to the given characters. */
async function fontFaces(text, weights) {
  const rules = [];
  for (const weight of weights) {
    fontCache[weight] ??= await readFile(FONT_FILES[weight]);
    const subset = await subsetFont(fontCache[weight], text, { targetFormat: 'woff2' });
    rules.push(
      `@font-face{font-family:'JBM';font-weight:${weight};` +
        `src:url(data:font/woff2;base64,${subset.toString('base64')}) format('woff2')}`,
    );
  }
  return rules.join('');
}

/** Small "Sample data" label for cards drawn without fetched data. */
export function sampleLabel(w, theme) {
  const text = 'Sample data';
  const tw = textWidth(text, 12) + 16;
  const x = w - tw - 16;
  return (
    `<g><rect x="${r(x)}" y="14" width="${r(tw)}" height="22" rx="3" fill="${theme.levels[0]}" stroke="${theme.border}"/>` +
    `<text x="${r(x + 8)}" y="29" font-size="12" fill="${theme.muted}">${text}</text></g>`
  );
}

/**
 * Wrap card content in a complete, self-contained SVG document.
 *   body: inner markup, css: card-specific CSS, title: accessible name.
 */
export async function card({ w, h, theme, title, body, css = '', sample = false }) {
  const content = body + (sample ? sampleLabel(w, theme) : '');
  const weights = /font-weight="700"/.test(content) ? [400, 700] : [400];
  const fonts = await fontFaces(usedCharacters(content), weights);
  const style =
    fonts +
    `text{font-family:'JBM',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}` +
    css +
    `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ` +
    `role="img" aria-labelledby="t"><title id="t">${esc(title)}</title>` +
    `<style>${style}</style>` +
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="10" fill="${theme.background}" stroke="${theme.border}"/>` +
    content +
    `</svg>\n`
  );
}

/** A terminal-style title row: three squares and a command. */
export function titleBar(theme, command, x = 28, y = 34) {
  const dots = [theme.levels[3], theme.levels[2], theme.levels[1]]
    .map((c, i) => `<rect x="${x + i * 16}" y="${y - 10}" width="10" height="10" rx="2" fill="${c}"/>`)
    .join('');
  return (
    dots +
    `<text x="${x + 60}" y="${y}" font-size="15" fill="${theme.muted}">` +
    `<tspan fill="${theme.levels[3]}">$</tspan> ${esc(command)}</text>`
  );
}
