// Reads public GitHub data with the GraphQL API and saves it to
// profile/data/github.json. Needs GITHUB_TOKEN; without one it prints a
// message and exits without an error (render.mjs then uses sample data).
// Usage: GITHUB_TOKEN=... node profile/fetch.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROFILE = dirname(fileURLToPath(import.meta.url));
const OUT = join(PROFILE, 'data', 'github.json');
const API = 'https://api.github.com/graphql';
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

/** Run one GraphQL query and return its data, or throw with GitHub's message. */
async function graphql(token, query, variables) {
  const response = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json();
  if (!response.ok || body.errors) {
    throw new Error(`GitHub API: ${JSON.stringify(body.errors ?? body)}`);
  }
  return body.data;
}

const PROFILE_QUERY = `
query($login: String!, $after: String) {
  user(login: $login) {
    login
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection { contributionYears }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, after: $after) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        name
        description
        url
        stargazerCount
        primaryLanguage { name }
        repositoryTopics(first: 10) { nodes { topic { name } } }
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
      }
    }
  }
}`;

/** The user, with every public, non-fork repository they own. */
async function fetchProfile(token, login) {
  let after = null;
  let user = null;
  const repos = [];
  do {
    const data = await graphql(token, PROFILE_QUERY, { login, after });
    if (!data.user) throw new Error(`GitHub user "${login}" not found`);
    user ??= data.user;
    repos.push(...data.user.repositories.nodes);
    const page = data.user.repositories.pageInfo;
    after = page.hasNextPage ? page.endCursor : null;
  } while (after);
  return { user, repos };
}

/** Commit totals and every calendar day, one aliased query per year. */
async function fetchYears(token, login, years) {
  const now = new Date();
  const fields = years.map((year) => {
    const from = `${year}-01-01T00:00:00Z`;
    const to = year === now.getUTCFullYear() ? now.toISOString() : `${year}-12-31T23:59:59Z`;
    return `y${year}: contributionsCollection(from: "${from}", to: "${to}") {
      totalCommitContributions
      contributionCalendar { weeks { contributionDays { date contributionCount contributionLevel } } }
    }`;
  });
  const data = await graphql(token, `query($login: String!) { user(login: $login) { ${fields.join('\n')} } }`, { login });
  let commits = 0;
  const days = new Map();
  for (const year of years) {
    const c = data.user[`y${year}`];
    commits += c.totalCommitContributions;
    for (const week of c.contributionCalendar.weeks) {
      for (const d of week.contributionDays) {
        days.set(d.date, { date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 });
      }
    }
  }
  const today = now.toISOString().slice(0, 10);
  const sorted = [...days.values()].filter((d) => d.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  return { commits, days: sorted };
}

/** Bytes of code per language, added up over all repositories. */
function languageSizes(repos) {
  const sizes = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages.edges) {
      sizes.set(edge.node.name, (sizes.get(edge.node.name) ?? 0) + edge.size);
    }
  }
  return [...sizes].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size);
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('GITHUB_TOKEN is not set: skipping the fetch. render.mjs will use sample data.');
    return;
  }
  const config = JSON.parse(await readFile(join(PROFILE, 'config.json'), 'utf8'));
  const login = config.username;

  const { user, repos } = await fetchProfile(token, login);
  const years = user.contributionsCollection.contributionYears.slice().sort();
  const { commits, days } = await fetchYears(token, login, years);

  const data = {
    fetchedAt: new Date().toISOString(),
    login: user.login,
    totals: {
      commits,
      pullRequests: user.pullRequests.totalCount,
      issues: user.issues.totalCount,
      stars: repos.reduce((sum, r) => sum + r.stargazerCount, 0),
      repos: user.repositories.totalCount,
      followers: user.followers.totalCount,
    },
    days,
    languages: languageSizes(repos),
    repos: Object.fromEntries(
      repos.map((r) => [
        r.name,
        {
          description: r.description ?? '',
          url: r.url,
          language: r.primaryLanguage?.name ?? '',
          topics: r.repositoryTopics.nodes.map((n) => n.topic.name),
          stars: r.stargazerCount,
        },
      ]),
    ),
  };

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(
    `Saved ${OUT}: ${repos.length} repos, ${days.length} days, ${commits} commits, ` +
      `${data.totals.stars} stars, ${data.totals.followers} followers`,
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
