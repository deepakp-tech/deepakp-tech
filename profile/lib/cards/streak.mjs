// Card 6: the year contribution graph, with the longest streak lighting up
// day by day, and total / current / longest streak beside it.
import { card, Delays, esc, r, standardAnimations, titleBar } from '../svg.mjs';
import { niceDate, streaks, yearWeeks } from '../data.mjs';

const W = 1280;
const H = 290;
const T = 14;
const STEP = 16;
const SQ = 13;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Mar 4, 2025 – Apr 2, 2025", or a dash when there is no streak. */
function range(span) {
  if (!span.start) return '–';
  return span.start === span.end ? niceDate(span.start) : `${niceDate(span.start)} – ${niceDate(span.end)}`;
}

/** One stat in the right-hand panel. */
function stat(theme, x, y, value, label, dates, cls) {
  return (
    `<g class="rise ${cls}">` +
    `<rect x="${x}" y="${y - 20}" width="6" height="56" rx="2" fill="${theme.levels[3]}"/>` +
    `<text x="${x + 20}" y="${y}" font-size="24" font-weight="700" fill="${theme.text}">${esc(value)}</text>` +
    `<text x="${x + 20}" y="${y + 19}" font-size="14" fill="${theme.text}">${esc(label)}</text>` +
    `<text x="${x + 20}" y="${y + 36}" font-size="12" fill="${theme.muted}">${esc(dates)}</text></g>`
  );
}

/** Build the streak card for one colour mode. */
export async function streakCard({ data }, theme) {
  const delays = new Delays();
  const weeks = yearWeeks(data.days);
  const s = streaks(data.days);
  const gx = 40;
  const gy = 90;
  const parts = [titleBar(theme, 'git log --since="1 year ago" --stat')];

  // Month labels above the first week that contains the 1st of a month.
  weeks.forEach((week, col) => {
    const first = week.find((d) => d && d.date.endsWith('-01'));
    if (first && col < weeks.length - 1) {
      const month = MONTHS[Number(first.date.slice(5, 7)) - 1];
      parts.push(`<text x="${gx + col * STEP}" y="${gy - 10}" font-size="12" fill="${theme.muted}">${month}</text>`);
    }
  });

  // The graph itself.
  const inLongest = (date) => s.longest.start && date >= s.longest.start && date <= s.longest.end;
  const lit = [];
  weeks.forEach((week, col) => {
    week.forEach((day, row) => {
      if (!day) return;
      const x = gx + col * STEP;
      const y = gy + row * STEP;
      parts.push(
        `<rect class="pop ${delays.cls(col * 0.022)}" x="${x}" y="${y}" width="${SQ}" height="${SQ}" rx="2.5" fill="${theme.levels[day.level]}"/>`,
      );
      if (inLongest(day.date)) lit.push({ x, y });
    });
  });

  // Longest streak: outlined one day at a time.
  const step = lit.length ? Math.min(0.12, 1.6 / lit.length) : 0;
  lit.forEach(({ x, y }, k) => {
    parts.push(
      `<rect class="pop ${delays.cls(1.2 + k * step)}" x="${x - 1}" y="${y - 1}" width="${SQ + 2}" height="${SQ + 2}" rx="3" fill="none" stroke="${theme.text}" stroke-width="2"/>`,
    );
  });

  // Legend under the graph.
  const ly = gy + 7 * STEP + 22;
  parts.push(`<text x="${gx}" y="${ly + 10}" font-size="12" fill="${theme.muted}">Less</text>`);
  theme.levels.forEach((c, i) => {
    parts.push(`<rect x="${gx + 40 + i * STEP}" y="${ly}" width="${SQ}" height="${SQ}" rx="2.5" fill="${c}"/>`);
  });
  parts.push(
    `<text x="${gx + 48 + 5 * STEP}" y="${ly + 10}" font-size="12" fill="${theme.muted}">More</text>`,
    `<rect x="${gx + 300}" y="${ly - 1}" width="${SQ + 2}" height="${SQ + 2}" rx="3" fill="none" stroke="${theme.text}" stroke-width="2"/>`,
    `<text x="${gx + 324}" y="${ly + 10}" font-size="12" fill="${theme.muted}">longest streak</text>`,
  );

  // Right-hand panel.
  const px = gx + 53 * STEP + 44;
  const since = s.first ? `${niceDate(s.first)} – ${niceDate(s.last)}` : '–';
  const days = (n) => `${n} day${n === 1 ? '' : 's'}`;
  parts.push(
    stat(theme, px, 86, s.total.toLocaleString('en-US'), 'Total contributions', since, delays.cls(0.4)),
    stat(theme, px, 158, days(s.current.length), 'Current streak', range(s.current), delays.cls(0.6)),
    stat(theme, px, 230, days(s.longest.length), 'Longest streak', range(s.longest), delays.cls(0.8)),
  );

  return card({
    w: W,
    h: H,
    theme,
    title:
      `Contributions: ${s.total} in total, current streak ${days(s.current.length)}, ` +
      `longest streak ${days(s.longest.length)} (${range(s.longest)})`,
    body: parts.join(''),
    css: standardAnimations({ T, spread: r(1.2 + lit.length * step) }) + delays.css(),
    sample: data.source === 'sample',
  });
}
