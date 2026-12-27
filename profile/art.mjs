// Pixel font, photo-to-squares and logos.
import { existsSync } from 'node:fs';
import sharp from 'sharp';
import * as icons from 'simple-icons';

const GLYPHS = {
  A:'01110 10001 10001 11111 10001 10001 10001', B:'11110 10001 10001 11110 10001 10001 11110', C:'01111 10000 10000 10000 10000 10000 01111',
  D:'11110 10001 10001 10001 10001 10001 11110', E:'11111 10000 10000 11110 10000 10000 11111', F:'11111 10000 10000 11110 10000 10000 10000',
  G:'01111 10000 10000 10111 10001 10001 01111', H:'10001 10001 10001 11111 10001 10001 10001', I:'11111 00100 00100 00100 00100 00100 11111',
  J:'00111 00010 00010 00010 00010 10010 01100', K:'10001 10010 10100 11000 10100 10010 10001', L:'10000 10000 10000 10000 10000 10000 11111',
  M:'10001 11011 10101 10101 10001 10001 10001', N:'10001 11001 10101 10011 10001 10001 10001', O:'01110 10001 10001 10001 10001 10001 01110',
  P:'11110 10001 10001 11110 10000 10000 10000', Q:'01110 10001 10001 10001 10101 10010 01101', R:'11110 10001 10001 11110 10100 10010 10001',
  S:'01111 10000 10000 01110 00001 00001 11110', T:'11111 00100 00100 00100 00100 00100 00100', U:'10001 10001 10001 10001 10001 10001 01110',
  V:'10001 10001 10001 10001 10001 01010 00100', W:'10001 10001 10001 10101 10101 11011 10001', X:'10001 10001 01010 00100 01010 10001 10001',
  Y:'10001 10001 01010 00100 00100 00100 00100', Z:'11111 00001 00010 00100 01000 10000 11111',
  '0':'01110 10001 10011 10101 11001 10001 01110', '1':'00100 01100 00100 00100 00100 00100 01110', '2':'01110 10001 00001 00010 00100 01000 11111',
  '3':'11110 00001 00001 01110 00001 00001 11110', '4':'00010 00110 01010 10010 11111 00010 00010', '5':'11111 10000 11110 00001 00001 10001 01110',
  '6':'00110 01000 10000 11110 10001 10001 01110', '7':'11111 00001 00010 00100 01000 01000 01000', '8':'01110 10001 10001 01110 10001 10001 01110',
  '9':'01110 10001 10001 01111 00001 00010 01100', ' ':'00000 00000 00000 00000 00000 00000 00000',
};

export function pixels(name) {
  const letters = [...name.toUpperCase()].slice(0, 8);
  const lit = [];
  letters.forEach((ch, i) => {
    if (!GLYPHS[ch]) throw new Error(`The name can only use A-Z, 0-9 and spaces (got "${ch}")`);
    GLYPHS[ch].split(' ').forEach((row, y) => [...row].forEach((bit, x) => bit === '1' && lit.push([i * 6 + x, y])));
  });
  return { lit, width: letters.length * 6 - 1 };
}

/** 40x40 cells, each null (background) or a brightness from 0 to 1. */
export async function portrait({ file, crop, backgroundTolerance = 48 }) {
  if (!existsSync(file)) return { placeholder: true, cells: silhouette() };
  const upright = await sharp(file).rotate().flatten({ background: '#fff' }).toBuffer();
  let img = sharp(upright);
  if (crop) img = img.extract({ left: crop.x, top: crop.y, width: crop.size, height: crop.size });
  const { data } = await img.resize(40, 40, { fit: 'cover', position: sharp.strategy.attention })
    .toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => [...data.subarray((y * 40 + x) * 3, (y * 40 + x) * 3 + 3)];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < backgroundTolerance;
  // Background: pixels like the top corners, reached from the top and side edges.
  const refs = [px(0, 0), px(39, 0)];
  const bg = new Set(), queue = [];
  for (let i = 0; i < 40; i++) queue.push([i, 0], [0, i], [39, i]);
  while (queue.length) {
    const [x, y] = queue.pop();
    if (x < 0 || y < 0 || x > 39 || y > 39 || bg.has(y * 40 + x) || !refs.some(r => near(px(x, y), r))) continue;
    bg.add(y * 40 + x);
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const lum = Array.from({ length: 1600 }, (_, i) => {
    const [r, g, b] = px(i % 40, Math.floor(i / 40));
    return bg.has(i) ? null : 0.2126 * r + 0.7152 * g + 0.0722 * b;
  });
  const face = lum.filter(v => v !== null).sort((a, b) => a - b);
  const lo = face[Math.floor(face.length * 0.03)] ?? 0, hi = face[Math.floor(face.length * 0.97)] ?? 255;
  return { placeholder: false, cells: lum.map(v => v === null ? null : Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)))) };
}

function silhouette() {
  return Array.from({ length: 1600 }, (_, i) => {
    const x = i % 40 - 19.5, y = Math.floor(i / 40);
    const head = (x / 9.5) ** 2 + ((y - 15) / 11) ** 2 <= 1;
    const body = (x / 17) ** 2 + ((y - 41) / 13) ** 2 <= 1;
    return head || body ? 0.25 + 0.6 * ((i % 40) / 39) : null;
  });
}

const SLUGS = { java: 'openjdk', 'express.js': 'express', 'hugging face': 'huggingface', 'html': 'html5', css3: 'css', 'node.js': 'nodedotjs', 'react.js': 'react', 'c++': 'cplusplus', 'spring boot': 'springboot', email: 'gmail', 'vs code': 'visualstudiocode' };
const bySlug = new Map(Object.values(icons).map(i => [i.slug, i]));
const LINE = {
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.1M12 17v-7M12 13c0-4 5-4 5 0v4"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
  fallback: '<path d="M9 7 4 12l5 5M15 7l5 5-5 5"/>',
};

export function logo(name, x, y, size, color) {
  const key = name.toLowerCase();
  const icon = key === 'email' ? null : bySlug.get(SLUGS[key] ?? key.replace(/[^a-z0-9]/g, ''));
  const place = `translate(${x} ${y}) scale(${size / 24})`;
  return icon
    ? `<path transform="${place}" d="${icon.path}" fill="${color}"/>`
    : `<g transform="${place}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LINE[key] ?? LINE.fallback}</g>`;
}
