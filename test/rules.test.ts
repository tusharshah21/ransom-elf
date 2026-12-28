import test from 'node:test';
import assert from 'node:assert/strict';
import { dayStart, newState, replay, statusView, step, type Event, type State } from '../vault/rules.ts';

const H = 3600e3, IST = 'Asia/Kolkata';
const at = (iso: string) => Date.parse(iso);
const YES = { mine: true, silly: true, nobodyElse: true, notIntimate: true };
const terms = (o = {}) => ({ tz: IST, days: 7, missLimit: 3, proof: 'WITNESS' as const, target: 1, confirm: YES, ...o });

// The contract names the hash of the witness's proof of holding share W. Every witness event must match it.
const CHECK = 'c'.repeat(64), SEAL = { id: 'c1', check: CHECK, file: 'box-1' };
const fill = (e: Event) => ({ ...(e.by === 'witness' ? { check: CHECK } : e.type === 'propose' ? { seal: SEAL } : {}), ...e }) as Event;
type Bare<E> = E extends unknown ? Omit<E, 'check' | 'seal'> : never;
type Loose = Event | Bare<Event>;

// A tiny driver that keeps the event log, so every test can also prove that a restart changes nothing.
class Vault {
  s: State = newState(); log: Event[] = []; effects: string[] = [];
  do(raw: Loose) { const e = fill(raw as Event), r = step(this.s, e); if (!r.refused) { this.log.push(e); this.effects.push(...r.effects); } this.s = r.state; assert.deepEqual(replay(this.log), this.s, 'a restart must rebuild the same state'); return r; }
}
// Contract accepted 28 Dec 10:00 IST, so day 1 is 29 Dec.
function active(o = {}) { const v = new Vault(); v.do({ type: 'propose', by: 'owner', at: at('2026-12-28T10:00+05:30'), terms: terms(o) }); v.do({ type: 'accept', by: 'witness', at: at('2026-12-28T10:05+05:30') }); tick(v, v.s.days[0].start); return v; }
const end = (v: Vault, i: number) => v.s.days[i].end;
const tick = (v: Vault, t: number) => v.do({ type: 'tick', by: 'system', at: t });
const settle = (v: Vault, i: number) => tick(v, end(v, i) + 60e3);
const miss = (v: Vault, n: number) => { for (let i = 0; i < n; i++) settle(v, i); };

test('a contract needs all four confirmations and sane terms', () => {
  for (const bad of [{ confirm: { ...YES, nobodyElse: false } }, { days: 0 }, { days: 31 }, { days: 2.5 }, { missLimit: 8 }, { missLimit: 0 }, { tz: 'Mars/Base' }, { proof: 'VIBES' }, { target: 0 }, { target: NaN }]) {
    const r = step(newState(), { type: 'propose', by: 'owner', at: 0, seal: SEAL, terms: terms(bad) as never }); assert.ok(r.refused, JSON.stringify(bad)); assert.equal(r.state.phase, 'NONE');
  }
});
test('nothing starts until the witness accepts, then day 1 is the next whole local day', () => {
  const v = new Vault(); v.do({ type: 'propose', by: 'owner', at: at('2026-12-28T10:00+05:30'), terms: terms() });
  assert.equal(v.s.phase, 'AWAITING_WITNESS'); tick(v, at('2027-02-01T00:00Z')); assert.equal(v.s.phase, 'AWAITING_WITNESS'); assert.equal(v.s.days.length, 0);
  const a = active(); assert.equal(a.s.days.length, 7); assert.equal(a.s.days[0].date, '2026-12-29'); assert.equal(a.s.days[0].start, at('2026-12-29T00:00+05:30'));
});
test('a declining witness ends it', () => { const v = new Vault(); v.do({ type: 'propose', by: 'owner', at: 0, terms: terms() }); v.do({ type: 'decline', by: 'witness', at: 1 }); assert.equal(v.s.phase, 'DECLINED'); assert.ok(v.effects.includes('DESTROY_KEY')); });
test('actors cannot do each other\'s jobs, and the elf is not an actor', () => {
  const v = active(); const t = v.s.days[0].start + H; v.do({ type: 'proof', by: 'owner', at: t, id: 'a' });
  for (const e of [{ type: 'review', by: 'owner', at: t, id: 'a', ok: true }, { type: 'proof', by: 'witness', at: t, id: 'b' }, { type: 'quit', by: 'elf', at: t }, { type: 'release', by: 'elf', at: t }, { type: 'reveal', by: 'system', at: t }, { type: 'open', by: 'owner', at: t }, { type: 'constructor', by: 'owner', at: t }]) {
    const before = v.s, r = step(v.s, e as never); assert.ok(r.refused, JSON.stringify(e)); assert.deepEqual(r.state, before);
  }
});

