// Loads fetched GitHub data (or sample data when there is none) and works out
// the numbers the cards draw: streaks, the year graph and language shares.
import { readFile } from 'node:fs/promises';

const DAY = 86400000;

/** ISO date (YYYY-MM-DD) of a Date, in UTC. */
export const isoDate = (d) => d.toISOString().slice(0, 10);

/** Readable date such as "Mar 4, 2026". */
export function niceDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** A small seeded random number generator, so sample data never changes. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sample data with the same shape as fetched data. Every card using it says so. */
function sampleData(today) {
  const rand = seeded(7);
  const days = [];
  for (let i = 370; i >= 0; i--) {
    const date = isoDate(new Date(today.getTime() - i * DAY));
    const busy = rand();
    const count = busy < 0.45 ? 0 : Math.floor(rand() * 9) + 1;
    days.push({ date, count, level: count === 0 ? 0 : Math.min(4, Math.ceil(count / 2)) });
  }
  return {
    source: 'sample',
    totals: { commits: 640, pullRequests: 38, issues: 12, stars: 21, repos: 30, followers: 25 },
    days,
    languages: [
      { name: 'Python', size: 520000 },
      { name: 'Jupyter Notebook', size: 260000 },
      { name: 'HTML', size: 90000 },
      { name: 'TSQL', size: 60000 },
      { name: 'JavaScript', size: 40000 },
      { name: 'Shell', size: 30000 },
    ],
    repos: {},
  };
}

/** Fetched data from profile/data/github.json, or sample data if it is missing. */
export async function loadData(file, today = new Date()) {
  try {
    const data = JSON.parse(await readFile(file, 'utf8'));
    return { ...data, source: 'github' };
  } catch {
    return sampleData(today);
  }
}

/**
 * Total, current and longest streak from a list of days sorted by date.
 * Today does not break the current streak if nothing is in yet.
 */
export function streaks(days) {
  const total = days.reduce((sum, d) => sum + d.count, 0);
  let longest = { length: 0, start: null, end: null };
  let run = { length: 0, start: null, end: null };
  for (const day of days) {
    if (day.count > 0) {
      run = { length: run.length + 1, start: run.start ?? day.date, end: day.date };
      if (run.length > longest.length) longest = { ...run };
    } else {
      run = { length: 0, start: null, end: null };
    }
  }
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  const current = { length: 0, start: null, end: null };
  for (; i >= 0 && days[i].count > 0; i--) {
    current.length++;
    current.start = days[i].date;
    current.end ??= days[i].date;
  }
  return { total, first: days[0]?.date ?? null, last: days.at(-1)?.date ?? null, current, longest };
}

/**
 * The last 53 weeks as columns of 7 days (Sunday first), like GitHub's graph.
 * Days before the window or missing from the data are null.
 */
export function yearWeeks(days) {
  if (!days.length) return [];
  const byDate = new Map(days.map((d) => [d.date, d]));
  const end = new Date(`${days.at(-1).date}T00:00:00Z`);
  const start = new Date(end.getTime() - (52 * 7 + end.getUTCDay()) * DAY);
  const weeks = [];
  for (let t = start.getTime(); t <= end.getTime(); t += DAY) {
    const date = new Date(t);
    if (date.getUTCDay() === 0) weeks.push(new Array(7).fill(null));
    weeks.at(-1)[date.getUTCDay()] = byDate.get(isoDate(date)) ?? { date: isoDate(date), count: 0, level: 0 };
  }
  return weeks;
}

/**
 * Language shares as whole percentages that add up to exactly 100
 * (largest remainder method). Languages beyond `top` are grouped as "Other".
 */
export function languageShares(languages, { exclude = [], top = 5 } = {}) {
  const kept = languages.filter((l) => !exclude.includes(l.name)).sort((a, b) => b.size - a.size);
  const total = kept.reduce((sum, l) => sum + l.size, 0);
  if (!total) return [];
  const groups = kept.slice(0, top).map((l) => ({ name: l.name, size: l.size }));
  const rest = kept.slice(top).reduce((sum, l) => sum + l.size, 0);
  if (rest) groups.push({ name: 'Other', size: rest });
  const exact = groups.map((g) => (g.size / total) * 100);
  const pct = exact.map(Math.floor);
  let left = 100 - pct.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left-- <= 0) break;
    pct[i]++;
  }
  return groups.map((g, i) => ({ name: g.name, pct: pct[i] })).filter((g) => g.pct > 0);
}
