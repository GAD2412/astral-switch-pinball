// The attract-mode player: plunges with a seeded pull and flips a flipper when a ball falls into
// that flipper's hit zone, with seeded timing jitter. It drives the same input surface a person
// does (flip, plunger), so everything it achieves is ordinary play.

export function makeAutoplay(rng) {
  let pull = 0;
  let pullTarget = 0.7 + rng() * 0.3;
  return function inputs(session, dt) {
    const m = session.machine;
    const out = { left: false, right: false, plunge: false };
    for (const b of m.world.balls) {
      if (!b.active) continue;
      if (b.life === 'plunger' && m.ballOnPlunger()) out.plunge = true;
      if (b.y > 630 && b.y < 705 && b.vy > -200 && b.stillFor < 0.35) {
        const jitter = rng() * 30;
        if (b.x > 186 && b.x < 250 + jitter) out.left = true;
        if (b.x > 278 - jitter && b.x < 342) out.right = true;
      }
    }
    if (out.plunge) {
      pull += dt;
      out.plunge = pull < pullTarget;
      if (!out.plunge) {
        pull = 0;
        pullTarget = 0.7 + rng() * 0.3;
      }
    } else pull = 0;
    return out;
  };
}

/** Feed one step of autoplay input into a session. */
export function autoplayStep(session, bot, dt) {
  const inp = bot(session, dt);
  session.flip('left', inp.left);
  session.flip('right', inp.right);
  session.plunger(inp.plunge, dt);
  session.step(dt);
}
