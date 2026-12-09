// The observatory palette and the drawing helpers every painter shares.

export const C = {
  night: '#060a18',
  lacquer: '#0c1330',
  lacquerHi: '#18245a',
  ink: '#22306b',
  brass: '#c9a45c',
  brassHi: '#f6dc9a',
  brassLo: '#6e4f1f',
  ivory: '#efe6cf',
  parchment: '#e9dcc0',
  solar: '#ffb547',
  lunar: '#9fd3ff',
  deep: '#b48cff',
  teal: '#54d7c5',
  rose: '#cb557a',
  ember: '#ff7a45',
  walnut: '#2a160c',
  walnutHi: '#5a3218',
};

export const ROUTE_COLOR = { solar: C.solar, lunar: C.lunar, deep: C.deep };

export const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';

export function font(size, weight = '600') {
  return `${weight} ${size}px ${SERIF}`;
}

/** Spaced capitals, the engraved-label look. */
export function spacedText(ctx, text, x, y, spacing = 2, align = 'center') {
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = `${spacing}px`;
    ctx.textAlign = align;
    ctx.fillText(text, x + (align === 'center' ? spacing / 2 : 0), y);
    ctx.letterSpacing = '0px';
    return;
  }
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Seeded random for static art, so every load paints the same sky. */
export function artRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function withAlpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function star(ctx, x, y, r, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 === 0 ? r : r * inner;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

export function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, withAlpha(color, 0.9 * alpha));
  g.addColorStop(0.35, withAlpha(color, 0.35 * alpha));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function strokePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}

/** A smooth path through the points (quadratic midpoints), for wire forms and ramps. */
export function smoothPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
}

export function brassGradient(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, C.brassLo);
  g.addColorStop(0.45, C.brassHi);
  g.addColorStop(0.55, C.brass);
  g.addColorStop(1, C.brassLo);
  return g;
}