test('approved proof keeps the day; seven kept days release the photo', () => {
  const v = active();
  for (let i = 0; i < 7; i++) { const t = v.s.days[i].start + 9 * H; v.do({ type: 'proof', by: 'owner', at: t, id: 'p' + i }); v.do({ type: 'review', by: 'witness', at: t + H, id: 'p' + i, ok: true }); assert.equal(v.s.days[i].result, 'KEPT'); settle(v, i); }
  assert.equal(v.s.phase, 'RELEASED'); assert.deepEqual(v.effects.filter(e => e === 'RETURN_PHOTO').length, 1);
});
test('midnight: the last millisecond is today, the next is tomorrow', () => {
  const v = active(); v.do({ type: 'proof', by: 'owner', at: end(v, 0) - 1, id: 'late' }); assert.equal(v.s.days[0].result, 'PENDING');
  v.do({ type: 'proof', by: 'owner', at: end(v, 0), id: 'next' }); assert.equal(v.s.days[1].result, 'PENDING');
});
test('silence is a miss only once the day is over', () => { const v = active(); tick(v, end(v, 0) - 1); assert.equal(v.s.days[0].result, 'OPEN'); settle(v, 0); assert.equal(v.s.days[0].result, 'MISSED'); });

test('time zones: the same instant is a different day', () => {
  assert.equal(dayStart('2027-01-01', 'Pacific/Kiritimati'), at('2026-12-31T10:00Z')); assert.equal(dayStart('2027-01-01', 'Pacific/Pago_Pago'), at('2027-01-01T11:00Z')); assert.equal(dayStart('2027-01-01', 'Asia/Kathmandu'), at('2026-12-31T18:15Z'));
});
test('clock changes: 23 and 25 hour days', () => {
  const len = (a: string, b: string, z: string) => (dayStart(b, z) - dayStart(a, z)) / H;
  assert.equal(len('2026-03-08', '2026-03-09', 'America/New_York'), 23); assert.equal(len('2026-11-01', '2026-11-02', 'America/New_York'), 25); assert.equal(len('2026-10-04', '2026-10-05', 'Australia/Lord_Howe'), 23.5);
});
test('clock changes at midnight itself: missing midnight, and a repeated hour that crosses it', () => {
  assert.equal(dayStart('2024-09-08', 'America/Santiago'), at('2024-09-08T04:00Z')); // 00:00 does not exist
  assert.equal(dayStart('2023-10-29', 'Atlantic/Azores') - dayStart('2023-10-28', 'Atlantic/Azores'), 24 * H);
  // Newfoundland used to go back at 00:01, so midnight really struck twice. The owner gets the second one.
  assert.equal(dayStart('2010-11-07', 'America/St_Johns'), at('2010-11-07T03:30Z'));
  // Beirut goes back from 00:00 to 23:00, so the owner gets the later midnight.
  assert.equal(dayStart('2023-10-29', 'Asia/Beirut') - dayStart('2023-10-28', 'Asia/Beirut'), 25 * H);
});
test('a contract across a clock change still has whole local days', () => {
  const v = new Vault(); v.do({ type: 'propose', by: 'owner', at: at('2026-03-06T12:00-05:00'), terms: terms({ tz: 'America/New_York', days: 3 }) }); v.do({ type: 'accept', by: 'witness', at: at('2026-03-06T12:01-05:00') });
  assert.deepEqual(v.s.days.map(d => [d.date, (d.end - d.start) / H]), [['2026-03-07', 24], ['2026-03-08', 23], ['2026-03-09', 24]]);
});
test('a server clock that jumps back cannot reopen or rewrite a day', () => {
  const v = active(); settle(v, 0); const seen = v.s.lastAt; v.do({ type: 'proof', by: 'owner', at: v.s.days[0].start, id: 'sneaky' });
  assert.equal(v.s.lastAt, seen); assert.equal(v.s.days[0].result, 'MISSED'); assert.equal(v.s.days[1].result, 'PENDING');
});
test('garbage time is refused', () => { const v = active(); for (const t of [NaN, Infinity, -1, '5']) assert.ok(step(v.s, { type: 'tick', by: 'system', at: t as number }).refused); });

