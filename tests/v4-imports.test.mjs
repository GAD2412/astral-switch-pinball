// A module that uses another module's name without importing it only fails when that line runs
// (once: the compass order at the end of the finale). This reads every module and checks the names.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../game/src/', import.meta.url));
const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js'));
// Comments, strings and the text of template literals are not code; `...NAME` is a use of NAME.
const code = (f) => readFileSync(join(root, f), 'utf8')
  .replace(/\/\*[\s\S]*?\*\/|(?<![:\\])\/\/.*/g, ' ')
  .replace(/`(?:\\.|\$\{(?:[^{}]|\{[^{}]*\})*\}|[^`\\])*`/g, (t) => `(${[...t.matchAll(/\$\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map((m) => m[1]).join(';')})`)
  .replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, "''")
  .replace(/\.\.\./g, ' ');

test('every module imports or declares each shared name it uses', () => {
  const source = new Map(files.map((f) => [f, code(f)]));
  const shared = new Set([...source.values()].flatMap((s) => [...s.matchAll(/^(?:export )?(?:async )?(?:function|const|let|class) (\w+)/gm)].map((m) => m[1])));
  const missing = [];
  for (const [f, s] of source) {
    const own = new Set([...s.matchAll(/(?:function|const|let|var|class) (\w+)/g)].map((m) => m[1]));
    for (const m of s.matchAll(/(?:import|const|let) \{([^}]*)\}/g)) for (const n of m[1].split(',')) own.add(n.split(/ as |:/).pop().trim().split(/\s|=/)[0]);
    for (const m of s.matchAll(/(?:const|let|var) \[([^\]]*)\]/g)) for (const n of m[1].split(',')) own.add(n.trim());
    for (const m of s.matchAll(/import (\w+|\* as \w+) from/g)) own.add(m[1].split(' ').pop());
    for (const m of s.matchAll(/(?:\(([^()]*)\)|(\w+))\s*(?:=>|\{)/g)) for (const n of (m[1] ?? m[2] ?? '').split(',')) own.add(n.trim().split(/\s|=/)[0]);
    const body = s.replace(/(?:import|export) \{[^}]*\}[^;]*;/g, ' ');
    for (const name of shared) {
      if (own.has(name)) continue;
      // Not a property (x.NAME), not an object key (NAME:), not a method definition (NAME() {).
      if (new RegExp(`(?<![.\\w$])${name}(?![\\w$])(?!\\s*:)(?!\\([^)]*\\)\\s*\\{)`).test(body)) missing.push(`${f}: ${name}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('every effect the game calls exists on the effects layer', async () => {
  const { Effects } = await import('../game/src/render/ball-and-effects.js');
  const main = readFileSync(new URL('../game/src/main.js', import.meta.url), 'utf8');
  const called = new Set([...main.matchAll(/\beffects\.([a-zA-Z]+)\(/g)].map((m) => m[1]));
  assert.deepEqual([...called].filter((name) => typeof Effects.prototype[name] !== 'function'), []);
});
