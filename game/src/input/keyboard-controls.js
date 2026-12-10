// Keyboard state. Flipper and plunger keys are held states read each frame; menu keys arrive as
// presses. The game's keys never scroll the page or trigger browser shortcuts.

const LEFT = new Set(['KeyZ', 'ShiftLeft', 'ArrowLeft']);
const RIGHT = new Set(['KeyM', 'Slash', 'ShiftRight', 'ArrowRight']);
const PLUNGE = new Set(['Space', 'ArrowDown', 'Enter']);
const NUDGE_LEFT = new Set(['KeyX']);
const NUDGE_RIGHT = new Set(['Period']);
const CAPTURED = new Set([...LEFT, ...RIGHT, ...PLUNGE, ...NUDGE_LEFT, ...NUDGE_RIGHT, 'ArrowUp', 'Escape', 'KeyP', 'KeyS', 'KeyC', 'KeyH', 'Digit1', 'Digit2', 'Digit3']);

export class KeyboardControls {
  constructor(target = window) {
    this.down = new Set();
    this.presses = [];
    target.addEventListener('keydown', (e) => {
      if (CAPTURED.has(e.code)) e.preventDefault();
      if (!e.repeat) this.presses.push(e.code);
      this.down.add(e.code);
    });
    target.addEventListener('keyup', (e) => {
      if (CAPTURED.has(e.code)) e.preventDefault();
      this.down.delete(e.code);
    });
    target.addEventListener('blur', () => this.down.clear());
  }

  any(set) {
    for (const k of set) if (this.down.has(k)) return true;
    return false;
  }

  get left() {
    return this.any(LEFT);
  }

  get right() {
    return this.any(RIGHT);
  }

  get plunge() {
    return this.any(PLUNGE);
  }

  takePresses() {
    const p = this.presses;
    this.presses = [];
    return p;
  }

  static isNudgeLeft(code) {
    return NUDGE_LEFT.has(code);
  }

  static isNudgeRight(code) {
    return NUDGE_RIGHT.has(code);
  }
}
