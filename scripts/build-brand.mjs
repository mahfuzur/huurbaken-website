// Generates the Huurbaken brand kit into /brand: logo SVGs (wordmark outlined
// to paths, so the files render identically without the font installed),
// favicon.svg, favicon.ico, PNG app icons and the social share card.
// The site serves copies made at build time by scripts/copy-brand.mjs.
// Run: npm run brand
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { colors, mark, favicon16, favicon32, markBody, smallBody } from '../src/brand/mark.mjs';

const require = createRequire(import.meta.url);
const brandDir = fileURLToPath(new URL('../brand/', import.meta.url));

const loadFont = (file) => {
  const buf = readFileSync(require.resolve(`@fontsource/fraunces/files/${file}`));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};
const fraunces600 = loadFont('fraunces-latin-600-normal.woff');
const fraunces400i = loadFont('fraunces-latin-400-italic.woff');
const fraunces400 = loadFont('fraunces-latin-400-normal.woff');

// opentype.js 2's own toPathData() occasionally prints "NaN" when rounding
// (seen with x offsets), so serialise the commands ourselves.
const num = (n) => String(+n.toFixed(2));
const pathData = (font, str, x, y, size) =>
  font
    .getPath(str, x, y, size, { kerning: true })
    .commands.map((c) => {
      if (c.type === 'M' || c.type === 'L') return `${c.type}${num(c.x)} ${num(c.y)}`;
      if (c.type === 'Q') return `Q${num(c.x1)} ${num(c.y1)} ${num(c.x)} ${num(c.y)}`;
      if (c.type === 'C') return `C${num(c.x1)} ${num(c.y1)} ${num(c.x2)} ${num(c.y2)} ${num(c.x)} ${num(c.y)}`;
      return 'Z';
    })
    .join('');

