// Local preview: serves the repo and a page showing README.md in light and
// dark side by side, at the width GitHub gives a profile README.
// Usage: node profile/preview.mjs [port]   then open http://localhost:4173/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PORT = Number(process.argv[2] ?? 4173);
const README_WIDTH = 838; // GitHub's README column on a profile page, in px.
const TYPES = { '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8', '.png': 'image/png' };

/** README body for one mode: always use that mode's cards. */
function forMode(readme, mode) {
  return readme
    .replace(/<source[^>]*>/g, '')
    .replace(/-light\.svg/g, `-${mode}.svg`)
    .replace(/<!--[\s\S]*?-->/g, '');
}

/** The preview page. */
async function page() {
  const readme = await readFile(join(ROOT, 'README.md'), 'utf8');
  const pane = (mode, bg, fg) =>
    `<section style="background:${bg};color:${fg}"><h2>${mode}</h2>` +
    `<div class="readme">${forMode(readme, mode)}</div></section>`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Profile cards preview</title>
<style>
body{margin:0;font:14px -apple-system,Segoe UI,sans-serif;display:flex;flex-wrap:wrap;gap:24px;padding:24px;background:#888}
section{padding:24px;border-radius:8px}
h2{margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:.1em;opacity:.6}
.readme{width:${README_WIDTH}px}
.readme p{margin:0 0 16px}
.readme img{max-width:100%;vertical-align:top}
</style></head><body>
${pane('light', '#ffffff', '#1f2328')}
${pane('dark', '#0d1117', '#e6edf3')}
</body></html>`;
}

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') {
      res.writeHead(200, { 'Content-Type': TYPES['.html'] });
      res.end(await page());
      return;
    }
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT + sep)) throw new Error('outside repo');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, '127.0.0.1', () => console.log(`Preview: http://localhost:${PORT}/`));
