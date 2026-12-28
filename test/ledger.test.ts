// An old checkpoint of VAULT must never rewind a contract. Box holds a numbered, chained record; VAULT's disk is only a copy of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ids } from '../vault/checkpoints.ts';
import { folder } from '../vault/folder.ts';
import { checkOf } from '../vault/share.ts';
import { Vault, type Files } from '../vault/vault.ts';

const H = 3600e3, DAY = 24 * H, T = Date.parse('2026-12-28T10:00+05:30'), PROOF = 'p'.repeat(43), sealed = Buffer.concat([Buffer.from('RE1'), Buffer.alloc(100, 7)]), picture = { w: 1, h: 1, rgb: 'AAAA' };
const terms = { tz: 'Asia/Kolkata', days: 3, missLimit: 1, proof: 'WITNESS' as const, target: 1, confirm: { mine: true, silly: true, nobodyElse: true, notIntimate: true } };
const tmp = (n: string) => mkdtempSync(join(tmpdir(), n + '-'));
function rig(root = tmp('vault'), boxDir = tmp('box'), t = T) {
  const net = { down: false, calls: 0 }, real = folder(boxDir), gate = <A extends unknown[], B>(f: (...a: A) => Promise<B>) => async (...a: A) => { net.calls++; if (net.down) throw new Error('box 503'); return f(...a); };
  const files: Files = { name: real.name, put: gate(real.put), get: gate(real.get), list: gate(real.list) }, clock = { t }, v = new Vault(root, files, null, () => clock.t);
  return { root, boxDir, net, clock, v, save: () => { const d = tmp('checkpoint'); cpSync(root, d, { recursive: true }); return d; }, V: () => existsSync(join(root, 'contracts', v.id, 'V')), names: () => readdirSync(boxDir).sort() };
}
type Rig = ReturnType<typeof rig>;
async function propose(g: Rig, change = {}) { const { id } = await g.v.draft(); await g.v.propose({ id, terms: { ...terms, ...change }, check: checkOf(PROOF), box: sealed.toString('base64url'), picture }); return id; }
async function active(g: Rig, change = {}) { const id = await propose(g, change); await g.v.accept(id, PROOF); g.clock.t = g.v.state.days[0].start + H; await g.v.tick(); return id; }
async function warned(g: Rig) { const id = await active(g); g.clock.t = g.v.state.days[0].end + H; await g.v.tick(); assert.equal(g.v.state.phase, 'FINAL_WARNING'); return id; }
/** A new VAULT on an old disk, with the same Box. */
const restore = (g: Rig, old: string) => rig(old, g.boxDir, g.clock.t);

test('every event is in Box before it counts, numbered and chained', async () => {
  const g = rig(), id = await active(g), recs = g.names().filter(n => /\.\d{6}\./.test(n)); assert.ok(recs.length >= 3); recs.forEach((n, i) => { assert.ok(n.startsWith(id + '.' + String(i + 1).padStart(6, '0') + '.')); assert.equal((JSON.parse(readFileSync(join(g.boxDir, n), 'utf8')) as { h: string }).h, n.split('.')[2]); });
  assert.equal(readFileSync(join(g.root, 'contracts', id, 'log.jsonl'), 'utf8'), recs.map(n => readFileSync(join(g.boxDir, n), 'utf8')).join(''));
  g.net.down = true; const n = g.v.state.proofs.length; await assert.rejects(g.v.prove('I ran'), /STORAGE_DOWN/); assert.equal(g.v.state.proofs.length, n);
});
test('waking and looking often does not fill Box with empty records', async () => { const g = rig(); await active(g); const n = g.names().length; for (let i = 0; i < 50; i++) { g.clock.t += 60e3; await g.v.tick(); } assert.equal(g.names().length, n); });

