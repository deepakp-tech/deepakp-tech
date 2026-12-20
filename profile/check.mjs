// Checks every card in profile/cards/: valid SVG that renders, and follows
// GitHub's rules for images (no scripts, no outside files, no event handlers).
// Writes a PNG of each card's resting state to profile/data/previews/.
// Usage: node profile/check.mjs
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const PROFILE = dirname(fileURLToPath(import.meta.url));
const CARDS = join(PROFILE, 'cards');
const PREVIEWS = join(PROFILE, 'data', 'previews');

const RULES = [
  [/<script\b/i, 'contains <script>'],
  [/\son[a-z]+\s*=/i, 'contains an event handler attribute'],
  [/(?:href|src)\s*=\s*"(?!#|data:)/i, 'links to an outside file'],
  [/url\((?!#|data:)/i, 'CSS url() points outside the file'],
  [/@import/i, 'CSS @import'],
  [/<foreignObject\b/i, 'contains <foreignObject>'],
];

/** Problems found in one SVG; empty when it passes. */
async function checkFile(file) {
  const svg = await readFile(join(CARDS, file), 'utf8');
  const problems = RULES.filter(([re]) => re.test(svg)).map(([, msg]) => msg);
  if (!svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')) problems.push('missing SVG namespace');
  if (!/<title\b/.test(svg)) problems.push('missing <title>');
  if (!/prefers-reduced-motion/.test(svg)) problems.push('no prefers-reduced-motion rule');
  if (!/@font-face/.test(svg)) problems.push('font not embedded');
  try {
    await sharp(Buffer.from(svg)).png().toFile(join(PREVIEWS, file.replace(/\.svg$/, '.png')));
  } catch (error) {
    problems.push(`does not render: ${error.message}`);
  }
  return { problems, size: Buffer.byteLength(svg) };
}

async function main() {
  await mkdir(PREVIEWS, { recursive: true });
  const files = (await readdir(CARDS)).filter((f) => f.endsWith('.svg')).sort();
  let failed = 0;
  for (const file of files) {
    const { problems, size } = await checkFile(file);
    const kb = `${(size / 1024).toFixed(1)} KB`.padStart(9);
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${kb}  ${file}${problems.length ? `: ${problems.join('; ')}` : ''}`);
    if (problems.length) failed++;
  }
  console.log(`\n${files.length - failed}/${files.length} cards passed`);
  if (failed || !files.length) process.exit(1);
}

main();
