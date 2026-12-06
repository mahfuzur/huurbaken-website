// Generates the Huurbaken brand kit: logo SVGs (wordmark converted to paths,
// so the files render identically without the font installed), favicon.svg,
// favicon.ico, and PNG app icons. Output goes to /brand (the kit) and /public
// (served by the site). Run: npm run brand
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const root = new URL('..', import.meta.url).pathname;

export const colors = {
  ink: '#0E2A2F',
  petrol: '#1F5C63',
  amber: '#E8A33D',
  brick: '#B5543B',
  sand: '#F5EFE4',
  paper: '#FFFDF8',
  stone: '#5B6B6E',
};

// ── The mark: a gable roof over two walls joined by a beam (house + "H"),
//    with the beacon light ("baken") glowing under the roof.
const markShapes = ({ stroke, beacon }) => `
    <path d="M13 31 32 14.5 51 31" fill="none" stroke="${stroke}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M20 26.5V50M44 26.5V50M20 39H44" fill="none" stroke="${stroke}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="32" cy="28.5" r="4.6" fill="${beacon}"/>`;

const tile = (bg) => `<rect width="64" height="64" rx="15" fill="${bg}"/>`;

const markSvg = ({ bg = colors.petrol, stroke = colors.paper, beacon = colors.amber } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Huurbaken">
  <title>Huurbaken</title>
  ${bg ? tile(bg) : ''}${markShapes({ stroke, beacon })}
</svg>
`;

// ── Wordmark: "huurbaken" in Fraunces SemiBold, outlined.
const fontFile = require.resolve('@fontsource/fraunces/files/fraunces-latin-600-normal.woff');
const buf = readFileSync(fontFile);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const WORD = 'huurbaken';
const FONT_SIZE = 46;
const textPath = font.getPath(WORD, 0, 0, FONT_SIZE, { kerning: true });
const bb = textPath.getBoundingBox();
const textW = bb.x2 - bb.x1;
const textH = bb.y2 - bb.y1;

const GAP = 16;
const MARK = 64;
const W = Math.ceil(MARK + GAP + textW + 2);
const H = MARK;
// Baseline so the x-height optically centres on the mark.
const baseline = (H + textH) / 2 - (bb.y2) + 0;
const tx = MARK + GAP - bb.x1;
const textD = font.getPath(WORD, tx, baseline, FONT_SIZE, { kerning: true }).toPathData(2);

const logoSvg = ({ word = colors.ink, bg = colors.petrol, stroke = colors.paper, beacon = colors.amber } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Huurbaken">
  <title>Huurbaken</title>
  ${bg ? tile(bg) : ''}${markShapes({ stroke, beacon })}
  <path d="${textD}" fill="${word}"/>
</svg>
`;

const files = {
  'huurbaken-logo.svg': logoSvg(),
  'huurbaken-logo-inverse.svg': logoSvg({ word: colors.paper, bg: null, stroke: colors.paper }),
  'huurbaken-logo-mono.svg': logoSvg({ word: colors.ink, bg: null, stroke: colors.ink, beacon: colors.ink }),
  'huurbaken-mark.svg': markSvg(),
  'favicon.svg': markSvg(),
};

const ico = (pngs) => {
  // ICO container with embedded PNG images (supported by all current browsers).
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, buf }, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt8(0, e + 2);
    header.writeUInt8(0, e + 3);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(buf.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += buf.length;
  });
  return Buffer.concat([header, ...pngs.map((p) => p.buf)]);
};

const png = (svg, size) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toBuffer();

const brandDir = `${root}brand/`;
const publicDir = `${root}public/`;
await mkdir(brandDir, { recursive: true });
await mkdir(`${publicDir}brand/`, { recursive: true });

for (const [name, svg] of Object.entries(files)) await writeFile(brandDir + name, svg);

const mark = files['favicon.svg'];
const icoPngs = await Promise.all([16, 32, 48].map(async (size) => ({ size, buf: await png(mark, size) })));
await writeFile(brandDir + 'favicon.ico', ico(icoPngs));
await writeFile(brandDir + 'apple-touch-icon.png', await png(markSvg(), 180));
await writeFile(brandDir + 'icon-192.png', await png(mark, 192));
await writeFile(brandDir + 'icon-512.png', await png(mark, 512));
// Social preview: logo on sand.
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${colors.sand}"/>
  <rect y="590" width="1200" height="40" fill="${colors.petrol}"/>
  <g transform="translate(${(1200 - W * 2.4) / 2} 230) scale(2.4)">${logoSvg().replace(/^<svg[^>]*>|<\/svg>\s*$/g, '').replace(/<title>.*<\/title>/, '')}</g>
</svg>`;
await writeFile(brandDir + 'og-image.png', await sharp(Buffer.from(og)).png().toBuffer());

const all = [...Object.keys(files), 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'og-image.png'];
for (const f of all) await copyFile(brandDir + f, `${publicDir}brand/${f}`);
for (const f of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png']) await copyFile(brandDir + f, publicDir + f);

console.log(`Brand kit written: ${all.length} files (logo ${W}×${H}).`);
