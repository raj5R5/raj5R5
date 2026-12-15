import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { themes, escape, header, projectArt, projectCard, stack, history, overview, activity, footer } from './cards.mjs';
import { summarize } from './stats.mjs';

const profile = JSON.parse(await readFile('profile/config.json', 'utf8'));
const snapshot = JSON.parse(await readFile('profile/activity.json', 'utf8'));
const data = summarize(snapshot);
const artwork = await Promise.all(profile.projects.map(project => projectArt(project, false)));
const compactArt = await Promise.all(profile.projects.map(project => projectArt(project, true)));
const output = 'profile/cards';
await mkdir(output, { recursive: true });

for (const [mode, theme] of Object.entries(themes)) {
  const cards = {
    header: await header(profile, theme),
    stack: stack(profile, theme),
    'stack-small': stack(profile, theme, true),
    about: history(profile, theme),
    'about-small': history(profile, theme, true),
    overview: overview(data, theme),
    'overview-small': overview(data, theme, true),
    activity: activity(data, theme),
    'activity-small': activity(data, theme, true),
    footer: footer(theme)
  };
  profile.projects.forEach((project, i) => {
    cards[project.id] = projectCard(project, artwork[i], theme);
    cards[project.id + '-small'] = projectCard(project, compactArt[i], theme, true);
  });
  await Promise.all(Object.entries(cards).map(([name, svg]) =>
    writeFile(`${output}/${name}-${mode}.svg`, svg)));
}

const responsive = new Set(['about', 'stack', 'overview', 'activity', ...profile.projects.map(p => p.id)]);
function picture(name, alt, href) {
  const base = `${output}/${name}`;
  const small = responsive.has(name) ? `
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="${base}-small-dark.svg">
  <source media="(max-width: 600px)" srcset="${base}-small-light.svg">` : '';
  const img = `<picture>${small}
  <source media="(prefers-color-scheme: dark)" srcset="${base}-dark.svg">
  <img src="${base}-light.svg" width="100%" alt="${escape(alt)}">
</picture>`;
  // Start a block of raw HTML so GitHub keeps the sources and image inside the link.
  return href ? `<div>\n<a href="${escape(href)}">\n${img}\n</a>\n</div>` : img;
}
function links(entries) {
  return `<p align="center">${Object.entries(entries).map(([title, url]) =>
    `<a href="${escape(url)}">${escape(title)}</a>`).join(' &nbsp; · &nbsp; ')}</p>`;
}

const blocks = [
  picture('header', `${profile.name} · ${profile.role} · @${profile.username}`),
  '<h2>Featured apps</h2>'
];
for (const project of profile.projects) {
  const alt = `${project.alt}. ${project.stack}. ${project.description.join(' ')}`;
  blocks.push(picture(project.id, alt, Object.values(project.links)[0]), links(project.links));
}
blocks.push('<h2>Featured websites</h2>');
for (const site of profile.websites) {
  const source = `https://github.com/${profile.username}/${site.repo}`;
  blocks.push(`<p><strong><a href="${escape(site.demo)}">${escape(site.name)} ↗</a></strong> &nbsp; · &nbsp; <a href="${escape(source)}">Source code</a><br>
${escape(site.description)}</p>`);
}
blocks.push('<h2>About me</h2>', picture('about', profile.about.map(item => item[1]).join(' ')),
  picture('stack', profile.stack.join(', ')), '<h2>GitHub activity</h2>',
  picture('overview', data.summaryAlt),
  picture('activity', data.streakAlt, `https://github.com/${profile.username}?tab=overview`),
  links(profile.links), picture('footer', 'flutter build complete'));
const readme = blocks.join('\n\n') + '\n';
await writeFile('README.md', readme);

const preview = `<!doctype html>
<html lang="en">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(profile.name)} · GitHub profile preview</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0d1117;color:#f0f6fc;font:16px/1.5 -apple-system,BlinkMacSystemFont,Arial,sans-serif;--line:#30363d;--link:#58b8ff}
body.light{background:#fff;color:#1f2328;--line:#d1d9e0;--link:#0969da}
nav,main{width:min(920px,100%);margin:0 auto;padding:22px}
nav{display:flex;align-items:center;justify-content:space-between;padding-block:14px;font-size:14px}
button{border:1px solid var(--line);border-radius:8px;color:inherit;background:transparent;padding:8px 12px;font:inherit;cursor:pointer}
main{border:1px solid var(--line);border-radius:8px;margin-bottom:48px}
h2{font-size:24px;line-height:1.25;margin:24px 0 16px;padding-bottom:8px;border-bottom:1px solid var(--line)}
picture,img{display:block;width:100%} picture+picture,picture+div{margin-top:16px}
p{margin:10px 0 22px}p[align]{line-height:2}a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}
@media(max-width:600px){main,nav{padding:12px}p{font-size:14px}h2{font-size:20px}}
</style>
<nav><strong>${escape(profile.username)} / README.md</strong><button type="button">Light preview</button></nav>
<main>${readme}</main>
<script>
const button = document.querySelector('button');
function setMode(light) {
  document.body.classList.toggle('light', light);
  button.textContent = light ? 'Dark preview' : 'Light preview';
  for (const source of document.querySelectorAll('source')) {
    if (source.srcset.endsWith('-dark.svg')) {
      source.media = light ? 'not all' : (source.srcset.endsWith('-small-dark.svg') ? '(max-width: 600px)' : 'all');
    }
  }
}
setMode(false);
button.onclick = () => setMode(!document.body.classList.contains('light'));
</script>
</html>`;
await writeFile('preview.html', preview);