test('duplicate proof counts once in the whole contract', () => {
  const v = active(); const t = v.s.days[0].start + H; v.do({ type: 'proof', by: 'owner', at: t, id: 'same' }); assert.equal(v.do({ type: 'proof', by: 'owner', at: t + 1, id: 'same' }).refused, 'DUPLICATE');
  v.do({ type: 'review', by: 'witness', at: t + 2, id: 'same', ok: true }); settle(v, 0); assert.equal(v.do({ type: 'proof', by: 'owner', at: v.s.days[1].start + H, id: 'same' }).refused, 'DUPLICATE');
  assert.equal(v.do({ type: 'review', by: 'witness', at: v.s.lastAt, id: 'same', ok: false }).refused, 'ALREADY_REVIEWED'); assert.equal(v.do({ type: 'review', by: 'witness', at: v.s.lastAt, id: 'ghost', ok: true }).refused, 'NO_SUCH_PROOF');
});
test('a rejected proof can be replaced before midnight, and rejection after midnight is a miss', () => {
  const v = active(); let t = v.s.days[0].start + H; v.do({ type: 'proof', by: 'owner', at: t, id: 'bad' }); v.do({ type: 'review', by: 'witness', at: t + 1, id: 'bad', ok: false }); assert.equal(v.s.days[0].result, 'OPEN');
  v.do({ type: 'proof', by: 'owner', at: t + 2, id: 'good' }); v.do({ type: 'review', by: 'witness', at: t + 3, id: 'good', ok: true }); assert.equal(v.s.days[0].result, 'KEPT');
  settle(v, 0); t = v.s.days[1].start + H; v.do({ type: 'proof', by: 'owner', at: t, id: 'x' }); settle(v, 1); assert.equal(v.s.days[1].result, 'PENDING'); v.do({ type: 'review', by: 'witness', at: v.s.lastAt + H, id: 'x', ok: false }); assert.equal(v.s.days[1].result, 'MISSED');
});
test('one rejection does not beat a second proof still waiting', () => {
  const v = active(); const t = v.s.days[0].start + H; v.do({ type: 'proof', by: 'owner', at: t, id: 'a' }); v.do({ type: 'proof', by: 'owner', at: t, id: 'b' }); settle(v, 0); v.do({ type: 'review', by: 'witness', at: v.s.lastAt + 1, id: 'a', ok: false }); assert.equal(v.s.days[0].result, 'PENDING');
});
test('witness silence is never a miss: the day is excused after 72 hours', () => {
  const v = active({ days: 1, missLimit: 1 }); v.do({ type: 'proof', by: 'owner', at: v.s.days[0].start + H, id: 'a' }); settle(v, 0); assert.equal(v.s.phase, 'ACTIVE');
  for (let h = 24; h <= 73; h += 24.5) tick(v, end(v, 0) + h * H); assert.equal(v.s.days[0].result, 'EXCUSED'); assert.equal(v.s.phase, 'RELEASED');
});

