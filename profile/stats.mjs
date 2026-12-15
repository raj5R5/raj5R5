const dayMs = 86400000;

function languageShares(bytes) {
  const entries = Object.entries(bytes).filter(([, size]) => size > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, size]) => sum + size, 0);
  const visible = entries.filter(([name]) => name !== 'Other').slice(0, 5);
  const other = total - visible.reduce((sum, [, size]) => sum + size, 0);
  if (other) visible.push(['Other', other]);

  // Largest remainders keep the legend and all 100 squares in agreement.
  const shares = visible.map(([name, size]) => {
    const exact = size * 100 / total;
    return { name, percent: Math.floor(exact), remainder: exact % 1 };
  });
  const left = 100 - shares.reduce((sum, item) => sum + item.percent, 0);
  const ranked = [...shares].sort((a, b) => b.remainder - a.remainder);
  for (const item of ranked.slice(0, left)) item.percent++;
  return shares.filter(item => item.percent > 0);
}

export function summarize(snapshot) {
  const { from, through, contributions, stats, languageBytes } = snapshot;
  const first = Date.parse(from);
  const last = Date.parse(through);
  const days = [];
  let total = 0;
  let active = 0;
  let run = 0;
  let current = 0;
  let longest = 0;
  let bestEnd = -1;
  for (let time = first; time <= last; time += dayMs) {
    const date = new Date(time).toISOString().slice(0, 10);
    const count = contributions[date] ?? 0;
    total += count;
    if (count) active++;
    run = count ? run + 1 : 0;
    // An unfinished day can still extend yesterday's streak.
    if (time < last || count) current = run;
    if (run > longest) {
      longest = run;
      bestEnd = days.length;
    }
    days.push({ date, count });
  }
  const bestStart = bestEnd - longest + 1;
  const currentEnd = days.length - (days.at(-1).count ? 1 : 2);
  const span = (end, length) => {
    if (!length) return 'No active streak';
    const format = index => new Date(days[index].date).toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
    });
    if (length === 1) return format(end);
    const start = end - length + 1;
    const firstDate = format(start);
    const lastDate = format(end);
    if (firstDate.slice(-4) !== lastDate.slice(-4)) return firstDate + ' – ' + lastDate;
    return firstDate.slice(0, -5) + ' – ' + lastDate;
  };
  const languages = languageShares(languageBytes);
  const counts = [
    [stats.commits, 'Commits'], [active, 'Active days'], [stats.repos, 'Repos'],
    [Object.keys(languageBytes).filter(name => name !== 'Other').length, 'Languages']
  ];
  const details = `${stats.pullRequests} PRs  ·  ${stats.issues} issues  ·  ${stats.stars} stars`;
  const languageAlt = languages.map(item => `${item.name} ${item.percent}%`).join(', ');
  const duration = n => `${n} ${n === 1 ? 'day' : 'days'}`;
  const metrics = [
    [total, 'Contributions', 'Past year'],
    [duration(current), 'Current streak', span(currentEnd, current)],
    [duration(longest), 'Longest streak', span(bestEnd, longest)]
  ];
  return {
    counts, details, languages, metrics, days, bestStart, bestEnd,
    summaryAlt: counts.map(([count, label]) => `${count} ${label}`).join(', ') +
      `. ${details}. Public project code by size: ${languageAlt || 'No language data'}.`,
    streakAlt: metrics.map(([value, label, period]) => `${label}: ${value} (${period})`).join('. ')
  };
}
