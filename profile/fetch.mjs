import { readFile, writeFile, rename } from 'node:fs/promises';

const { username } = JSON.parse(await readFile('profile/config.json', 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No token available. Rendering the saved public contribution calendar.');
  process.exit(0);
}

const query = `query Calendar($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ query, variables: { login: username } }),
  signal: AbortSignal.timeout(30000)
});
if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
const { data, errors } = await response.json();
if (errors?.length || !data?.user) throw new Error(errors?.[0]?.message || 'Account unavailable');
const days = data.user.contributionsCollection.contributionCalendar.weeks
  .flatMap(week => week.contributionDays);
if (days.length < 365 || days.some(day => !Number.isInteger(day.contributionCount))) {
  throw new Error('The GitHub calendar is incomplete');
}
const snapshot = {
  from: days[0].date,
  through: days.at(-1).date,
  contributions: Object.fromEntries(days.filter(day => day.contributionCount > 0)
    .map(day => [day.date, day.contributionCount]))
};
await writeFile('profile/activity.json.tmp', JSON.stringify(snapshot, null, 2) + '\n');
await rename('profile/activity.json.tmp', 'profile/activity.json');
