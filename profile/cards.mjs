import sharp from 'sharp';
import * as icons from 'simple-icons';

export const themes = {
  dark: {
    bg: '#08162b', border: '#1c3854', text: '#f1f8ff', muted: '#abc3dc',
    accent: '#56e7ff', grid: ['#193352', '#1c6298', '#148cdb', '#16c4f2', '#76f6ff'],
    hills: ['#164d81', '#113963', '#0b2342', '#061328']
  },
  light: {
    bg: '#eff8ff', border: '#c5dfef', text: '#061d38', muted: '#3c5b78',
    accent: '#006b9c', grid: ['#d4e8f8', '#95ceee', '#3da3e2', '#0879be', '#03497f'],
    hills: ['#a0e6ff', '#6dc4f5', '#329de2', '#146aaf']
  }
};

export const escape = value => String(value).replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const range = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const rect = (x, y, w, h, fill, radius = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${radius}"/>`;
const label = (x, y, text, size, color, weight = 500, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" ${extra}>${escape(text)}</text>`;
const mono = 'font-family="ui-monospace, Menlo, Consolas, monospace"';
const icon = (symbol, x, y, size, color) =>
  `<path transform="translate(${x} ${y}) scale(${size / 24})" fill="${color}" d="${symbol.path}"/>`;

function card(theme, height, body, width = 1000) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, Helvetica, sans-serif">
<style>
@keyframes appear {
  0%,90%,100% {opacity:0;transform:translateY(8px)}
  5%,85% {opacity:1;transform:translateY(0)}
}
@keyframes pixel {
  0%,90%,100% {opacity:0;transform:scale(.3)}
  3% {opacity:1;transform:scale(1.12)}
  5%,85% {opacity:1;transform:scale(1)}
}
@keyframes flip {
  0%,90%,100% {opacity:0;transform:scaleX(.05)}
  5%,85% {opacity:1;transform:scaleX(1)}
}
@keyframes draw {
  0%,90%,100% {transform:scaleY(0)}
  7%,85% {transform:scaleY(1)}
}
@keyframes lift {
  0%,90%,100% {opacity:0;transform:translateY(56px)}
  7%,85% {opacity:1;transform:translateY(0)}
}
@keyframes scatter {
  0%,92%,100% {opacity:.65}
  5%,85% {opacity:0}
}
@keyframes shine { 0%,80%,100% {opacity:1} 90% {opacity:.35} }
@media (prefers-reduced-motion:no-preference) {
  .in,.pixel,.flip,.branch,.phone {
    animation:appear 12s ease-in-out infinite backwards;
    transform-box:fill-box;
    transform-origin:center;
  }
  .pixel {animation-name:pixel}
  .flip {animation-name:flip}
  .branch {animation-name:draw;transform-origin:top}
  .phone {animation-name:lift}
  .scatter {animation:scatter 12s ease-in-out infinite backwards}
  .star {animation:shine 7s ease-in-out infinite}
}
</style>
<defs><clipPath id="edge"><rect width="${width}" height="${height}" rx="24"/></clipPath></defs>
<g clip-path="url(#edge)">${rect(0, 0, width, height, theme.bg)}${body}</g>
<rect x=".75" y=".75" width="${width - 1.5}" height="${height - 1.5}" rx="24" stroke="${theme.border}" stroke-width="1.5" fill="none"/>
</svg>\n`;
}

function landscape(t) {
  const peaks = [
    [300, 244, 221, 154, 194, 153, 116, 164, 129, 185, 134, 98, 151],
    [319, 294, 250, 228, 190, 222, 172, 212, 188, 166, 209, 157, 127],
    [330, 305, 287, 231, 266, 235, 220, 249, 224, 240, 187, 209, 174],
    [350, 333, 310, 285, 276, 254, 283, 269, 292, 247, 261, 232, 215]
  ];
  return peaks.map((row, layer) => {
    let path = 'M400 330';
    for (let i = 0; i < 120; i++) {
      const k = Math.floor(i / 10);
      const y = row[k] + (row[k+1] - row[k]) * (i % 10) / 10 + 4 * Math.sin(i * 1.2 + layer);
      path += `V${Math.round(y / 5) * 5}h5`;
    }
    return `<path fill="${t.hills[layer]}" d="${path}V330Z"/>`;
  }).join('');
}

const letters = {
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  J: ['11111','00010','00010','00010','00010','10010','01100']
};
function wordmark(name, t) {
  const chars = [...name.toUpperCase()];
  if (chars.length > 5 || chars.some(c => !letters[c])) {
    return label(48, 182, name, Math.min(100, 820 / chars.length), t.text, 800);
  }
  return chars.map((char, index) => letters[char].map((line, y) =>
    [...line].map((bit, x) => {
      const col = index * 6 + x;
      const delay = col * 55 + y * 16;
      if (bit === '0') {
        const shade = (col * 13 + y * 7 + col * y) % 5;
        return `<g class="scatter" opacity="0" style="animation-delay:${delay}ms">${rect(50+col*16, 86+y*16, 14, 14, t.grid[shade], 2)}</g>`;
      }
      return `<g class="pixel" style="animation-delay:${delay}ms">${rect(50+col*16, 86+y*16, 14, 14, 'url(#type)', 2)}</g>`;
    }).join('')
  ).join('')).join('') + `<g class="star">${rect(50+chars.length*96, 182, 48, 14, t.accent, 2)}</g>`;
}

export async function header(profile, t) {
  // Sample the five-by-five identicon, then subdivide it into contribution tiles.
  const pixels = await sharp('profile/images/avatar.png').resize(5, 5, { kernel: 'nearest' })
    .removeAlpha().greyscale().raw().toBuffer();
  const emblem = range(25, i => {
    if (pixels[i] > 210) return '';
    const x = i % 5, y = Math.floor(i / 5);
    return `<g class="pixel" style="animation-delay:${(x + y) * 115}ms">${range(16, j => {
      const px = 726 + x * 32 + (j % 4) * 8, py = 51 + y * 32 + Math.floor(j / 4) * 8;
      return rect(px, py, 7, 7, 'url(#emblem)', 1.4);
    })}</g>`;
  });
  const stars = range(82, i => {
    const x = 385 + (i * 113) % 607, y = 14 + (i * i * 7 + i * 33) % 205;
    if (x > 711 && x < 898 && y > 38) return '';
    const size = i % 9 === 0 ? 5 : 2.5;
    return `<g opacity="${.16 + (i % 5) * .13}"><g class="star" style="animation-delay:-${i % 7}s">${rect(x, y, size, size, t.accent)}</g></g>`;
  });
  return card(t, 310, `
  <defs>
    <linearGradient id="type" gradientUnits="userSpaceOnUse" x1="0" y1="86" x2="0" y2="207"><stop stop-color="${t.text}"/><stop offset="1" stop-color="${t.accent}"/></linearGradient>
    <linearGradient id="emblem" gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="215"><stop stop-color="${t.accent}"/><stop offset="1" stop-color="#368cff"/></linearGradient>
    <radialGradient id="sky"><stop stop-color="#099dfd" stop-opacity=".34"/><stop offset="1" stop-color="#099dfd" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="790" cy="164" rx="410" ry="310" fill="url(#sky)"/>
  ${stars}<g transform="translate(50 0) scale(.95 1)">${landscape(t)}</g>${emblem}
  ${icon(icons.siGithub, 50, 32, 28, t.accent)}
  ${label(91, 54, '@' + profile.username, 22, t.muted, 500, mono)}
  ${wordmark(profile.name, t)}
  ${label(50, 261, profile.role, 34, t.text, 700)}
  `);
}

async function asset(id, kind, width) {
  const image = await sharp(`profile/images/${id}-${kind}.png`).resize({ width })
    .jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  return 'data:image/jpeg;base64,' + image.toString('base64');
}

export async function projectArt(project, compact) {
  const [logo, main, side] = await Promise.all([
    asset(project.id, 'icon', 160), asset(project.id, 'main', 490), asset(project.id, 'side', 380)
  ]);
  function phone(src, x, y, w, tilt, delay) {
    return `<g class="phone" style="animation-delay:${delay}ms">
    <g transform="translate(${x} ${y}) rotate(${tilt} ${w/2} ${w})">
    <rect x="-7" y="-7" width="${w+14}" height="${w*2+14}" fill="#05090f" stroke="#8393a5" stroke-width="2" rx="29"/>
    <clipPath id="phone${w}"><rect width="${w}" height="${2*w}" rx="23"/></clipPath>
    <image width="${w}" height="${w*2}" clip-path="url(#phone${w})" xlink:href="${src}"/></g></g>`;
  }
  const delay = project.id === 'muscledesk' ? 0 : 550;
  return `<clipPath id="logo"><rect x="48" y="46" width="76" height="76" rx="18"/></clipPath>
    <g class="flip" style="animation-delay:${delay}ms">
      <image x="48" y="46" width="76" height="76" clip-path="url(#logo)" xlink:href="${logo}"/>
    </g>
    ${compact ? phone(main, 389, 49, 208, -5, delay+220) :
      phone(side, 758, 91, 192, 8, delay+160) + phone(main, 547, 40, 224, -5, delay+410)}`;
}

export function projectCard(project, art, t, compact) {
  const glow = project.id === 'muscledesk' ? '#187cd8' : '#725bfc';
  const lines = compact ? project.mobileDescription : project.description;
  const bottom = compact ? 368 : 296;
  return card(t, bottom+54, `
    <defs><radialGradient id="halo"><stop stop-color="${glow}" stop-opacity=".56"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${compact ? 520 : 788}" cy="228" rx="390" ry="370" fill="url(#halo)"/>
    ${art}
    ${label(146, 99, project.name, compact ? 38 : 46, t.text, 700, 'letter-spacing="-1.6"')}
    ${lines.map((line, i) => label(48, 182+i*36, line, 25, t.text)).join('')}
    ${icon(project.id === 'muscledesk' ? icons.siFlutter : icons.siReact, 48, bottom-23, 29, t.accent)}
    ${label(90, bottom, project.stack, 22, t.accent, 600, mono)}
  `, compact ? 640 : 1000);
}

export function stack(profile, t, compact) {
  const brands = {
    'React Native': 'React', JavaScript: 'Javascript', 'Node.js': 'Nodedotjs',
    MongoDB: 'Mongodb', HTML: 'Html5', CSS: 'Css', 'C++': 'Cplusplus', GitHub: 'Github'
  };
  const columns = compact ? 4 : 8;
  const width = compact ? 600 : 960;
  return card(t, 130 * Math.ceil(profile.stack.length / columns) + 16, profile.stack.map((name, i) => {
    const symbol = icons['si' + (brands[name] || name)];
    const x = 20 + width / columns * (i % columns + .5);
    return `<g transform="translate(0 ${Math.floor(i/columns)*130})"><g class="flip" style="animation-delay:${i * 75}ms">
      ${icon(symbol, x-23, 30, 46, t.accent)}
      ${label(x, 112, name, compact ? 21 : 18, t.text, 600, 'text-anchor="middle"')}</g></g>`;
  }).join(''), width+40);
}

export function history(profile, t, compact) {
  const spacing = compact ? 84 : 46;
  const rows = profile.about.map(([topic, text], i) => {
    const y = 101 + i * spacing;
    return `<g class="in" style="animation-delay:${i*350}ms">
    <circle cx="52" cy="${y-7}" r="7" fill="${t.bg}" stroke="${t.accent}" stroke-width="3"/>
    ${label(80, y, topic, 22, t.accent, 600, mono)}
    ${compact ? label(80, y+33, text, 24, t.text) : label(216, y, text, 24, t.text, 500, mono)}</g>`;
  }).join('');
  const branch = spacing * (profile.about.length-1);
  return card(t, (compact ? 177 : 144) + branch, `
    ${label(44, 51, '$ git log --oneline', 22, t.muted, 500, mono)}
    <g class="branch">${rect(51, 94, 2, branch, t.accent)}</g>${rows}`, compact ? 640 : 1000);
}

function towers(data, t) {
  const max = Math.max(1, ...data.counts.map(([value]) => value));
  const bars = data.counts.map(([value, title], i) => {
    const x = 79 + i * 112;
    const height = Math.ceil(10 * Math.log1p(value) / Math.log1p(max));
    const blocks = range(height, j => {
      const shade = t.grid[2 + Math.floor(j / 4)];
      const row = range(4, k => rect(x - 29 + k * 15, 226 - j * 15, 12, 12, shade, 2));
      return `<g class="pixel" style="animation-delay:${i * 120 + j * 80}ms">${row}</g>`;
    });
    const center = 'text-anchor="middle"';
    return blocks + label(x, 228 - height*15, value, 25, t.text, 700, center)
      + label(x, 268, title, 18, t.muted, 600, center);
  }).join('');
  return label(34, 44, 'GitHub stats', 29, t.text, 700) + bars
    + label(34, 311, data.details, 19, t.muted, 500, mono);
}

function languageGrid(data, t) {
  const palette = t === themes.dark
    ? ['#4ce4f7', '#6d91ff', '#ffca63', '#b99bff', '#ff8270', '#84acba']
    : ['#00849b', '#3658ce', '#c68005', '#8556ce', '#d94e38', '#688497'];
  const title = label(32, 44, 'Languages', 29, t.text, 700);
  if (!data.languages.length) return title + label(32, 163, 'No language data yet', 23, t.muted);
  let index = 0;
  const content = data.languages.map(({ name, percent }, i) => {
    const squares = range(percent, () => {
      const x = 32 + (index % 10)*21;
      const y = 72 + Math.floor(index / 10)*21;
      const delay = index * 12;
      index++;
      return `<g class="pixel" style="animation-delay:${delay}ms">${rect(x, y, 17, 17, palette[i], 3)}</g>`;
    });
    const y = 91 + i*35;
    return squares + rect(262, y-15, 15, 15, palette[i], 3)
      + label(287, y, name, 20, t.text, 500)
      + label(466, y, percent + '%', 20, t.text, 600, mono + ' text-anchor="end"');
  }).join('');
  return title + content + label(32, 311, 'Public project code by size', 19, t.muted);
}

export function overview(data, t, compact) {
  const divider = compact ? rect(32, 338, 436, 1, t.border) : rect(500, 32, 1, 274, t.border);
  const position = compact ? '0 338' : '500 0';
  return card(t, compact ? 676 : 338, towers(data, t) + divider
    + `<g transform="translate(${position})">${languageGrid(data, t)}</g>`, compact ? 500 : 1000);
}

export function activity(data, t, compact) {
  const { days, bestStart, bestEnd } = data;
  const offset = new Date(days[0].date).getUTCDay();
  const weeks = Math.ceil((days.length + offset) / 7);
  const pitch = 918 / weeks;
  const highlight = t === themes.dark ? '#ffc861' : '#b76600';
  const cells = days.map(({ count }, i) => {
    const x = (42 + Math.floor((i + offset)/7) * pitch).toFixed(1);
    const y = ((i + offset) % 7)*17;
    const empty = rect(x, y, 14, 14, t.grid[0], 3);
    if (!count) return empty;
    const level = [1, 3, 6, 10].filter(limit => count >= limit).length;
    const base = `<g class="pixel" style="animation-delay:${i*3}ms">${rect(x, y, 14, 14, t.grid[level], 3)}</g>`;
    if (i < bestStart || i > bestEnd) return empty + base;
    const delay = 1500 + Math.round(900 * (i - bestStart) / (bestEnd - bestStart + 1));
    return empty + base + `<g class="pixel streak" style="animation-delay:${delay}ms">${rect(x, y, 14, 14, highlight, 3)}</g>`;
  }).join('');
  const metrics = data.metrics.map(([value, title, dates], i) => {
    const color = i === 2 ? highlight : t.text;
    if (compact) {
      const y = 56 + i * 81;
      return label(32, y, value, 34, color, 700)
        + label(202, y-8, title, 25, color, 600)
        + label(202, y+23, dates, 22, t.muted);
    }
    const x = 42 + i * 315;
    return label(x, 62, value, 40, color, 700)
      + label(x, 98, title, 23, color, 600)
      + label(x, 128, dates, 19, t.muted);
  }).join('');
  const graph = compact ? 'translate(0 278) scale(.64)' : 'translate(0 161)';
  const key = rect(42, 305, 15, 15, highlight, 3)
    + label(67, 319, 'Longest streak', 19, t.muted)
    + label(735, 319, 'Less', 19, t.muted)
    + t.grid.map((color, i) => rect(790 + i*21, 305, 15, 15, color, 3)).join('')
    + label(908, 319, 'More', 19, t.muted);
  // The gold overlay starts after the calendar and clears before the next cycle.
  const animation = `<style>
    @keyframes highlight {
      0%,80%,100% {opacity:0;transform:scale(.4)}
      3% {opacity:1;transform:scale(1.25)}
      5%,75% {opacity:1;transform:scale(1)}
    }
    @media (prefers-reduced-motion:no-preference) { .streak {animation-name:highlight} }
  </style>`;
  return card(t, compact ? 386 : 350, animation + metrics +
    `<g transform="${graph}">${cells}</g>` + (compact ? '' : key), compact ? 640 : 1000);
}

export function footer(t) {
  return card(t, 88, label(36, 52, '$ flutter build', 23, t.text, 600, mono)
    + range(26, i => `<g class="pixel" style="animation-delay:${i*45}ms">${rect(300 + i*19, 36, 15, 16, t.grid[2+Math.floor(i/10)], 2)}</g>`)
    + `<g class="in" style="animation-delay:1300ms">${label(960, 52, '✓ Built', 23, t.accent, 600, mono + ' text-anchor="end"')}</g>`);
}