test('GITHUB: a miss needs a successful check after midnight; new commits keep the day', () => {
  const v = active({ proof: 'GITHUB', target: 2 }); v.do({ type: 'commits', by: 'system', at: end(v, 0) - H, day: 0, shas: ['a'] }); assert.equal(v.s.days[0].result, 'OPEN');
  settle(v, 0); assert.equal(v.s.days[0].result, 'PENDING'); v.do({ type: 'commits', by: 'system', at: end(v, 0) + H, day: 0, shas: ['a', 'a'] }); assert.equal(v.s.days[0].result, 'MISSED');
  v.do({ type: 'commits', by: 'system', at: end(v, 1) - H, day: 1, shas: ['a', 'b'] }); assert.equal(v.s.days[1].result, 'OPEN', 'yesterday\'s commit is spent'); v.do({ type: 'commits', by: 'system', at: end(v, 1) - H + 1, day: 1, shas: ['b', 'c'] }); assert.equal(v.s.days[1].result, 'KEPT');
});
test('GITHUB: no answer for 48 hours excuses the day, and future days cannot be claimed', () => {
  const v = active({ proof: 'GITHUB' }); assert.ok(v.do({ type: 'commits', by: 'system', at: v.s.days[0].start, day: 3, shas: ['z'] }).refused); settle(v, 0); tick(v, end(v, 0) + 24 * H); assert.equal(v.s.days[0].result, 'PENDING'); tick(v, end(v, 0) + 48 * H + 1); assert.equal(v.s.days[0].result, 'EXCUSED'); assert.equal(v.s.misses, 0);
});
test('GITHUB: late commits rescue a day that was wrongly missed, and the warning is lifted', () => {
  const v = active({ proof: 'GITHUB', missLimit: 1 }); settle(v, 0); v.do({ type: 'commits', by: 'system', at: end(v, 0) + H, day: 0, shas: [] }); assert.equal(v.s.phase, 'FINAL_WARNING'); v.do({ type: 'commits', by: 'system', at: end(v, 0) + 2 * H, day: 0, shas: ['pushed-late'] }); assert.equal(v.s.phase, 'ACTIVE'); assert.equal(v.s.misses, 0);
});

test('outage touching a day excuses it, even a short one', () => {
  const v = active(); v.do({ type: 'outage', by: 'system', at: v.s.days[0].start + 5 * H, on: true }); v.do({ type: 'outage', by: 'system', at: v.s.days[0].start + 5 * H + 60e3, on: false }); settle(v, 0); assert.equal(v.s.days[0].result, 'EXCUSED');
  settle(v, 1); assert.equal(v.s.days[1].result, 'MISSED', 'and only that day');
});
test('an outage still running at midnight never becomes a miss', () => { const v = active(); v.do({ type: 'outage', by: 'system', at: end(v, 0) - H, on: true }); for (let i = 0; i < 4; i++) settle(v, i); assert.equal(v.s.misses, 0); });
test('a miss comes from stored timestamps: when VAULT woke up makes no difference', () => {
  const results = [1, 5 * H, 6 * H + 1, 20 * H].map(late => { const v = active(); tick(v, end(v, 0) - H); tick(v, end(v, 0) + late); return v.s.days[0].result; });
  assert.deepEqual(results, ['MISSED', 'MISSED', 'MISSED', 'MISSED']);
});
test('a missed daily wake is an outage, not a miss', () => { const v = active(); tick(v, end(v, 0) - H); tick(v, end(v, 0) + 30 * H); assert.equal(v.s.days[0].result, 'EXCUSED'); });
test('late proof: if VAULT was unreachable and nobody noticed, the owner has 24 hours to say so and the witness decides', () => {
  const late = (v: Vault, dt: number, id = 'late') => v.do({ type: 'proof', by: 'owner', at: end(v, 0) + dt, id, day: 0 });
  const v = active({ missLimit: 1 }); settle(v, 0); assert.equal(v.s.phase, 'FINAL_WARNING'); assert.equal(late(v, 2 * H).refused, undefined); assert.equal(v.s.phase, 'ACTIVE'); assert.equal(v.s.days[0].result, 'PENDING');
  v.do({ type: 'review', by: 'witness', at: end(v, 0) + 3 * H, id: 'late', ok: true }); assert.equal(v.s.days[0].result, 'KEPT'); assert.equal(v.s.misses, 0);
  const w = active({ missLimit: 1 }); settle(w, 0); late(w, 2 * H); w.do({ type: 'review', by: 'witness', at: end(w, 0) + 3 * H, id: 'late', ok: false }); assert.equal(w.s.phase, 'FINAL_WARNING'); assert.equal(w.s.warningEndsAt, end(w, 0) + 27 * H, 'a full new warning');
  const x = active(); settle(x, 0); assert.equal(late(x, 24 * H).refused, 'TOO_LATE'); assert.equal(x.do({ type: 'proof', by: 'owner', at: end(x, 0) + H, id: 'f', day: 5 }).refused, 'NO_DAY'); for (const day of [-1, 1.5, 99, '0']) assert.ok(x.do({ type: 'proof', by: 'owner', at: x.s.lastAt, id: 'g', day: day as number }).refused);
});

