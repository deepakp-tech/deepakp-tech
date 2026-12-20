// Card 7: a heading card, then one half-width card per project.
import { card, Delays, esc, fit, r, standardAnimations, textWidth, titleBar, wrap } from '../svg.mjs';
import { seeded } from '../data.mjs';

const T = 12;
const PW = 630;
const PH = 220;

/** The small "Projects" heading card. */
export async function projectsHeadingCard({ config }, theme) {
  const delays = new Delays();
  const w = 1280;
  const h = 100;
  const rand = seeded(3);
  const squares = [];
  const startX = 560;
  for (let i = 0; i < 38; i++) {
    const level = 1 + Math.floor(rand() * 4);
    squares.push(
      `<rect class="pop ${delays.cls(i * 0.04)}" x="${startX + i * 18}" y="58" width="14" height="14" rx="2.5" fill="${theme.levels[level]}"/>`,
    );
  }
  const count = `${config.projects.length} featured repositories`;
  return card({
    w,
    h,
    theme,
    title: `Projects: ${count}`,
    body:
      titleBar(theme, 'ls ~/projects') +
      `<text class="rise ${delays.cls(0.1)}" x="28" y="76" font-size="28" font-weight="700" fill="${theme.text}">Projects</text>` +
      `<text class="fade ${delays.cls(0.3)}" x="210" y="74" font-size="15" fill="${theme.muted}">${esc(count)}</text>` +
      squares.join(''),
    css: standardAnimations({ T, spread: 1.5 }) + delays.css(),
  });
}

/** Description, language and tags: config first, then fetched data. */
function projectInfo(project, data) {
  const fetched = data.repos?.[project.repo] ?? {};
  return {
    description: project.description || fetched.description || '',
    language: project.language || fetched.language || '',
    tags: project.tags?.length ? project.tags : fetched.topics ?? [],
  };
}

/** One project card. */
export async function projectCard({ config, data }, theme, project) {
  const delays = new Delays();
  const info = projectInfo(project, data);
  const parts = [];

  // Title with a small square "repo" mark.
  parts.push(
    `<g class="pop ${delays.cls(0)}"><rect x="28" y="26" width="9" height="9" rx="2" fill="${theme.levels[4]}"/>` +
      `<rect x="39" y="26" width="9" height="9" rx="2" fill="${theme.levels[3]}"/>` +
      `<rect x="28" y="37" width="9" height="9" rx="2" fill="${theme.levels[2]}"/>` +
      `<rect x="39" y="37" width="9" height="9" rx="2" fill="${theme.levels[1]}"/></g>`,
    `<text class="rise ${delays.cls(0.15)}" x="62" y="44" font-size="19" font-weight="700" fill="${theme.text}">${esc(fit(project.title, 19, PW - 90))}</text>`,
    `<text class="fade ${delays.cls(0.3)}" x="28" y="70" font-size="12" fill="${theme.muted}">${esc(fit(`${config.username}/${project.repo}`, 12, PW - 56))}</text>`,
  );

  // Description, up to three lines.
  const lines = wrap(info.description, Math.floor((PW - 56) / (15 * 0.6)));
  lines.slice(0, 3).forEach((line, i) => {
    const text = i === 2 && lines.length > 3 ? fit(`${line} …`, 15, PW - 56) : line;
    parts.push(
      `<text class="fade ${delays.cls(0.45 + i * 0.12)}" x="28" y="${104 + i * 22}" font-size="15" fill="${theme.text}">${esc(text)}</text>`,
    );
  });

  // Language and tags along the bottom.
  const by = PH - 26;
  let x = 28;
  if (info.language) {
    parts.push(
      `<g class="pop ${delays.cls(0.9)}"><rect x="${x}" y="${by - 11}" width="12" height="12" rx="2.5" fill="${theme.levels[3]}"/>` +
        `<text x="${x + 20}" y="${by}" font-size="13" fill="${theme.muted}">${esc(info.language)}</text></g>`,
    );
    x += 20 + textWidth(info.language, 13) + 24;
  }
  info.tags.forEach((tag, i) => {
    const tw = textWidth(tag, 12) + 16;
    if (x + tw > PW - 24) return;
    parts.push(
      `<g class="pop ${delays.cls(1.05 + i * 0.12)}"><rect x="${r(x)}" y="${by - 16}" width="${r(tw)}" height="22" rx="3" fill="${theme.levels[0]}" stroke="${theme.border}"/>` +
        `<text x="${r(x + 8)}" y="${by - 1}" font-size="12" fill="${theme.text}">${esc(tag)}</text></g>`,
    );
    x += tw + 8;
  });

  return card({
    w: PW,
    h: PH,
    theme,
    title: `${project.title}: ${info.description}`,
    body: parts.join(''),
    css: standardAnimations({ T, spread: 1.6 }) + delays.css(),
  });
}
