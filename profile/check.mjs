// Every card must parse as SVG, use no scripts or outside files, and be referenced by the README.
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';

const readme = await readFile('README.md', 'utf8');
const files = await readdir('profile/cards');
const problems = [];
for (const f of files) {
  const svg = await readFile(`profile/cards/${f}`, 'utf8');
  try { await sharp(Buffer.from(svg)).png().toBuffer(); } catch (e) { problems.push(`${f}: ${e.message}`); }
  const markup = svg.replace(/base64,[A-Za-z0-9+/=]+/g, 'base64,'); // font bytes are not markup
  if (/<script|<foreignObject|\son\w+=|(href|src)=|url\((?!data:|#)|NaN|undefined/.test(markup)) problems.push(`${f}: script, outside reference or bad value`);
  if (!readme.includes(f)) problems.push(`${f}: not used in README.md`);
}
for (const [, f] of readme.matchAll(/profile\/cards\/([\w-]+\.svg)/g)) if (!files.includes(f)) problems.push(`README.md points to missing ${f}`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${files.length} SVGs OK`);