test('SPLIT KEY: every witness act needs proof of holding W, and a contract without a seal cannot exist', () => {
  for (const seal of [undefined, {}, { id: 'c1', check: 'short', file: 'f' }, { id: '', check: CHECK, file: 'f' }, { id: 'c1', check: CHECK, file: '' }]) assert.equal(step(newState(), { type: 'propose', by: 'owner', at: 0, terms: terms(), seal } as never).refused, 'NOT_SEALED');
  const v = new Vault(); v.do({ type: 'propose', by: 'owner', at: 0, terms: terms() });
  for (const check of [undefined, '', 'd'.repeat(64), CHECK.toUpperCase()]) for (const type of ['accept', 'decline'] as const) assert.equal(step(v.s, { type, by: 'witness', at: 1, check } as never).refused, 'WRONG_SHARE');
  assert.equal(v.s.phase, 'AWAITING_WITNESS');
  const w = active(); miss(w, 3); tick(w, w.s.warningEndsAt!); assert.equal(step(w.s, { type: 'open', by: 'witness', at: w.s.lastAt, check: 'd'.repeat(64) }).refused, 'WRONG_SHARE'); assert.ok(!JSON.stringify(statusView(w.s)).includes(CHECK));
});
test('a release also destroys V, so a kept promise can never be undone', () => { const v = active(); tick(v, end(v, 6) + 1000 * H); assert.equal(v.s.phase, 'RELEASED'); assert.deepEqual(v.effects.slice(-2), ['RETURN_PHOTO', 'DESTROY_KEY']); });
test('VAULT dead for the whole contract: everything is excused and the photo goes home', () => { const v = active(); tick(v, end(v, 6) + 1000 * H); assert.equal(v.s.misses, 0); assert.equal(v.s.phase, 'RELEASED'); });

