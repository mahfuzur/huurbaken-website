// The Huurbaken mark: one source of geometry for the brand kit
// (scripts/build-brand.mjs) and the inline logo (src/components/Logo.astro),
// so the two cannot drift apart.
//
// A gable roof over two walls joined by a beam (a house that is also an "H"),
// with the beacon light ("baken") standing clear above the ridge.

export const colors = {
  ink: '#0E2A2F',
  petrol: '#1F5C63',
  amber: '#E8A33D',
  brick: '#B5543B',
  sand: '#F5EFE4',
  paper: '#FFFDF8',
  stone: '#5B6B6E',
};

/**
 * Full mark on a 64 × 64 grid. Every stroke is 5 units. The light (8 units
 * across) stands one stroke width clear of the ridge, so it reads as a light
 * above the house rather than a hole in its gable.
 */
export const mark = {
  size: 64,
  radius: 15,
  stroke: 5,
  roof: 'M13 36.5 32 22.5 51 36.5',
  house: 'M20 32V53M44 32V53M20 42.5H44',
  light: { cx: 32, cy: 11, r: 4 },
};

/**
 * Small-size drawings for favicons, each on its own pixel grid (1 unit = 1 px at
 * its native size). Walls and beam are pixel-aligned rectangles so they stay
 * sharp; only the roof is antialiased.
 */
export const favicon16 = {
  size: 16,
  radius: 3.5,
  stroke: 2,
  roof: 'M2.5 8.3 8 4.8 13.5 8.3',
  house: 'M3 7.5h2V15H3zM11 7.5h2V15h-2zM5 10h6v2H5z',
  light: { x: 7, y: 1, w: 2, h: 2, rx: 0.75 },
};

export const favicon32 = {
  size: 32,
  radius: 7,
  stroke: 3,
  roof: 'M4.5 19.5 16 12 27.5 19.5',
  house: 'M7 16.5h3V29H7zM22 16.5h3V29h-3zM10 21h12v3H10z',
  light: { cx: 16, cy: 5.5, r: 2.5 },
};

const strokeAttrs = (color, width) =>
  `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;

/** SVG body (no <svg> wrapper) of the full mark. Pass tile: null for no background. */
export function markBody({ tile = colors.petrol, square = false, line = colors.paper, light = colors.amber } = {}) {
  const m = mark;
  const bg = tile ? `<rect width="${m.size}" height="${m.size}"${square ? '' : ` rx="${m.radius}"`} fill="${tile}"/>` : '';
  return (
    bg +
    `<path d="${m.roof}" ${strokeAttrs(line, m.stroke)}/>` +
    `<path d="${m.house}" ${strokeAttrs(line, m.stroke)}/>` +
    `<circle cx="${m.light.cx}" cy="${m.light.cy}" r="${m.light.r}" fill="${light}"/>`
  );
}

/**
 * SVG body of a small favicon drawing. `rim` adds a one-pixel light edge so the
 * tile stays visible on dark tab bars; `rimClass` lets favicon.svg switch it on
 * only in dark mode.
 */
export function smallBody(spec, { rim = 0, rimClass = '' } = {}) {
  const { size, radius, stroke, roof, house, light } = spec;
  const unit = size / 16;
  const half = unit / 2;
  const lightEl =
    'cx' in light
      ? `<circle cx="${light.cx}" cy="${light.cy}" r="${light.r}" fill="${colors.amber}"/>`
      : `<rect x="${light.x}" y="${light.y}" width="${light.w}" height="${light.h}" rx="${light.rx}" fill="${colors.amber}"/>`;
  const rimEl =
    rim || rimClass
      ? `<rect${rimClass ? ` class="${rimClass}"` : ''} x="${half}" y="${half}" width="${size - unit}" height="${size - unit}" rx="${radius - half}" fill="none" stroke="${colors.paper}" stroke-width="${unit}" stroke-opacity="${rim}"/>`
      : '';
  return (
    `<rect width="${size}" height="${size}" rx="${radius}" fill="${colors.petrol}"/>` +
    rimEl +
    `<path d="${roof}" ${strokeAttrs(colors.paper, stroke)}/>` +
    `<path d="${house}" fill="${colors.paper}"/>` +
    lightEl
  );
}
