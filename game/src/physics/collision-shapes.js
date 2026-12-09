// Narrow-phase collision tests for a circular ball against the table's shapes.
// Every test answers the contact normal (pointing from the shape toward the ball's centre)
// and the penetration depth, or null when the ball does not touch the shape.

/** Closest point on segment AB to point P, with its parameter t in [0, 1]. */
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const len2 = abx * abx + aby * aby;
  let t = len2 > 0 ? ((px - ax) * abx + (py - ay) * aby) / len2 : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  return { x: ax + abx * t, y: ay + aby * t, t };
}

/**
 * Ball (centre x, y, radius r) against a capsule: segment AB thickened by `wallRadius`.
 * Returns { nx, ny, depth, cx, cy, t } or null.
 */
export function ballVsCapsule(x, y, r, ax, ay, bx, by, wallRadius) {
  const c = closestOnSegment(x, y, ax, ay, bx, by);
  const dx = x - c.x;
  const dy = y - c.y;
  const reach = r + wallRadius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return null;
  const d = Math.sqrt(d2);
  if (d < 1e-6) {
    // Centre exactly on the segment: push out along the segment's left normal.
    const lx = by - ay;
    const ly = ax - bx;
    const ll = Math.hypot(lx, ly) || 1;
    return { nx: lx / ll, ny: ly / ll, depth: reach, cx: c.x, cy: c.y, t: c.t };
  }
  return { nx: dx / d, ny: dy / d, depth: reach - d, cx: c.x, cy: c.y, t: c.t };
}

/**
 * Ball against a tapered capsule (a flipper): radius goes from r0 at A to r1 at B.
 * Uses the closest point on the axis, which is exact enough for the small taper of a flipper.
 */
export function ballVsTaperedCapsule(x, y, r, ax, ay, bx, by, r0, r1) {
  const c = closestOnSegment(x, y, ax, ay, bx, by);
  const wallRadius = r0 + (r1 - r0) * c.t;
  const dx = x - c.x;
  const dy = y - c.y;
  const reach = r + wallRadius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return null;
  const d = Math.sqrt(d2) || 1e-6;
  return { nx: dx / d, ny: dy / d, depth: reach - d, cx: c.x, cy: c.y, t: c.t };
}

/** Ball against a solid circle (bumper, post). */
export function ballVsCircle(x, y, r, cx, cy, cr) {
  const dx = x - cx;
  const dy = y - cy;
  const reach = r + cr;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return null;
  const d = Math.sqrt(d2) || 1e-6;
  return { nx: dx / d, ny: dy / d, depth: reach - d, cx: cx + (dx / d) * cr, cy: cy + (dy / d) * cr, t: 0 };
}

/** Which side of the directed line AB the point lies on: >0 left, <0 right (screen coordinates). */
export function sideOfLine(px, py, ax, ay, bx, by) {
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax);
}

/** True when the path P0→P1 crosses segment AB (proper crossing, end-inclusive on P1). */
export function pathCrossesSegment(p0x, p0y, p1x, p1y, ax, ay, bx, by) {
  const s0 = sideOfLine(p0x, p0y, ax, ay, bx, by);
  const s1 = sideOfLine(p1x, p1y, ax, ay, bx, by);
  if ((s0 > 0 && s1 > 0) || (s0 < 0 && s1 < 0) || s0 === s1) return false;
  const t0 = sideOfLine(ax, ay, p0x, p0y, p1x, p1y);
  const t1 = sideOfLine(bx, by, p0x, p0y, p1x, p1y);
  return !((t0 > 0 && t1 > 0) || (t0 < 0 && t1 < 0));
}
