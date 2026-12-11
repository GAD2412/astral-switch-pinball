import test from 'node:test';
import assert from 'node:assert/strict';
import { gateTag, majorShotValue, shortScore, shotTags } from '../game/src/render/shot-values.js';
import { shotGuide } from '../game/src/rules/shot-guidance.js';
import { GameSession } from '../game/src/rules/game-session.js';

const IDS = [['leftOrbit', 'orbit'], ['orrery', 'orrery'], ['telescope', 'telescope'], ['rightOrbit', 'orbit']];

/** The tag's number must be the award the rules then pay for that very shot. */
test('each shot value equals what the shot actually adds, plain, repeated, in combo and radiant', () => {
  for (const radiant of [0, 10]) {
    const s = new GameSession({ seed: 3 });
    s.radiant = radiant;
    for (const [id, kind] of [...IDS, ...IDS, ['orrery', 'orrery'], ['orrery', 'orrery']]) {
      const want = majorShotValue(s, id);
      s.cues = [];
      s.onMajorShot(kind, id);
      assert.equal(s.cues.find((c) => c.type === 'shot').v, want, `${id} radiant ${radiant}`);
    }
  }
});

test('short scores never round a value into another one', () => {
  assert.deepEqual([15000, 12500, 750000, 1000000, 1500000].map(shortScore), ['15K', '12.5K', '750K', '1M', '1.5M']);
});

test('the gate tag follows the gate: drawing latches, open, surging, jackpot, shut', () => {
  const s = new GameSession({ seed: 3 });
  const tag = () => gateTag(s, shotGuide(s));
  assert.equal(tag().text, '0/3 TO OPEN');
  for (const id of ['orrery', 'telescope', 'leftOrbit']) s.meridian.onShot(id);
  assert.equal(tag().text, 'GATE OPEN');
  s.meridian.surge = 12;
  s.meridian.pot = 900000;
  assert.equal(tag().text, 'CHARGE ON A RAMP');
  s.meridian.charged = true;
  assert.deepEqual(tag(), { text: 'JACKPOT 900K', state: 'jackpot' });
  s.multiball = true;
  assert.equal(tag().text, 'SHUT');
  assert.equal(shotTags(s, shotGuide(s)).length, 5);
});
