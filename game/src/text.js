// Lays out and strokes words in the hand-built stroke font: one call draws a glowing arcade label
// anywhere, aligned left, centre or right, with `y` the cap line (the top of the letters).

import { GLYPH_ROWS, glyphStrokes, glyphWidth } from './glyphs.js';
import { neonStroke } from './palette.js';

const GAP = 1.5;

/** The width in pixels a string takes at cap height `size`. */
export function measureText(text, size, tracking = 1) {
  const unit = size / GLYPH_ROWS;
  let w = 0;
  for (const ch of text.toUpperCase()) w += (glyphWidth(ch) + GAP * tracking) * unit;
  return Math.max(0, w - GAP * tracking * unit);
}

/**
 * Draws `text` with its cap line at `y`.
 * Options: size (cap height px), color, align (left|center|right), weight (stroke px, else scaled
 * from size), alpha, tracking, halo (how far the glow spreads), slant (italic shear).
 */
export function drawText(ctx, text, options) {
  const { x, y, size, color, align = 'left', alpha = 1, tracking = 1, halo = 2.6, slant = 0 } = options;
  const weight = options.weight ?? Math.max(1.6, size * 0.12);
  const unit = size / GLYPH_ROWS;
  const chars = [...text.toUpperCase()];
  const total = measureText(text, size, tracking);
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;

  const path = (c) => {
    let pen = cursor;
    for (const ch of chars) {
      const strokes = glyphStrokes(ch);
      if (strokes) {
        for (const line of strokes) {
          for (let i = 0; i < line.length; i++) {
            const gx = pen + line[i][0] * unit - line[i][1] * unit * slant;
            const gy = y + line[i][1] * unit;
            if (i === 0) c.moveTo(gx, gy);
            else c.lineTo(gx, gy);
          }
        }
      }
      pen += (glyphWidth(ch) + GAP * tracking) * unit;
    }
  };
  neonStroke(ctx, path, color, weight, alpha, halo);
  return total;
}

/** A score-style fixed-width number: `digits` long, zero-padded, so the HUD never jitters. */
export function padScore(value, digits = 7) {
  const n = Math.max(0, Math.floor(value));
  return String(n).padStart(digits, '0');
}
