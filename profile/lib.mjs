import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const fontFile = w => require.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`);
const FONTS = { 400: await readFile(fontFile(400)), 700: await readFile(fontFile(700)) };

export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const n = v => +v.toFixed(2);

/** Seeded random numbers, so the same input always gives the same files. */
export function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(Math.min(w, h) * 0.2)}" fill="${fill}"${extra}/>`;

/** Animation class plus delay in seconds. */
export const anim = (cls, delay) => ` class="${cls}" style="animation-delay:${n(delay)}s"`;

export function card(theme, W, H, title) {
  const used = { 400: new Set(), 700: new Set() };
  const parts = [];
  let sample = '';
  return {
    W, H, theme,
    add: (...s) => parts.push(...s),
    markSample: (label = 'Sample data') => { sample = label; },
    text(x, y, value, { size = 20, weight = 400, fill = theme.text, anchor = 'start', delay = null, max = 0 } = {}) {
      let s = String(value);
      const fit = max ? Math.floor(max / (size * 0.6)) : Infinity;
      if (s.length > fit) s = s.slice(0, Math.max(1, fit - 1)) + '…';
      for (const c of s) used[weight].add(c);
      return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${delay === null ? '' : anim('fade', delay)}>${esc(s)}</text>`;
    },
    async svg() {
      if (sample) parts.push(this.text(W - 18, 28, sample, { size: 18, fill: theme.muted, anchor: 'end' }));
      let faces = '';
      for (const w of [400, 700]) {
        if (!used[w].size) continue;
        const buf = await subsetFont(FONTS[w], [...used[w]].join(''), { targetFormat: 'woff2' });
        faces += `@font-face{font-family:JBM;font-weight:${w};src:url(data:font/woff2;base64,${buf.toString('base64')}) format("woff2")}`;
      }
      // One 12 s loop: build, hold, clear. Without animation every element shows its finished state.
      const css = `${faces}text{font-family:JBM,monospace;white-space:pre;font-variant-ligatures:none}
.pop,.flip,.drop,.fade,.grow,.noise,.light,.sweep,.draw{animation:12s ease-out infinite backwards;transform-box:fill-box;transform-origin:center}
.pop{animation-name:pop}.flip{animation-name:flip}.drop{animation-name:drop}.fade{animation-name:fade}
.grow{animation-name:grow;transform-origin:left}.noise{animation-name:noise}.light{animation-name:light}
.sweep{animation-name:sweep;animation-timing-function:linear}.draw{animation-name:draw;animation-timing-function:linear}
@keyframes pop{0%{opacity:0;transform:scale(.2)}4%{opacity:1;transform:scale(1.15)}6%,90%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(.2)}}
@keyframes flip{0%{opacity:0;transform:scaleX(0)}5%,90%{opacity:1;transform:scaleX(1)}94%,100%{opacity:0;transform:scaleX(0)}}
@keyframes drop{0%{opacity:0;transform:translateY(-70px)}5%{opacity:1;transform:translateY(4px)}7%,90%{opacity:1;transform:translateY(0)}94%,100%{opacity:0;transform:translateY(0)}}
@keyframes fade{0%{opacity:0}5%,90%{opacity:1}94%,100%{opacity:0}}
@keyframes grow{0%{transform:scaleX(0)}30%,90%{transform:scaleX(1)}94%,100%{transform:scaleX(0)}}
@keyframes noise{0%,8%{opacity:1}16%,92%{opacity:0}100%{opacity:1}}
@keyframes light{0%{opacity:0;transform:scale(.2)}3%{opacity:1;transform:scale(1.35)}6%,90%{opacity:1;transform:scale(1)}94%,100%{opacity:0}}
@keyframes sweep{0%{transform:translateX(0);opacity:0}2%{opacity:1}22%{opacity:1}24%,100%{transform:translateX(900px);opacity:0}}
@keyframes draw{0%{transform:scaleY(0)}18%,90%{transform:scaleY(1)}94%,100%{transform:scaleY(0)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${css}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>
${parts.join('\n')}
</svg>\n`;
    },
  };
}