test('ROLLBACK: no old disk brings an ended contract back, whatever state it was saved in or how it ended', async () => {
  const saves: Record<string, (g: Rig) => Promise<string>> = { DRAFT: async g => (await g.v.draft()).id, AWAITING_WITNESS: propose, ACTIVE: active, FINAL_WARNING: warned, REVEALED: async g => { const id = await warned(g); g.clock.t += DAY; await g.v.open(id, PROOF); return id; } };
  for (const [state, make] of Object.entries(saves)) {
    const g = rig(), id = await make(g), old = g.save(); if (state === 'DRAFT') await g.v.propose({ id, terms, check: checkOf(PROOF), box: sealed.toString('base64url'), picture });
    assert.deepEqual(await g.v.quit(), { marked: true }); const b = restore(g, old); assert.ok(b.V(), state + ': the old disk does bring V back'); await b.v.tick(); assert.equal(b.v.state.phase, 'QUIT', state); assert.ok(!b.V(), state + ': V destroyed again'); await assert.rejects(b.v.open(id, PROOF), /ENDED/);
  }
  const d = rig(), did = await propose(d), dold = d.save(); await d.v.decline(did, PROOF); const db = restore(d, dold); await db.v.tick(); assert.equal(db.v.state.phase, 'DECLINED'); assert.ok(!db.V());
  const r = rig(), rid = await active(r), rold = r.save(); for (const day of [0, 1, 2]) { r.clock.t = r.v.state.days[day].start + 2 * H; await r.v.tick(); await r.v.prove('did it ' + day); await r.v.review(rid, PROOF, r.v.state.proofs.at(-1)!.id, true); } assert.equal(r.v.state.phase, 'RELEASED'); const rb = restore(r, rold); await rb.v.tick(); assert.equal(rb.v.state.phase, 'RELEASED'); assert.ok(!rb.V());
});
test('ROLLBACK: a witness approval, a miss and the 24 hour warning are not rewound', async () => {
  const a = rig(), id = await active(a); await a.v.prove('I ran'); const a0 = a.save(); await a.v.review(id, PROOF, a.v.state.proofs[0].id, true); const ab = restore(a, a0); await ab.v.tick(); assert.equal(ab.v.state.days[0].result, 'KEPT');
  const m = rig(); await active(m, { missLimit: 2 }); const m0 = m.save(); m.clock.t = m.v.state.days[0].end + H; await m.v.tick(); assert.equal(m.v.state.misses, 1); const mb = restore(m, m0); await mb.v.tick(); assert.equal(mb.v.state.misses, 1);
  const w = rig(), wid = await active(w), w0 = w.save(); w.clock.t = w.v.state.days[0].end + H; await w.v.tick(); const ends = w.v.state.warningEndsAt; w.clock.t += 5 * H; const wb = restore(w, w0); await wb.v.tick(); assert.equal(wb.v.state.warningEndsAt, ends, 'the 24 hours neither restart nor shrink'); await assert.rejects(wb.v.open(wid, PROOF), /TOO_EARLY/);
});
test('ROLLBACK: a disk from before the contract existed loses V, so the contract is ended and never opened', async () => {
  const g = rig(), first = await active(g); await g.v.quit(); const old = g.save(), id = await active(g); assert.notEqual(id, first); const b = restore(g, old); await b.v.tick(); assert.equal(b.v.id, id); assert.equal(b.v.state.phase, 'QUIT'); assert.ok(!b.V());
});
test('Box is asked again immediately before V is released', async () => {
  const g = rig(), id = await warned(g), old = g.save(), b = restore(g, old); await b.v.tick(); g.clock.t += DAY; b.clock.t = g.clock.t; await g.v.quit(); // ended elsewhere while b was already running
  await assert.rejects(b.v.open(id, PROOF), /ENDED/); assert.ok(!b.V());
});
test('Box down after a restore: nothing is revealed, nothing is missed, QUIT works', async () => {
  const g = rig(), id = await active(g), b = restore(g, g.save()); b.net.down = true; b.clock.t = g.v.state.days[2].end + 9 * DAY; await b.v.tick(); assert.equal(b.v.state.misses, 0); assert.equal(b.v.status().misses, 0, 'and none is shown'); await assert.rejects(b.v.open(id, PROOF), /STORAGE_DOWN|NOTHING/);
  assert.deepEqual(await b.v.quit(), { marked: false }); assert.ok(!b.V()); assert.equal(b.v.state.phase, 'QUIT'); assert.equal(b.v.view().endingPending, true); await assert.rejects(b.v.draft(), /ENDING_PENDING/);
  b.net.down = false; await b.v.tick(); assert.equal(b.v.view().endingPending, false); const c = restore(b, g.save()); await c.v.tick(); assert.equal(c.v.state.phase, 'QUIT', 'the ending is now in Box');
});
test('a day that Box was down for is excused, not missed', async () => {
  const g = rig(); await active(g); g.net.down = true; await assert.rejects(g.v.prove('I ran'), /STORAGE_DOWN/); g.clock.t = g.v.state.days[0].end + H; await g.v.tick(); g.net.down = false; g.clock.t += H; await g.v.tick(); assert.equal(g.v.state.days[0].result, 'EXCUSED'); assert.equal(g.v.state.misses, 0);
});
test('a chain that does not match closes everything except QUIT', async () => {
  for (const harm of [(d: string, n: string[]) => rmSync(join(d, n[1])), (d: string, n: string[]) => rmSync(join(d, n.at(-1)!)), (d: string, n: string[]) => renameSync(join(d, n[1]), join(d, n[1].replace(/[0-9a-f]{64}/, 'a'.repeat(64)))), (d: string, n: string[]) => writeFileSync(join(d, n.at(-1)!.replace(/(\d{6})\.[0-9a-f]{64}/, (_, x: string) => String(Number(x) + 1).padStart(6, '0') + '.' + 'b'.repeat(64))), '{"e":{"type":"quit","by":"owner","at":1},"h":"' + 'b'.repeat(64) + '"}\n')]) {
    const g = rig(), id = await warned(g); g.clock.t += DAY; harm(g.boxDir, g.names().filter(n => /\.\d{6}\./.test(n))); const b = restore(g, g.save()); await b.v.tick(); assert.ok(b.v.damaged); await assert.rejects(b.v.open(id, PROOF), /HISTORY_DAMAGED/); assert.ok(b.V()); assert.equal(b.v.status().phase, 'FINAL_WARNING');
    assert.deepEqual(await b.v.quit(), { marked: true }); assert.ok(!b.V()); const c = restore(b, g.save()); await c.v.tick(); assert.equal(c.v.state.phase, 'QUIT', 'the ending holds even with a broken chain'); assert.ok(!c.V()); assert.ok((await b.v.draft()).id !== id, 'and a new deal is possible');
  }
});
test('THE GAP, stated plainly: QUIT while Box is down, then a restore before the ending was written', async () => {
  const g = rig(), id = await active(g), old = g.save(); g.net.down = true; assert.deepEqual(await g.v.quit(), { marked: false }); const b = restore(g, old); await b.v.tick();
  assert.equal(b.v.state.phase, 'ACTIVE', 'nobody told Box, so the contract is running again'); assert.ok(b.V()); assert.deepEqual(await b.v.quit(), { marked: true }, 'QUIT once more closes it for good'); assert.equal(b.v.id, id);
});
test('a write that reached Box but whose answer was lost is adopted, not repeated', async () => {
  const g = rig(), id = await propose(g), real = folder(g.boxDir); let lose = true; const v = new Vault(g.root, { ...real, put: async (n, d) => { await real.put(n, d); if (lose) { lose = false; throw new Error('timeout'); } return n; } }, null, () => g.clock.t); await v.accept(id, PROOF).catch(() => {}); await v.tick(); assert.equal(v.state.phase, 'ACTIVE'); assert.ok(!v.damaged);
});
test('repairing a spoilt log from Box never erases an ending that Box has not been told about', async () => {
  const spoil = (g: ReturnType<typeof rig>, id: string) => { const f = join(g.root, 'contracts', id, 'log.jsonl'), t = readFileSync(f, 'utf8').split('\n'); t[1] = t[1].replace(/"at":\d/, '"at":9'); writeFileSync(f, t.join('\n')); };
  // QUIT while Box is down, the log is spoilt, VAULT restarts, and Box is still down
  const g = rig(), id = await active(g), old = g.save(); g.net.down = true; assert.deepEqual(await g.v.quit(), { marked: false }); spoil(g, id); const b = restore(g, g.save()); b.net.down = true; await b.v.tick();
  assert.equal(b.v.state.phase, 'QUIT'); assert.equal(b.v.view().endingPending, true); await assert.rejects(b.v.draft(), /ENDING_PENDING/, 'a new contract would leave Box thinking the old one runs');
  b.net.down = false; await b.v.tick(); assert.equal(b.v.id, id); assert.equal(b.v.state.phase, 'QUIT'); const c = restore(b, old); await c.v.tick(); assert.equal(c.v.state.phase, 'QUIT', 'Box knows now'); assert.ok(!c.V());
  // the spoilt log held more than Box does, so Box may not simply win
  const m = rig(), mid = await warned(m), all = m.names().filter(n => /\.\d{6}\./.test(n)); m.clock.t += DAY; spoil(m, mid); rmSync(join(m.boxDir, all.at(-1)!)); const d = restore(m, m.save()); await d.v.tick(); assert.ok(d.v.damaged); await assert.rejects(d.v.open(mid, PROOF), /HISTORY_DAMAGED|NOT_YOURS/); await assert.rejects(d.v.draft(), /HISTORY_DAMAGED/); await d.v.quit(); assert.equal(d.v.state.phase, 'QUIT'); assert.ok(!d.V());
  // a spoilt log with Box down must not have its V replaced by a new draft either
  const n = rig(), nid = await active(n); spoil(n, nid); const e = restore(n, n.save()); e.net.down = true; await assert.rejects(e.v.draft(), /STORAGE_DOWN/); e.net.down = false; await e.v.tick(); assert.equal(e.v.state.phase, 'ACTIVE'); assert.ok(e.V());
});
test('no VAULT checkpoint survives the start of a contract, and one made later is shown', async () => {
  const g = rig(); let kept = ['v1', 'v2'], stuck = false; const saves = { list: async () => [...kept], remove: async (id: string) => { if (!stuck) kept = kept.filter(x => x !== id); } }, v = new Vault(g.root, folder(g.boxDir), null, () => g.clock.t, saves);
  const { id } = await v.draft(), deal = { id, terms, check: checkOf(PROOF), box: sealed.toString('base64url'), picture }; stuck = true; await assert.rejects(v.propose(deal), /CHECKPOINTS_LEFT/); assert.equal(v.state.phase, 'NONE');
  stuck = false; await v.propose(deal); assert.deepEqual(kept, []); kept = ['v3']; await v.accept(id, PROOF); assert.deepEqual(kept, [], 'cleared again when the witness starts it');
  g.clock.t = v.state.days[0].start + H; await v.tick(); assert.equal(v.view().checkpoints, 0); kept = ['v4']; g.clock.t += 2 * 60e3; await v.tick(); assert.equal(v.view().checkpoints, 1); assert.deepEqual(kept, ['v4'], 'only a warning while it runs');
  saves.list = async () => { throw new Error('no answer'); }; g.clock.t += 2 * 60e3; await v.tick(); assert.equal(v.view().checkpoints, null, 'unknown is shown as unknown'); assert.deepEqual(await v.quit(), { marked: true });
});
test('checkpoints are named the way Fly accepts when deleting', () => { assert.deepEqual(ids('{"checkpoints":[{"id":"cp:abc:v7","local_id":"v7"}]}'), ['v7']); assert.throws(() => ids('{"error":1}')); });
