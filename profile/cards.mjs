import { createHash } from 'node:crypto';
import { card, rect, anim, rng } from './lib.mjs';
import { pixels, logo } from './art.mjs';
import { streaks } from './data.mjs';

const LANG = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', Java: '#b07219', HTML: '#e34c26', CSS: '#663399', C: '#555555', 'C++': '#f34b7d' };
const heading = (c, label, x = 32, y = 46) => c.add(rect(x, y - 17, 16, 16, c.theme.squares[3]), c.text(x + 28, y, label, { size: 24, weight: 700 }));

export function header(t, cfg, face, dark) {
  const c = card(t, 1280, 420, `${cfg.name}, ${cfg.role}, ${cfg.location}`);
  // Portrait: 7 shades of the accent. Light mode inks the shadows, dark mode inks the highlights.
  const mix = (a, b) => '#' + [1, 3, 5].map(i => Math.round((parseInt(a.slice(i, i + 2), 16) + parseInt(b.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('');
  const [, s1, s2, s3, s4] = t.squares;
  const shades = [s1, mix(s1, s2), s2, mix(s2, s3), s3, mix(s3, s4), s4];
  const groups = new Map(), r = rng('face');
  face.cells.forEach((v, i) => {
    const x = i % 40, y = Math.floor(i / 40), px = 36 + x * 9, py = 30 + y * 9;
    c.add(rect(px, py, 8, 8, t.squares[0]));
    if (v === null) return;
    const shade = shades[Math.min(6, Math.floor((dark ? v : 1 - v) * 7))];
    const key = Math.floor((x + y) / 2 + r() * 4);
    groups.set(key, (groups.get(key) ?? '') + rect(px, py, 8, 8, shade));
  });
  for (const [key, g] of groups) c.add(`<g${anim('fade', key * 0.06)}>${g}</g>`);
  if (face.placeholder) c.add(rect(66, 362, 300, 30, t.card), c.text(216, 383, 'add profile/photo.jpg', { size: 18, anchor: 'middle', fill: t.muted }));

  const { lit, width } = pixels(cfg.name);
  const cols = 49, cell = 15, x0 = 470, y0 = 66, off = Math.floor((cols - width) / 2);
  const noise = rng('noise');
  for (let x = 0; x < cols; x++)
    for (let y = 0; y < 11; y++) {
      const px = x0 + x * cell, py = y0 + y * cell, level = Math.floor(noise() * 5);
      c.add(rect(px, py, 13, 13, t.squares[0]));
      if (level) c.add(rect(px, py, 13, 13, t.squares[level], ` opacity="0"${anim('noise', x * 0.01)}`));
    }
  for (const [x, y] of lit)
    c.add(rect(x0 + (x + off) * cell, y0 + (y + 2) * cell, 13, 13, t.squares[3], anim('light', 1.5 + (x + off) * 0.035 + y * 0.01)));
  c.add(`<defs><linearGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="c"><rect x="${x0}" y="${y0}" width="${cols * cell}" height="165"/></clipPath></defs>`,
    `<g clip-path="url(#c)"><rect x="${x0 - 120}" y="${y0}" width="100" height="165" fill="url(#g)" opacity="0"${anim('sweep', 3.6)}/></g>`,
    c.text(x0, 300, cfg.role, { size: 24, weight: 700, delay: 2.8, max: 760 }),
    c.text(x0, 340, cfg.location, { size: 20, fill: t.muted, delay: 3.1, max: 760 }));
  return c;
}

export function about(t, cfg) {
  const c = card(t, 1280, 110 + cfg.about.length * 62, 'About me, as a git log');
  heading(c, '$ git log --graph');
  c.add(`<rect x="45" y="100" width="4" height="${(cfg.about.length - 1) * 62}" fill="${t.squares[2]}" class="draw" style="transform-origin:top;animation-delay:.2s"/>`);
  cfg.about.forEach((a, i) => {
    const y = 100 + i * 62, d = 0.2 + i * 0.6;
    const hash = createHash('sha1').update(a.message).digest('hex').slice(0, 7);
    c.add(rect(38, y - 9, 18, 18, t.squares[i ? 2 : 3], anim('pop', d)),
      c.text(84, y + 7, hash, { size: 22, fill: t.squares[3], delay: d }));
    let x = 200;
    if (!i) { c.add(c.text(x, y + 7, '(HEAD -> main)', { size: 22, weight: 700, delay: d })); x += 200; }
    c.add(c.text(x, y + 7, a.message, { size: 22, delay: d + 0.1, max: 1070 - x }),
      c.text(1248, y + 7, a.date, { size: 20, fill: t.muted, anchor: 'end', delay: d + 0.2 }));
  });
  return c;
}

export function stack(t, cfg) {
  const tools = cfg.stack.slice(0, 16), rows = Math.ceil(tools.length / 8);
  const c = card(t, 1280, 80 + rows * 148, `Stack: ${tools.join(', ')}`);
  heading(c, 'Stack');
  tools.forEach((name, i) => {
    const x = 38 + (i % 8) * 152, y = 76 + Math.floor(i / 8) * 148;
    c.add(`<g${anim('flip', 0.2 + i * 0.16)}>${rect(x, y, 140, 136, t.squares[0]).replace(/rx="[^"]+"/, 'rx="14"')}${logo(name, x + 42, y + 22, 56, t.squares[3])}${c.text(x + 70, y + 112, name, { size: 18, anchor: 'middle', max: 134 })}</g>`);
  });
  return c;
}

export function stats(t, data) {
  const items = [['commits', data.commits], ['PRs', data.pullRequests], ['issues', data.issues], ['stars', data.stars], ['repos', data.repos]];
  const c = card(t, 630, 400, `GitHub stats: ${items.map(([k, v]) => `${v} ${k}`).join(', ')}`);
  heading(c, 'Stats');
  const top = Math.log10(1 + Math.max(...items.map(i => i[1]), 1));
  items.forEach(([label, value], i) => {
    const x = 50 + i * 114, blocks = value ? Math.max(1, Math.round(Math.log10(1 + value) / top * 10)) : 0;
    c.add(rect(x, 340, 74, 6, t.squares[1]));
    for (let b = 0; b < blocks; b++)
      c.add(rect(x, 316 - b * 23, 74, 20, t.squares[b < 3 ? 2 : b < 7 ? 3 : 4], anim('drop', 0.2 + i * 0.25 + b * 0.09)));
    c.add(c.text(x + 37, 328 - blocks * 23, value.toLocaleString('en-US'), { size: 24, weight: 700, anchor: 'middle', delay: 0.5 + i * 0.25 + blocks * 0.09 }),
      c.text(x + 37, 374, label, { size: 18, fill: t.muted, anchor: 'middle' }));
  });
  if (data.sample) c.markSample(data.reposKnown ? 'Sample, except repos' : 'Sample data');
  return c;
}

/** Splits 100 squares between languages so they always add up to 100. */
function percentages(list) {
  const total = list.reduce((s, l) => s + l.size, 0);
  const parts = list.map(l => ({ ...l, exact: l.size / total * 100 })).map(l => ({ ...l, pct: Math.floor(l.exact) }));
  let left = 100 - parts.reduce((s, l) => s + l.pct, 0);
  [...parts].sort((a, b) => (b.exact - b.pct) - (a.exact - a.pct)).forEach(l => { if (left-- > 0) l.pct++; });
  return parts;
}

export function languages(t, data, first) {
  // `first` only changes the order; the percentages always come from the data.
  let list = data.languages.filter(l => l.size > 0).sort((a, b) => (b.name === first) - (a.name === first) || b.size - a.size);
  if (list.length > 6) list = [...list.slice(0, 5), { name: 'Other', color: t.muted, size: list.slice(5).reduce((s, l) => s + l.size, 0) }];
  const parts = list.length ? percentages(list) : [];
  const c = card(t, 630, 400, parts.length ? `Languages: ${parts.map(l => `${l.name} ${l.pct}%`).join(', ')}` : 'Languages: none yet');
  heading(c, 'Languages');
  const cells = parts.flatMap(l => Array(l.pct).fill(l.color || t.squares[2]));
  for (let i = 0; i < 100; i++) {
    const x = 32 + (i % 10) * 31, y = 72 + Math.floor(i / 10) * 31;
    c.add(rect(x, y, 27, 27, t.squares[0]));
    if (cells[i]) c.add(rect(x, y, 27, 27, cells[i], anim('pop', 0.2 + i * 0.035)));
  }
  parts.forEach((l, i) => c.add(rect(372, 90 + i * 46, 18, 18, l.color || t.squares[2], anim('pop', 0.5 + i * 0.4)),
    c.text(402, 106 + i * 46, l.name, { size: 19, max: 150, delay: 0.5 + i * 0.4 }),
    c.text(608, 106 + i * 46, `${l.pct}%`, { size: 19, fill: t.muted, anchor: 'end', delay: 0.6 + i * 0.4 })));
  if (!parts.length) c.add(c.text(372, 106, 'No code yet', { fill: t.muted }));
  if (data.sample) c.markSample();
  return c;
}

const fmt = date => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const range = run => !run.length ? 'none yet' : run.length === 1 ? fmt(run[0].date) : `${fmt(run[0].date).replace(/ \d{4}$/, '')} - ${fmt(run.at(-1).date)}`;

export function streak(t, data) {
  const days = data.weeks.flat(), { longest, current } = streaks(days);
  const c = card(t, 1280, 330, `${data.total} contributions in the last year, current streak ${current.length} days, longest streak ${longest.length} days`);
  heading(c, 'Contribution streak');
  const max = Math.max(1, ...days.map(d => d.count));
  const lit = new Map(longest.map((d, i) => [d.date, i]));
  const step = Math.min(0.14, 4 / Math.max(1, longest.length));
  data.weeks.forEach((week, w) => week.forEach(d => {
    const x = 32 + w * 17, y = 92 + d.weekday * 17;
    const level = d.count ? Math.min(4, Math.ceil(d.count / max * 4)) : 0;
    c.add(rect(x, y, 14, 14, t.squares[level], anim('pop', 0.1 + w * 0.025 + d.weekday * 0.02)));
    if (lit.has(d.date)) c.add(rect(x, y, 14, 14, t.squares[4], ` stroke="${t.text}" stroke-width="2"${anim('light', 2 + lit.get(d.date) * step)}`));
  }));
  c.add(c.text(32, 250, 'Outlined squares: longest streak', { size: 18, fill: t.muted }));
  [['total contributions', data.total.toLocaleString('en-US'), days.length ? range([days[0], days.at(-1)]) : ''],
   ['current streak', `${current.length} ${current.length === 1 ? 'day' : 'days'}`, range(current)],
   ['longest streak', `${longest.length} ${longest.length === 1 ? 'day' : 'days'}`, range(longest)]]
    .forEach(([label, value, dates], i) => {
      const y = 76 + i * 86;
      c.add(c.text(958, y, label, { size: 18, fill: t.muted }),
        c.text(958, y + 34, value, { size: 30, weight: 700, delay: 1 + i * 0.4 }),
        c.text(958, y + 60, dates, { size: 18, fill: t.muted, delay: 1.1 + i * 0.4 }));
    });
  if (data.sample) c.markSample();
  return c;
}

export function projectsHeading(t) {
  const c = card(t, 1280, 90, 'Projects');
  heading(c, 'Projects', 32, 54);
  for (let i = 0; i < 24; i++) c.add(rect(720 + i * 22, 36, 18, 18, t.squares[1 + (i % 4)], anim('pop', i * 0.07)));
  return c;
}

export function project(t, p) {
  const c = card(t, 630, 250, `${p.name}: ${p.description}`);
  c.add(rect(28, 30, 16, 16, t.squares[3], anim('pop', 0.1)), c.text(56, 46, p.name, { size: 26, weight: 700, max: 548, delay: 0.2 }));
  const lines = [''];
  for (const word of p.description.split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (next.length > 47 && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next;
  }
  if (lines.length > 3) lines.splice(2, lines.length, lines.slice(2).join(' '));
  lines.forEach((l, i) => c.add(c.text(28, 90 + i * 28, l, { size: 20, fill: t.muted, max: 580, delay: 0.5 + i * 0.25 })));
  c.add(rect(28, 196, 18, 18, LANG[p.language] ?? t.squares[2], anim('pop', 1.4)), c.text(54, 212, p.language, { size: 18, delay: 1.5 }));
  let x = 54 + p.language.length * 10.8 + 24;
  p.tags.slice(0, 3).forEach((tag, i) => {
    const w = tag.length * 9.6 + 20;
    if (x + w > 610) return;
    c.add(`<g${anim('pop', 1.7 + i * 0.2)}>${rect(x, 189, w, 32, t.squares[0]).replace(/rx="[^"]+"/, 'rx="6"')}${c.text(x + w / 2, 211, tag, { size: 16, anchor: 'middle' })}</g>`);
    x += w + 8;
  });
  return c;
}

export function link(t, key, label) {
  const c = card(t, 300, 90, label);
  c.add(`<g${anim('flip', 0.2)}>${logo(key, 34, 27, 36, t.squares[3])}</g>`, c.text(92, 54, label, { size: 24, weight: 700, delay: 0.5 }));
  for (let i = 0; i < 3; i++) c.add(rect(262, 24 + i * 16, 10, 10, t.squares[i + 1], anim('pop', 0.8 + i * 0.2)));
  return c;
}

export function footer(t) {
  const c = card(t, 1280, 160, 'git push origin main. Everything up-to-date');
  c.add(c.text(40, 48, '$ git push origin main', { size: 22, weight: 700, delay: 0.1 }));
  for (let i = 0; i < 50; i++) {
    const x = 40 + i * 24;
    c.add(rect(x, 70, 20, 20, t.squares[0]), rect(x, 70, 20, 20, t.squares[1 + Math.min(3, Math.floor(i / 12.5))], anim('pop', 0.8 + i * 0.06)));
  }
  c.add(c.text(40, 130, 'Everything up-to-date', { size: 22, fill: t.muted, delay: 4 }));
  return c;
}
