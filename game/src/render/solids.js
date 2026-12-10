// Height on a flat picture. The table is painted from above and then projected from the player's
// end, so "up" is toward the far end: a solid is its foot, its side faces and its top `h` px up the
// table. Feet stay on the collision shapes, so what the ball touches is where it is drawn.

const TAU = Math.PI * 2;

/** A cylinder standing at (x, y): foot, wall and cap. `side` and `top` are any fill styles. */
export function post(ctx, x, y, r, h, side, top) {
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI);
  ctx.lineTo(x - r, y - h);
  ctx.lineTo(x + r, y - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.arc(x, y - h, r, 0, TAU);
  ctx.fill();
}

/** A prism on a convex footprint: every side face, then the lid. */
export function slab(ctx, pts, h, side, top) {
  ctx.fillStyle = side;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by - h);
    ctx.lineTo(ax, ay - h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = top;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - h) : ctx.moveTo(x, y - h)));
  ctx.closePath();
  ctx.fill();
}

/** The upright face of a straight wall from a to b, `h` tall. */
export function face(ctx, ax, ay, bx, by, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(bx, by - h);
  ctx.lineTo(ax, ay - h);
  ctx.closePath();
  ctx.fill();
}
