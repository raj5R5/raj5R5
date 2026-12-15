import { readFile, writeFile, rename } from 'node:fs/promises';

const { username } = JSON.parse(await readFile('profile/config.json', 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('Rendering the saved public GitHub statistics.');
  process.exit(0);
}

const query = `query Profile($login: String!, $after: String) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
    repositories(first: 50, after: $after, ownerAffiliations: [OWNER],
                 privacy: PUBLIC, isFork: false, orderBy: {field: NAME, direction: ASC}) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name stargazerCount
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          totalSize
          edges { size node { name } }
        }
      }
    }
  }
}`;

const languages = new Map();
let after = null;
let activity;
let repos = 0;
let stars = 0;
do {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: username, after } }),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
  const { data, errors } = await response.json();
  if (errors?.length || !data?.user) throw new Error(errors?.[0]?.message || 'Account unavailable');
  activity ??= data.user.contributionsCollection;
  const { nodes, pageInfo } = data.user.repositories;
  for (const repo of nodes) {
    // Generated profile SVGs would otherwise count towards the web languages.
    if (repo.name.toLowerCase() === username.toLowerCase()) continue;
    repos++;
    stars += repo.stargazerCount;
    let remaining = repo.languages.totalSize;
    for (const { node, size } of repo.languages.edges) {
      languages.set(node.name, (languages.get(node.name) ?? 0) + size);
      remaining -= size;
    }
    if (remaining > 0) languages.set('Other', (languages.get('Other') ?? 0) + remaining);
  }
  after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
} while (after);

const days = activity.contributionCalendar.weeks.flatMap(week => week.contributionDays);
if (days.length < 365 || days.some(day => !Number.isInteger(day.contributionCount))) {
  throw new Error('The GitHub calendar is incomplete');
}
const snapshot = {
  from: days[0].date,
  through: days.at(-1).date,
  stats: {
    commits: activity.totalCommitContributions,
    pullRequests: activity.totalPullRequestContributions,
    issues: activity.totalIssueContributions,
    stars, repos
  },
  languageBytes: Object.fromEntries([...languages].sort((a, b) => b[1] - a[1])),
  contributions: Object.fromEntries(days.filter(day => day.contributionCount > 0)
    .map(day => [day.date, day.contributionCount]))
};
await writeFile('profile/activity.json.tmp', JSON.stringify(snapshot, null, 2) + '\n');
await rename('profile/activity.json.tmp', 'profile/activity.json');