test('the limit starts a 24 hour warning, and a timer alone never reveals', () => {
  const v = active(); miss(v, 2); assert.equal(v.s.phase, 'ACTIVE'); settle(v, 2); assert.equal(v.s.phase, 'FINAL_WARNING'); assert.equal(v.s.warningEndsAt, v.s.lastAt + 24 * H); assert.ok(v.effects.includes('WARN_BOTH'));
  assert.equal(v.do({ type: 'open', by: 'witness', at: v.s.warningEndsAt! - 1 }).refused, 'TOO_EARLY'); tick(v, v.s.warningEndsAt! + H); assert.equal(v.s.phase, 'FINAL_WARNING');
  v.do({ type: 'open', by: 'witness', at: v.s.lastAt + 1 }); assert.equal(v.s.phase, 'REVEALED'); assert.ok(v.effects.includes('SHOW_WITNESS'));
});
test('a witness who never comes reveals nothing: after 7 days the photo goes home', () => {
  const v = active(); miss(v, 3); const w = v.s.warningEndsAt!; tick(v, w - H); for (let d = 1; d <= 7; d++) tick(v, w + d * 24 * H - H); assert.equal(v.s.phase, 'FINAL_WARNING'); tick(v, w + 7 * 24 * H); assert.equal(v.s.phase, 'RELEASED'); assert.ok(!v.effects.includes('SHOW_WITNESS'));
});
test('an outage during the warning restarts all 24 hours', () => {
  const v = active(); miss(v, 3); const t = v.s.lastAt + 23 * H; v.do({ type: 'outage', by: 'system', at: t, on: true }); assert.equal(v.do({ type: 'open', by: 'witness', at: t + 5 * H }).refused, 'OUTAGE'); v.do({ type: 'outage', by: 'system', at: t + 6 * H, on: false }); assert.equal(v.s.warningEndsAt, t + 30 * H); assert.equal(v.do({ type: 'open', by: 'witness', at: t + 7 * H }).refused, 'TOO_EARLY');
});
test('silence from VAULT during the warning also restarts it', () => { const v = active(); miss(v, 3); const t = v.s.lastAt + 40 * H; assert.equal(v.do({ type: 'open', by: 'witness', at: t }).refused, 'TOO_EARLY'); assert.equal(v.s.phase, 'FINAL_WARNING'); tick(v, t + 1); assert.equal(v.s.warningEndsAt, t + 1 + 24 * H); });
test('days after the warning starts do not add misses', () => { const v = active(); miss(v, 3); settle(v, 3); settle(v, 4); assert.equal(v.s.misses, 3); });

test('QUIT works in every state, always destroys the key, and nothing can follow it', () => {
  const make: Record<string, () => Vault> = {
    NONE: () => new Vault(), AWAITING_WITNESS: () => { const v = new Vault(); v.do({ type: 'propose', by: 'owner', at: 5, terms: terms() }); return v; }, DECLINED: () => { const v = make.AWAITING_WITNESS(); v.do({ type: 'decline', by: 'witness', at: 6 }); return v; }, ACTIVE: () => active(),
    FINAL_WARNING: () => { const v = active(); miss(v, 3); return v; }, REVEALED: () => { const v = make.FINAL_WARNING(); tick(v, v.s.warningEndsAt! - H); v.do({ type: 'open', by: 'witness', at: v.s.warningEndsAt! }); return v; },
    RELEASED: () => { const v = active({ days: 1, missLimit: 1 }); const t = v.s.days[0].start; v.do({ type: 'proof', by: 'owner', at: t, id: 'a' }); v.do({ type: 'review', by: 'witness', at: t, id: 'a', ok: true }); settle(v, 0); return v; },
  };
  for (const [phase, f] of Object.entries(make)) {
    for (const outage of [false, true]) {
      const v = f(); assert.equal(v.s.phase, phase); if (outage) v.do({ type: 'outage', by: 'system', at: v.s.lastAt + 1, on: true }); v.effects = [];
      const r = v.do({ type: 'quit', by: 'owner', at: v.s.lastAt + 1 }); assert.equal(v.s.phase, 'QUIT', phase); assert.deepEqual(r.effects, ['DESTROY_KEY'], phase);
      const again = v.do({ type: 'quit', by: 'owner', at: v.s.lastAt }); assert.deepEqual(again.effects, ['DESTROY_KEY'], 'safe to press twice'); tick(v, v.s.lastAt + 999 * H); assert.equal(v.s.phase, 'QUIT'); assert.ok(v.do({ type: 'propose', by: 'owner', at: v.s.lastAt, terms: terms() }).refused);
    }
  }
});
test('quit beats a deadline that falls in the same instant', () => { const v = active(); miss(v, 2); const r = v.do({ type: 'quit', by: 'owner', at: end(v, 2) + 1 }); assert.deepEqual(r.effects, ['DESTROY_KEY']); assert.equal(v.s.phase, 'QUIT'); });

