// Builds preview.html (light and dark, at README width) and serves it.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';

const readme = await readFile('README.md', 'utf8');
const uri = async f => `data:image/svg+xml;base64,${(await readFile(f)).toString('base64')}`;
async function column(mode) {
  let html = readme.replace(/<source[^>]*>/g, '').replace(/<\/?picture>/g, '');
  for (const [path, name] of readme.matchAll(/profile\/cards\/([\w-]+)-light\.svg/g))
    html = html.replace(path, await uri(`profile/cards/${name}-${mode}.svg`));
  return `<section class="${mode}">${html}</section>`;
}
const page = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile preview</title>
<meta name="claude:search" content="Preview of an animated GitHub profile README made of small squares, with light and dark buttons.">
<style>body{margin:0;background:#8884;font:14px system-ui}nav{position:sticky;top:0;padding:10px;background:#222;text-align:center}
button{margin:0 4px;padding:6px 16px;cursor:pointer}section{max-width:846px;margin:auto;padding:24px 16px;box-sizing:border-box}
.light{background:#fff}.dark{background:#0d1117;display:none}p{margin:0 0 12px}img{vertical-align:middle;margin-bottom:4px;max-width:100%}
body.d .light{display:none}body.d .dark{display:block}</style>
<nav><button onclick="document.body.classList.remove('d')">Light</button><button onclick="document.body.classList.add('d')">Dark</button></nav>
${await column('light')}${await column('dark')}`;
await writeFile('preview.html', page);
if (!process.argv.includes('--build')) {
  createServer((_, res) => res.writeHead(200, { 'Content-Type': 'text/html' }).end(page))
    .listen(4173, '127.0.0.1', () => console.log('Preview: http://localhost:4173'));
}
