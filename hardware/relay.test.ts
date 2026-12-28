import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LIMIT, relay } from './relay.ts';

const told = (code: string, x: object = {}) => ({ do: 'tell', code, demo: true, phase: 'ACTIVE', day: 1, days: 7, misses: 0, left: 5000, mood: 'idle', ...x });
function setup(film = false) {
  let t = 1e12; const r = relay(() => t), say = (o: unknown, who = 'page') => r(who, typeof o === 'string' ? o : JSON.stringify(o)) as { code: number; body: Record<string, unknown> };
  const code = say({ do: 'pair', demo: true, film }).body.code as string; return { say, code, later: (s: number) => { t += s * 1000; } };
}
test('a paired board reads what the page told, and time is taken off', () => {
  const { say, code, later } = setup(); assert.match(code, /^[B-Z2-9]{8}$/); assert.equal(say({ do: 'look', code }).code, 404, 'nothing told yet, so nothing is made up');
  assert.deepEqual(say(told(code)), { code: 200, body: { end: false, next: 300 } }); later(60);
  assert.deepEqual(say({ do: 'look', code }, 'board').body, { phase: 'ACTIVE', day: 1, days: 7, misses: 0, left: 4940, mood: 'idle', age: 60, next: 300 });
});
test('anything real, unknown, free or too long is refused', () => {
  const { say, code } = setup();
  for (const x of [{ demo: false }, { demo: 'true' }, { live: true }, { live: false }]) assert.equal(say(told(code, x)).code, 403);
  assert.equal(say({ do: 'pair' }).code, 403);
  for (const x of [{ note: 'hello' }, { phase: 'NONE' }, { phase: ['ACTIVE'] }, { mood: 'free text' }, { day: 1.5 }, { day: '1' }, { days: 31 }, { misses: -1 }, { left: 90001 }, { left: undefined }]) assert.equal(say(told(code, x)).code, 400, JSON.stringify(x));
  for (const x of ['', '[]', 'null', '7', '{', JSON.stringify(told(code)) + ' '.repeat(300)]) assert.equal(say(x, 'x' + x.length).code, 400);
  assert.equal(say({ do: 'look', code }).code, 404, 'none of it was kept');
});
test('the end flag reaches the page, lasts until the session is over, and does not leak into the next one', () => {
  const { say, code } = setup(); say(told(code)); assert.deepEqual(say({ do: 'end', code }, 'board').body, { ok: true });
  assert.equal(say(told(code)).body.end, true); assert.equal(say(told(code)).body.end, true, 'a lost answer does not lose the button'); assert.equal(say(told(code, { phase: 'QUIT', left: null })).body.end, false);
  assert.deepEqual(say({ do: 'end', code }, 'board').body, { ok: false }); assert.equal(say(told(code)).body.end, false);
});
test('quiet stays quiet', () => { const { say, code } = setup(); say(told(code, { mood: 'quiet' })); say(told(code, { mood: 'glare' })); assert.equal(say({ do: 'look', code }).body.mood, 'quiet'); });
test('filming speed ends after ten minutes', () => {
  const { say, code, later } = setup(true); assert.equal(say(told(code)).body.next, 5); later(599); assert.equal(say(told(code)).body.next, 5); later(1); assert.equal(say(told(code)).body.next, 300); assert.equal(say({ do: 'look', code }).body.next, 300);
});
test('codes expire', () => {
  const a = setup(); a.say(told(a.code)); a.later(720); assert.equal(a.say({ do: 'look', code: a.code }).code, 200); a.later(1); assert.equal(a.say({ do: 'look', code: a.code }).code, 404, 'the page has gone');
  const b = setup(); let min = 0; while (b.say(told(b.code)).code === 200) { b.later(300); min += 5; } assert.equal(min, 185, 'three hours at the longest');
});
test('floods and guesses are refused', () => {
  const a = setup(); let n = 0; while (a.say({ do: 'look', code: a.code }, 'one').code !== 429) n++; assert.equal(n, LIMIT.perMinute); a.later(60); assert.equal(a.say({ do: 'look', code: a.code }, 'one').code, 404);
  const b = setup(); b.say(told(b.code)); for (let i = 0; i < 10; i++) assert.equal(b.say({ do: 'look', code: 'BBBBBBB' + i }, 'guess').code, 404); assert.equal(b.say({ do: 'look', code: b.code }, 'guess').code, 429, 'even a right guess is too late'); assert.equal(b.say({ do: 'look', code: b.code }, 'board').code, 200);
  const c = setup(); for (let i = 0; i < 4; i++) assert.equal(c.say({ do: 'pair', demo: true }).code, 200); assert.equal(c.say({ do: 'pair', demo: true }).code, 429);
  let rooms = 5; for (let i = 0; i < 60; i++) if (c.say({ do: 'pair', demo: true }, 'p' + i).code === 200) rooms++; assert.equal(rooms, LIMIT.rooms);
});
test('it cannot reach VAULT or anything else', () => { const s = readFileSync(new URL(import.meta.url.replace(/relay\.test\.ts$/, 'relay.ts')), 'utf8'); assert.deepEqual([...s.matchAll(/^import .*from '(.*)'/gm)].map(m => m[0].startsWith('import type') ? 'type' : m[1]), ['node:crypto', 'type']); assert.doesNotMatch(s, /fetch|import\(|node:(net|http|fs|dns)/); });