const svgDoc = (viewBox, body, { label = 'Huurbaken' } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${label}">
  <title>${label}</title>
  ${body}
</svg>
`;

// ── Wordmark: "huurbaken" in Fraunces SemiBold, outlined. Sized so the
//    ascenders top out level with the ridge of the roof and the baseline sits
//    on the foot of the walls; the beacon is the only thing above the word.
const WORD = 'huurbaken';
const RIDGE_TOP = 20; // roof apex (22.5) minus half the stroke
const FOOT = 55; // wall ends (53) plus most of the round cap
const ascender = fraunces600.charToGlyph('h').getBoundingBox().y2 / fraunces600.unitsPerEm;
const FONT_SIZE = +((FOOT - RIDGE_TOP) / ascender).toFixed(2);
const GAP = 15;
const probe = fraunces600.getPath(WORD, 0, 0, FONT_SIZE, { kerning: true }).getBoundingBox();
const textX = mark.size + GAP - probe.x1;
const wordD = pathData(fraunces600, WORD, textX, FOOT, FONT_SIZE);
const LOGO_W = Math.ceil(mark.size + GAP + (probe.x2 - probe.x1) + 1);

const logoBody = ({ word = colors.ink, ...m } = {}) => `${markBody(m)}\n  <path d="${wordD}" fill="${word}"/>`;

const files = {
  'huurbaken-logo.svg': svgDoc(`0 0 ${LOGO_W} 64`, logoBody()),
  'huurbaken-logo-inverse.svg': svgDoc(`0 0 ${LOGO_W} 64`, logoBody({ word: colors.paper, tile: null })),
  'huurbaken-logo-mono.svg': svgDoc(`0 0 ${LOGO_W} 64`, logoBody({ word: colors.ink, tile: null, line: colors.ink, light: colors.ink })),
  'huurbaken-mark.svg': svgDoc('0 0 64 64', markBody()),
  // Browser tabs draw this at 16 CSS px, so it uses the 16-px drawing (crisp at
  // 1× and 2×). In dark mode a faint light rim keeps the tile from sinking into
  // a dark tab bar.
  'favicon.svg': svgDoc(
    '0 0 16 16',
    `<style>.rim{stroke-opacity:0}@media (prefers-color-scheme:dark){.rim{stroke-opacity:.3}}</style>\n  ${smallBody(favicon16, { rimClass: 'rim' })}`,
  ),
};

// ── Raster helpers
const raster = (svg, size, viewSize) =>
  sharp(Buffer.from(svg), { density: (72 * size) / viewSize }).resize(size, size).png().toBuffer();
const wrap = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${body}</svg>`;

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

// ── Social share card (1200 × 630): logo, the promise in both languages, and
//    the mark drawn large and quiet on the right with its light glowing.
const OG_W = 1200;
const OG_H = 630;
const PAD = 88;
const text = (font, str, x, y, size, fill, extra = '') =>
  `<path d="${pathData(font, str, x, y, size)}" fill="${fill}"${extra}/>`;
const ogBeacon = (() => {
  const s = 6.4;
  const { cx, cy } = mark.light;
  const glow = `<radialGradient id="glow"><stop offset="0" stop-color="${colors.amber}" stop-opacity="0.45"/><stop offset="1" stop-color="${colors.amber}" stop-opacity="0"/></radialGradient>`;
  return `<defs>${glow}</defs><g transform="translate(${OG_W - 51 * s} 118) scale(${s})"><circle cx="${cx}" cy="${cy}" r="20" fill="url(#glow)"/>${markBody({ tile: null, line: colors.petrol })}</g>`;
})();
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">
  <rect width="${OG_W}" height="${OG_H}" fill="${colors.ink}"/>
  ${ogBeacon}
  <g transform="translate(${PAD} 76) scale(0.8)">${logoBody({ word: colors.paper })}</g>
  ${text(fraunces600, 'Verkoop uw verhuurde woning.', PAD, 318, 54, colors.paper)}
  ${text(fraunces600, 'Uw huurders blijven.', PAD, 386, 54, colors.amber)}
  ${text(fraunces400i, 'Sell your rented property. Your tenants stay.', PAD, 450, 30, colors.sand, ' fill-opacity="0.82"')}
  <rect x="${PAD}" y="520" width="${OG_W - PAD * 2}" height="1" fill="${colors.paper}" fill-opacity="0.16"/>
  ${text(fraunces400, 'Düsseldorf  ·  Deutschland & Nederland', PAD, 566, 24, colors.paper, ' fill-opacity="0.7"')}
</svg>`;

// ── Write
await mkdir(brandDir, { recursive: true });
for (const [name, svg] of Object.entries(files)) await writeFile(brandDir + name, svg);

const mark64 = wrap(64, markBody());
// Tabs and taskbars: the pixel-grid drawings at 16 and 32 (with a faint rim,
// since an .ico cannot follow the colour scheme), the full mark from 48 up.
const icoPngs = [
  { size: 16, buf: await raster(wrap(16, smallBody(favicon16, { rim: 0.22 })), 16, 16) },
  { size: 32, buf: await raster(wrap(32, smallBody(favicon32, { rim: 0.22 })), 32, 32) },
  { size: 48, buf: await raster(mark64, 48, 64) },
];
await writeFile(brandDir + 'favicon.ico', ico(icoPngs));
// iOS rounds the corners itself and fills transparency with black, so this one is square.
await writeFile(brandDir + 'apple-touch-icon.png', await raster(wrap(64, markBody({ square: true })), 180, 64));
await writeFile(brandDir + 'icon-192.png', await raster(mark64, 192, 64));
await writeFile(brandDir + 'icon-512.png', await raster(mark64, 512, 64));
await writeFile(brandDir + 'og-image.png', await sharp(Buffer.from(og)).png().toBuffer());

const count = Object.keys(files).length + 5;
console.log(`Brand kit written to brand/: ${count} files (logo ${LOGO_W}×64, wordmark ${FONT_SIZE} units).`);
