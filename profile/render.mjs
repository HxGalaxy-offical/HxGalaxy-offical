import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import * as cards from './cards.mjs';
import { portrait } from './art.mjs';
import { loadData } from './data.mjs';
import { esc } from './lib.mjs';

process.chdir(new URL('..', import.meta.url).pathname);
const cfg = JSON.parse(await readFile('profile/config.json'));
const data = await loadData(cfg.publicRepos);
const face = await portrait(cfg.photo);
const LINKS = { github: 'GitHub', linkedin: 'LinkedIn', email: 'Email' };

await rm('profile/cards', { recursive: true, force: true });
await mkdir('profile/cards', { recursive: true });

async function draw(name, make) {
  let alt = '';
  for (const mode of ['light', 'dark']) {
    const c = make(cfg.colors[mode], mode === 'dark');
    const svg = await c.svg();
    alt = svg.match(/<title>(.*?)<\/title>/s)[1];
    await writeFile(`profile/cards/${name}-${mode}.svg`, svg);
  }
  return { name, alt };
}
const picture = ({ name, alt }, width, href) => {
  const img = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${width}" alt="${alt}"></picture>`;
  return href ? `<a href="${esc(href)}">${img}</a>` : img;
};
const row = (...items) => `<p align="center">\n${items.join('\n')}\n</p>`;

const blocks = [];
blocks.push(row(picture(await draw('header', (t, dark) => cards.header(t, cfg, face, dark)), '100%')));
blocks.push(row(picture(await draw('about', t => cards.about(t, cfg)), '100%')));
blocks.push(row(picture(await draw('stack', t => cards.stack(t, cfg)), '100%')));
blocks.push(row(picture(await draw('stats', t => cards.stats(t, data)), '49%'), picture(await draw('languages', t => cards.languages(t, data, cfg.languageFirst)), '49%')));
blocks.push(row(picture(await draw('streak', t => cards.streak(t, data)), '100%')));
blocks.push(row(picture(await draw('projects', t => cards.projectsHeading(t)), '100%')));
const projects = [];
for (const [i, p] of cfg.projects.entries())
  projects.push(picture(await draw(`project-${i + 1}`, t => cards.project(t, p)), '49%', p.link));
for (let i = 0; i < projects.length; i += 2) blocks.push(row(...projects.slice(i, i + 2)));
const links = [];
for (const [key, label] of Object.entries(LINKS)) {
  const url = cfg.links[key];
  const href = url && key === 'email' && !url.startsWith('mailto:') ? `mailto:${url}` : url;
  links.push(picture(await draw(`link-${key}`, t => cards.link(t, key, label)), '32%', href));
}
blocks.push(row(...links));
blocks.push(row(picture(await draw('footer', t => cards.footer(t)), '100%')));

await writeFile('README.md', blocks.join('\n\n') + '\n');
console.log(`Drew cards into profile/cards and wrote README.md${data.sample ? ' (sample data)' : ''}`);
if (face.placeholder) console.log(`No photo at ${cfg.photo.file}: used a placeholder silhouette.`);
for (const [k, v] of Object.entries(cfg.links)) if (!v) console.log(`links.${k} is empty: its button is not clickable yet.`);
