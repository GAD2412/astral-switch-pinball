// Every sound is synthesised with Web Audio at play time: no audio files. The context starts on
// the first key press (browsers require a gesture). Sounds are short, tuned to a D-dorian palette
// so chimes from different shots stack into chords rather than noise.

const SCALE = [146.83, 164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
const ROUTE_NOTE = { solar: 9, lunar: 11, deep: 7 };

export const MAX_VOICES = 32;

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = null;
    this.musicGain = null;
    this.noiseBuffer = null;
    this.lastPlayed = new Map();
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    const len = this.ctx.sampleRate * 0.5;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.55 : 0;
    return this.enabled;
  }

  /** Rate-limit a sound name so a burst of contacts does not stack into a roar. */
  ok(name, gap = 0.03) {
    if (!this.ctx || !this.enabled) return false;
    const now = this.ctx.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < gap) return false;
    this.lastPlayed.set(name, now);
    return true;
  }

  /** A hard voice cap: a pile-up of events never stacks more than MAX_VOICES sounds at once. */
  voice(node) {
    if ((this.live ?? 0) >= MAX_VOICES) return false;
    this.live = (this.live ?? 0) + 1;
    node.onended = () => (this.live -= 1);
    return true;
  }

  tone(freq, dur, { type = 'sine', vol = 0.3, attack = 0.004, when = 0, slide = 0, dest = this.master } = {}) {
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    if (!this.voice(o)) return;
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise(dur, { vol = 0.2, freq = 1200, q = 1, when = 0, type = 'bandpass' } = {}) {
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource();
    if (!this.voice(s)) return;
    s.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  note(i) {
    return SCALE[Math.max(0, Math.min(SCALE.length - 1, i))];
  }

  play(cue) {
    if (!this.ctx || !this.enabled) return;
    switch (cue.type) {
      case 'flipper':
        if (!this.ok('flipper' + cue.side, 0.05)) return;
        this.noise(0.05, { vol: 0.25, freq: 2400, q: 0.8 });
        this.tone(90, 0.08, { type: 'triangle', vol: 0.25, slide: 0.6 });
        break;
      case 'flipperHit':
        if (!this.ok('fhit', 0.06)) return;
        this.noise(0.04, { vol: Math.min(0.3, cue.speed / 6000), freq: 3200, q: 2 });
        break;
      case 'bumper':
        if (!this.ok('bumper', 0.04)) return;
        // Each planet has its own voice: Mars a hard copper clang, Jupiter a deep gong, Saturn a ringing bell.
        if (cue.id === 'mars') {
          this.tone(196, 0.18, { type: 'square', vol: 0.12, slide: 0.45 });
          this.noise(0.07, { vol: 0.3, freq: 1400, q: 2 });
        } else if (cue.id === 'jupiter') {
          this.tone(98, 0.4, { type: 'sine', vol: 0.32, slide: 0.7 });
          this.tone(146.83, 0.3, { type: 'triangle', vol: 0.1 });
          this.noise(0.09, { vol: 0.22, freq: 600, q: 1.2 });
        } else {
          this.tone(493.88, 0.6, { type: 'sine', vol: 0.14 });
          this.tone(740, 0.4, { type: 'sine', vol: 0.06, when: 0.01 });
          this.noise(0.05, { vol: 0.2, freq: 2400, q: 2 });
        }
        break;
      case 'kickback':
        this.noise(0.12, { vol: 0.4, freq: 300, q: 0.8 });
        this.tone(82, 0.35, { type: 'square', vol: 0.14, slide: 2.4 });
        break;
      case 'kickbackLit':
        [0, 4].forEach((k, i) => this.tone(this.note(k + 7), 0.3, { type: 'triangle', vol: 0.12, when: i * 0.08 }));
        break;
      case 'sling':
        if (!this.ok('sling', 0.05)) return;
        this.noise(0.07, { vol: 0.25, freq: 1600, q: 1 });
        this.tone(330, 0.08, { type: 'triangle', vol: 0.1 });
        break;
      case 'drop':
        this.noise(0.12, { vol: 0.3, freq: 500, q: 1, type: 'lowpass' });
        this.tone(this.note(8), 0.2, { type: 'triangle', vol: 0.14 });
        break;
      case 'bank':
        // The whole Comet bank down: a thump and a quick climb, bigger than one target.
        this.noise(0.25, { vol: 0.35, freq: 260, q: 0.8, type: 'lowpass' });
        [3, 7, 10, 15].forEach((k, i) => this.tone(this.note(k), 0.35, { type: 'triangle', vol: 0.13, when: i * 0.06 }));
        break;
      case 'standup':
        if (!this.ok('standup', 0.05)) return;
        this.noise(0.04, { vol: 0.2, freq: 2000, q: 3 });
        this.tone(this.note(10), 0.15, { type: 'sine', vol: 0.15 });
        break;
      case 'wrong':
        this.tone(160, 0.18, { type: 'sawtooth', vol: 0.06, slide: 0.8 });
        break;
      case 'spinner':
        for (let i = 0; i < Math.min(8, cue.spins); i++) this.noise(0.02, { vol: 0.14, freq: 4200, q: 4, when: i * 0.045 });
        break;
      case 'lane':
        this.tone(this.note(12), 0.25, { vol: 0.14 });
        break;
      case 'rampEnter':
        this.noise(0.5, { vol: 0.14, freq: 700, q: 0.6, type: 'lowpass' });
        break;
      case 'rail':
        if (!this.ok('rail', 0.05)) return;
        this.tone(cue.layer === 2 ? 1800 : 1200, 0.06, { type: 'triangle', vol: Math.min(0.07, cue.speed / 20000) });
        break;
      case 'clack':
        if (!this.ok('clack', 0.04)) return;
        this.noise(0.03, { vol: Math.min(0.3, cue.speed / 3000), freq: 3600, q: 5 });
        break;
      case 'latch':
        // One brass bolt drawn: the pitch climbs with each latch.
        this.noise(0.05, { vol: 0.3, freq: 900, q: 5 });
        this.tone(this.note(3 + cue.n * 3), 0.25, { type: 'triangle', vol: 0.14, when: 0.03 });
        break;
      case 'meridianCaught':
        this.noise(0.18, { vol: 0.35, freq: 320, q: 0.8, type: 'lowpass' });
        [7, 11, 14].forEach((k, i) => this.tone(this.note(k), 0.7, { vol: 0.12, when: 0.08 + i * 0.09 }));
        break;
      case 'meridianRelease':
        this.noise(0.4, { vol: 0.18, freq: 800, q: 0.6, type: 'lowpass' });
        this.tone(this.note(cue.route === 'surge' ? 5 : 12), 0.5, { type: 'triangle', vol: 0.14, slide: cue.route === 'surge' ? 2.2 : 0.7 });
        break;
      case 'switchTurn':
        for (let i = 0; i < 4; i++) this.noise(0.02, { vol: 0.18, freq: 2600, q: 6, when: i * 0.05 });
        this.tone(this.note(ROUTE_NOTE[cue.route]), 0.3, { type: 'triangle', vol: 0.12, when: 0.2 });
        break;
      case 'switchFire':
        this.noise(0.06, { vol: 0.35, freq: 700, q: 1.2 });
        this.tone(this.note(ROUTE_NOTE[cue.route] - 7), 0.2, { type: 'square', vol: 0.08, slide: 2 });
        break;
      case 'route': {
        const n = ROUTE_NOTE[cue.route];
        [0, 2, 4].forEach((k, i) => this.tone(this.note(n + k - 4), 0.6, { vol: 0.12, when: i * 0.07 }));
        break;
      }
      case 'shot': {
        // A combo climbs the scale: each link starts two steps higher and adds a note.
        const lv = Math.min(4, cue.level ?? 0);
        for (let i = 0; i <= 1 + lv; i++) this.tone(this.note(7 + lv * 2 + i * 2), 0.3, { type: 'triangle', vol: 0.12 - i * 0.012, when: i * 0.06 });
        break;
      }
      case 'lock':
        this.tone(110, 1.2, { type: 'sine', vol: 0.3 });
        this.tone(this.note(11), 1, { type: 'sine', vol: 0.12, when: 0.1 });
        break;
      case 'kickout':
        this.noise(0.1, { vol: 0.3, freq: 400, q: 1 });
        break;
      case 'node':
        this.tone(this.note(13), 0.5, { vol: 0.13 });
        this.tone(this.note(14), 0.6, { vol: 0.1, when: 0.08 });
        break;
      case 'jackpot':
        [0, 2, 4, 7, 9, 11, 14].forEach((k, i) => this.tone(this.note(k), 0.5, { type: 'triangle', vol: 0.14, when: i * 0.06 }));
        if (cue.tier === 'super') {
          this.tone(55, 1.6, { type: 'sawtooth', vol: 0.12, attack: 0.02 });
          [14, 11, 14, 16].forEach((k, i) => this.tone(this.note(k), 0.9, { vol: 0.12, when: 0.5 + i * 0.12 }));
        }
        break;
      case 'constellation':
        [0, 4, 7, 11].forEach((k) => this.tone(this.note(k), 2.2, { vol: 0.1, attack: 0.08 }));
        [7, 9, 11, 14].forEach((k, i) => this.tone(this.note(k), 0.8, { type: 'triangle', vol: 0.12, when: 0.3 + i * 0.1 }));
        break;
      case 'event':
        this.eventSound(cue.name);
        break;
      case 'launch':
        this.noise(0.18, { vol: 0.3 * (0.4 + cue.strength), freq: 500, q: 0.7 });
        break;
      case 'save':
        this.tone(this.note(9), 0.3, { vol: 0.14 });
        this.tone(this.note(13), 0.4, { vol: 0.14, when: 0.12 });
        break;
      case 'drain':
        this.tone(220, 0.9, { type: 'sawtooth', vol: 0.07, slide: 0.35 });
        break;
      case 'tilt':
      case 'warning':
        this.tone(110, 0.5, { type: 'square', vol: 0.12 });
        break;
      case 'nudge':
        this.noise(0.08, { vol: 0.25, freq: 180, q: 1, type: 'lowpass' });
        break;
      case 'gameOver':
        [7, 4, 2, 0].forEach((k, i) => this.tone(this.note(k), 0.8, { type: 'triangle', vol: 0.12, when: i * 0.25 }));
        break;
      default:
        break;
    }
  }

  /** The short lift under a celebration: a rising run into one held bell. Never stacks. */
  crescendo(tier) {
    if (!this.ctx || !this.enabled || !this.ok('crescendo', 1.2)) return;
    const root = tier === 'resonance' ? 4 : 2;
    [0, 2, 4, 7, 9].forEach((k, i) => this.tone(this.note(root + k), 0.3, { type: 'triangle', vol: 0.04 + i * 0.015, when: i * 0.09 }));
    this.tone(this.note(root + 11), 1.3, { vol: 0.12, when: 0.45, attack: 0.06 });
    this.noise(0.5, { vol: 0.05, freq: 6000, q: 0.7, when: 0.45, type: 'highpass' });
    if (tier !== 'resonance') this.tone(55, 1.4, { type: 'sine', vol: 0.22, when: 0.45, attack: 0.05 });
  }

  /** Events each have a motif: the Syzygy's three rising route notes, the multiball's twin bells, the eclipse's falling dark chord. */
  eventSound(name) {
    if (name === 'syzygy') {
      ['solar', 'lunar', 'deep'].forEach((r, i) => this.tone(this.note(ROUTE_NOTE[r] + 2), 1.2, { vol: 0.14, when: i * 0.16 }));
      this.tone(this.note(14), 1.6, { type: 'triangle', vol: 0.12, when: 0.5 });
    } else if (name === 'multiball') {
      for (let i = 0; i < 6; i++) this.tone(this.note(i % 2 ? 13 : 11), 0.5, { vol: 0.14, when: i * 0.12 });
      this.tone(73.4, 1.6, { type: 'sine', vol: 0.3 });
    } else if (name === 'eclipse') {
      [7, 4, 1].forEach((k, i) => this.tone(this.note(k), 1.6, { type: 'sawtooth', vol: 0.05, when: i * 0.18, attack: 0.1 }));
      this.tone(55, 2, { type: 'sine', vol: 0.35, slide: 0.8 });
    } else if (name === 'radiant') {
      [0, 4, 7, 9, 14].forEach((k, i) => this.tone(this.note(k), 0.9, { type: 'triangle', vol: 0.11, when: i * 0.07 }));
    } else if (name === 'finale' || name === 'finaleWon') {
      [0, 4, 7, 11, 14].forEach((k) => this.tone(this.note(k), 3, { vol: 0.09, attack: 0.3 }));
      this.tone(73.4, 3, { type: 'sine', vol: 0.3 });
    } else {
      [0, 4, 7].forEach((k, i) => this.tone(this.note(k + 2), 1.4, { type: 'sawtooth', vol: 0.05, when: i * 0.12, attack: 0.05 }));
      this.tone(73.4, 1.6, { type: 'sine', vol: 0.35 });
    }
  }

  /** A slow celestial pad: two detuned triangles a fifth apart, re-voiced every few seconds. */
  music(time) {
    if (!this.ctx || !this.enabled) return;
    const bar = Math.floor(time / 6);
    if (bar === this.lastBar) return;
    this.lastBar = bar;
    const roots = [0, 3, 5, 2];
    const r = roots[bar % roots.length];
    for (const [k, v] of [[r, 0.5], [r + 4, 0.35], [r + 7, 0.3]]) {
      this.tone(this.note(k) / 2, 6.4, { type: 'triangle', vol: v * 0.5, attack: 1.8, dest: this.musicGain });
    }
  }
}