test('the status ELF can read holds eight facts and no secrets', () => {
  const v = active(); v.do({ type: 'proof', by: 'owner', at: v.s.days[0].start + H, id: 'private-hash' }); const s = statusView(v.s);
  assert.deepEqual(Object.keys(s).sort(), ['day', 'days', 'daysLeft', 'deadlineAt', 'missLimit', 'misses', 'phase', 'warningEndsAt']); assert.ok(!JSON.stringify(s).includes('private-hash')); assert.equal(s.day, 1); assert.equal(s.daysLeft, 7);
});
test('step never mutates its input', () => { const v = active(); const frozen = JSON.stringify(v.s); step(v.s, { type: 'tick', by: 'system', at: end(v, 5) }); step(v.s, { type: 'proof', by: 'owner', at: v.s.days[0].start, id: 'q' }); assert.equal(JSON.stringify(v.s), frozen); });

test('2,000 random contracts: no miss without cause, no reveal without three locks', () => {
  let r = 7; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)], ends: Record<string, number> = {};
  for (let n = 0; n < 2000; n++) {
    const missLimit = 1 + Math.floor(rnd() * 3), proof = pick(['GITHUB', 'WITNESS'] as const); let s = newState(), t = at('2026-10-20T00:00Z') + rnd() * 30 * 24 * H; const log: Event[] = [], fx: string[] = []; let warnedAt = 0;
    const go = (raw: Loose) => { const e = fill(raw as Event); const q = step(s, e); if (q.refused) { assert.deepEqual(q.state, s); return; } log.push(e); if (s.phase !== 'FINAL_WARNING' && q.state.phase === 'FINAL_WARNING') warnedAt = q.state.lastAt; if (q.state.phase === 'REVEALED' && s.phase !== 'REVEALED') { assert.equal(e.type, 'open'); assert.equal(e.by, 'witness'); assert.ok(q.state.misses >= missLimit); assert.ok(q.state.lastAt - warnedAt >= 24 * H); assert.ok(!q.state.outageSince); } s = q.state; fx.push(...q.effects); };
    go({ type: 'propose', by: 'owner', at: t, terms: terms({ tz: pick(['Asia/Kolkata', 'America/New_York', 'Asia/Beirut', 'Australia/Lord_Howe']), days: 5, missLimit, proof }) }); go({ type: 'accept', by: 'witness', at: t });
    for (let k = 0; k < 60; k++) {
      t += rnd() * pick([1, 8, 26, 50]) * H; const id = 'i' + Math.floor(rnd() * 12);
      go(pick<() => Loose>([() => ({ type: 'tick', by: 'system', at: t }), () => ({ type: 'proof', by: 'owner', at: t, id }), () => ({ type: 'review', by: 'witness', at: t, id, ok: rnd() < 0.5 }), () => ({ type: 'commits', by: 'system', at: t, day: Math.floor(rnd() * 5), shas: rnd() < 0.5 ? [id] : [] }), () => ({ type: 'outage', by: 'system', at: t, on: rnd() < 0.4 }), () => ({ type: 'open', by: 'witness', at: t }), () => ({ type: 'tick', by: 'system', at: t - 40 * H })])());
    }
    assert.deepEqual(replay(log), s); assert.equal(s.misses, s.days.filter(d => d.result === 'MISSED').length); assert.ok(!(fx.includes('SHOW_WITNESS') && fx.includes('RETURN_PHOTO'))); ends[s.phase] = (ends[s.phase] ?? 0) + 1;
  }
  for (const p of ['REVEALED', 'RELEASED', 'FINAL_WARNING']) assert.ok(ends[p] > 20, 'the random walk must actually reach ' + p + ': ' + JSON.stringify(ends));
});
