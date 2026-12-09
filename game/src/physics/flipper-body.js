// A flipper: a tapered capsule turning about its pivot, driven like a solenoid.
// Its angle is local: 0 points straight across the table toward the drain gap, positive
// angles turn the tip down. `dir` is +1 for the left flipper (tip toward +x) and -1 for the right.
// The body is kinematic (infinite mass): the ball takes the flipper's surface velocity at the
// contact point, ω × r, which is what lets a late or early flip send the ball to different shots.

export const FLIPPER_STROKE = {
  /** Angular speed at full stroke, rad/s (about 30 ms from rest to up). */
  upSpeed: 30,
  /** Angular speed falling back, rad/s. */
  downSpeed: 17,
  /** Angular acceleration of the coil, rad/s². */
  accel: 2600,
};

export class FlipperBody {
  constructor({ id, pivotX, pivotY, length, baseRadius, tipRadius, restAngle, upAngle, dir }) {
    this.id = id;
    this.px = pivotX;
    this.py = pivotY;
    this.length = length;
    this.r0 = baseRadius;
    this.r1 = tipRadius;
    this.rest = restAngle;
    this.up = upAngle;
    this.dir = dir;
    this.angle = restAngle;
    this.omega = 0;
    this.pressed = false;
    /** Seconds the button has been held, for the HUD's cradle hint and the stroke sound. */
    this.heldFor = 0;
  }

  reset() {
    this.angle = this.rest;
    this.omega = 0;
    this.pressed = false;
  }

  /** Tip position for the current angle. */
  tip() {
    return {
      x: this.px + this.dir * Math.cos(this.angle) * this.length,
      y: this.py + Math.sin(this.angle) * this.length,
    };
  }

  /** Advance the coil one physics step. Returns true on the step the stroke reaches the stop. */
  step(dt) {
    this.heldFor = this.pressed ? this.heldFor + dt : 0;
    const target = this.pressed ? this.up : this.rest;
    const sign = Math.sign(target - this.angle);
    if (sign === 0) {
      this.omega = 0;
      return false;
    }
    const maxSpeed = this.pressed ? FLIPPER_STROKE.upSpeed : FLIPPER_STROKE.downSpeed;
    this.omega += sign * FLIPPER_STROKE.accel * dt;
    if (Math.abs(this.omega) > maxSpeed) this.omega = sign * maxSpeed;
    if (Math.sign(this.omega) !== sign) this.omega = sign * FLIPPER_STROKE.accel * dt;
    const next = this.angle + this.omega * dt;
    if ((sign < 0 && next <= target) || (sign > 0 && next >= target)) {
      this.angle = target;
      this.omega = 0;
      return this.pressed;
    }
    this.angle = next;
    return false;
  }

  /** World-space velocity of the flipper surface at point (x, y). */
  surfaceVelocity(x, y) {
    // Position p(θ) = pivot + s·(dir·cosθ, sinθ); dp/dt = s·(−dir·sinθ, cosθ)·ω.
    const s = Math.hypot(x - this.px, y - this.py);
    return {
      vx: -this.dir * Math.sin(this.angle) * s * this.omega,
      vy: Math.cos(this.angle) * s * this.omega,
    };
  }
}
