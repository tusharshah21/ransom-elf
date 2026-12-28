// Everything VAULT does. Decisions come from rules.ts; this file only carries them out.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Saves } from './checkpoints.ts';
import { newState, statusView, step, type Event, type State, type Terms } from './rules.ts';
import { checkOf, createShare, destroyShare, readShare } from './share.ts';
import { Store } from './store.ts';

/** Where ciphertext and the record of events live. `put` must refuse a name that exists: Box in production, a folder in tests and on a laptop. */
export interface Files { name: string; put(name: string, data: Uint8Array): Promise<string>; get(id: string): Promise<Uint8Array>; list(prefix: string): Promise<{ name: string; id: string }[]> }
/** Commit SHAs in a public repo between two instants. Throws if GitHub cannot be asked. */
export type Commits = (repo: string, from: number, to: number) => Promise<string[]>;
export interface Picture { w: number; h: number; rgb: string }
export class Refused extends Error { code: number; constructor(why: string, code = 409) { super(why); this.code = code; } }

const ENDED = ['RELEASED', 'QUIT', 'DECLINED'], MAX_BOX = 6e6;
type Loose<E> = E extends unknown ? Omit<E, 'at'> : never;

/** VAULT makes the tiny picture itself: whatever arrives is averaged down to 12 by 12 at most, and raw pixels are the only thing accepted. */
export function shrink(p: Picture): Picture {
  const ok = (n: number) => Number.isInteger(n) && n >= 1 && n <= 64;
  if (!p || typeof p !== 'object' || !ok(p.w) || !ok(p.h) || typeof p.rgb !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(p.rgb)) throw new Refused('BAD_PICTURE', 400);
  const src = Buffer.from(p.rgb, 'base64'); if (src.length !== p.w * p.h * 3) throw new Refused('BAD_PICTURE', 400);
  const w = Math.min(12, p.w), h = Math.min(12, p.h), out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    let sum = 0, n = 0;
    for (let j = Math.floor(y * p.h / h); j < Math.floor((y + 1) * p.h / h); j++) for (let i = Math.floor(x * p.w / w); i < Math.floor((x + 1) * p.w / w); i++) { sum += src[(j * p.w + i) * 3 + c]; n++; }
    out[(y * w + x) * 3 + c] = Math.round(sum / n);
  }
  return { w, h, rgb: out.toString('base64') };
}

/**
 * Box holds the record that counts: one file per event, named <contract>.<number>.<hash>.json, each hash covering the one before.
 * An event is written to Box first and to this disk second, so a disk restored from an old checkpoint is simply behind, and Box wins.
 * QUIT is the exception: V is destroyed at once, and the ending is written to Box as soon as Box answers.
 */
export class Vault {
  damaged = false; id = ''; #dir = ''; #store: Store | null = null; #asked = 0;
  /** True once this disk has been compared with Box and Box has answered since. Until then nothing new is decided. */
  #live = false; #searched = false; #line: Promise<unknown> = Promise.resolve();
  #root: string; #files: Files; #commits: Commits | null; #now: () => number;
  /** How many checkpoints Fly holds of this disk. Null means Fly did not say. */
  #saves: Saves | null; #saved: number | null = 0; #looked = 0;
  constructor(root: string, files: Files, commits: Commits | null = null, now = Date.now, saves: Saves | null = null) {
    this.#saves = saves;
    this.#root = join(root, 'contracts'); this.#files = files; this.#commits = commits; this.#now = now; mkdirSync(this.#root, { recursive: true });
    const last = readdirSync(this.#root).sort().at(-1); if (last) this.#load(last);
  }
  #load(id: string) {
    this.id = id; this.#dir = join(this.#root, id); this.damaged = this.#live = false; mkdirSync(this.#dir, { recursive: true });
    try { this.#store = new Store(this.#dir); } catch { renameSync(join(this.#dir, 'log.jsonl'), join(this.#dir, 'log.damaged')); this.#store = new Store(this.#dir); } // this copy is spoilt, so it is read again from Box
  }
  /** One thing at a time, in order. Only the destruction of V does not wait its turn. */
  #run<T>(f: () => Promise<T>) { const r = this.#line.then(f); this.#line = r.catch(() => {}); return r; }
  /** True when Box is only a folder on this machine. The page must say so. */
  get standIn() { return this.#files.name.startsWith('MOCK'); }
  #has(f: string) { return !!this.#dir && existsSync(join(this.#dir, f)); }
  /** V is gone but Box has not confirmed the ending yet. */
  get endingPending() { if (this.#unread && this.#has('V.destroyed')) return true; const p = this.#store?.state.phase ?? 'NONE'; return this.#has('V.destroyed') && !this.#has('ended') && p !== 'NONE' && !ENDED.includes(p); }
  /** This disk's log was spoilt and Box has not been read since. Until it has, nobody may assume there is no contract. */
  get #unread() { return !this.#store?.hashes.length && this.#has('log.damaged') && !this.#has('ended'); }
  get state(): Readonly<State> { const s = this.#store?.state ?? newState(); return (s.phase !== 'NONE' || this.#has('log.damaged')) && !ENDED.includes(s.phase) && this.#has('V.destroyed') ? { ...s, phase: 'QUIT', warningEndsAt: null } : s; }
  /** What ELF may know. Time is moved on in a copy, so reading writes nothing. While Box is silent, time does not move: no miss is shown that may never be recorded. */
  status() { const at = Math.max(this.#now(), this.state.lastAt); return statusView(this.#live && !this.damaged ? step(this.state, { type: 'tick', by: 'system', at }).state : this.state, at); }
  picture(): Picture | null { return this.#has('picture.json') ? JSON.parse(readFileSync(join(this.#dir, 'picture.json'), 'utf8')) as Picture : null; }

  // ---------- the record in Box ----------
  #boxFailed(): never { this.#live = false; if (this.#dir && !this.#has('box-down')) writeFileSync(join(this.#dir, 'box-down'), String(this.#now())); throw new Refused('STORAGE_DOWN', 503); }
  /** Safe to repeat: every name includes a hash of the contents, so a name that exists already holds the same thing. */
  async #put(name: string, data: Uint8Array) { try { return await this.#files.put(name, data); } catch { const old = await this.#files.list(name).catch(() => this.#boxFailed()); const same = old.find(f => f.name === name); return same ? same.id : this.#boxFailed(); } }
  async #append(e: Loose<Event>, at = this.#now()) { const w = this.#store!.next({ ...e, at } as Event); if (w.r.refused) throw new Refused(w.r.refused); await this.#put(this.id + '.' + String(w.n).padStart(6, '0') + '.' + w.h + '.json', Buffer.from(w.line)); this.#store!.commit(w.line); this.#clean(); }
  #clean() { if (ENDED.includes(this.state.phase)) { destroyShare(this.#dir); for (const f of ['picture.json', 'notes.json']) rmSync(join(this.#dir, f), { force: true }); } }
  /** Compares this disk with Box. If Box is ahead, Box wins. If they disagree, everything but QUIT stops. */
  async #sync() {
    if (!this.#searched) { // a restored disk may not even know about the newest contract
      const newest = (await this.#files.list('').catch(() => this.#boxFailed())).map(f => /^(\w+)\.\d{6}\./.exec(f.name)?.[1] ?? '').sort().at(-1) ?? ''; if (newest > this.id) this.#load(newest); this.#searched = true;
      for (const old of readdirSync(this.#root)) if (old !== this.id) destroyShare(join(this.#root, old));
    }
    if (!this.id) { this.#live = true; return; }
    const files = await this.#files.list(this.id + '.').catch(() => this.#boxFailed()), store = this.#store!;
    if (files.some(f => f.name === this.id + '.ended')) { destroyShare(this.#dir); writeFileSync(join(this.#dir, 'ended'), ''); this.#live = true; this.damaged = false; return; }
    const recs = files.map(f => ({ id: f.id, m: /\.(\d{6})\.([0-9a-f]{64})\.json$/.exec(f.name) })).filter(f => f.m).map(f => ({ id: f.id, n: Number(f.m![1]), h: f.m![2] })).sort((a, b) => a.n - b.n);
    const broken = (): never => { this.damaged = true; this.#live = false; throw new Refused('HISTORY_DAMAGED'); };
    // Box is written first, so it can never hold less than this disk did, spoilt or not. If it does, Box may not simply win: an ending could be what is missing.
    const had = this.#unread ? Math.max(1, readFileSync(join(this.#dir, 'log.damaged'), 'utf8').split('\n').filter(l => /"h":"[0-9a-f]{64}"\}$/.test(l)).length) : store.hashes.length;
    if (recs.length < had || recs.some((r, i) => r.n !== i + 1 || (store.hashes[i] ?? r.h) !== r.h)) broken();
    for (const r of recs.slice(store.hashes.length)) { const text = Buffer.from(await this.#files.get(r.id).catch(() => this.#boxFailed())).toString(); try { store.commit(text); } catch { broken(); } if (store.hashes.at(-1) !== r.h) broken(); }
    this.damaged = false; this.#live = true; this.#clean(); const p = store.state.phase;
    if (p !== 'NONE' && !ENDED.includes(p) && !this.#has('V')) { destroyShare(this.#dir); await this.#append({ type: 'quit', by: 'owner' }); } // QUIT was pressed while Box was silent, or V was lost in a restore
    if (this.#has('box-down')) { // ponytail: any failure excuses the whole day, even a short one. Add a threshold if that is ever abused.
      if (['ACTIVE', 'FINAL_WARNING'].includes(this.state.phase)) { await this.#append({ type: 'outage', by: 'system', on: true }, Math.max(store.state.lastAt, Number(readFileSync(join(this.#dir, 'box-down'), 'utf8')))); await this.#append({ type: 'outage', by: 'system', on: false }); }
      rmSync(join(this.#dir, 'box-down'), { force: true });
    }
  }
  async #count() { this.#looked = this.#now(); this.#saved = this.#saves ? await this.#saves.list().then(l => l.length, () => null) : 0; }
  /** Deletes every checkpoint, and refuses to go on unless Fly then lists none. */
  async #clear() { if (!this.#saves) return; try { for (const id of await this.#saves.list()) await this.#saves.remove(id); } catch { /* counted next */ } await this.#count(); if (this.#saved !== 0) throw new Refused('CHECKPOINTS_LEFT', 503); }
  async #send(e: Loose<Event>) { if (!this.#store) throw new Refused('NO_CONTRACT'); await this.#sync(); await this.#append(e); }

  /** Lets time pass. Records something only if something changed, or once every 6 hours as a sign of life. */
  tick() { return this.#run(async () => {
    if (this.#saves && this.#has('V') && this.#now() - this.#looked >= 60e3) await this.#count();
    try {
      if (!this.#live || this.endingPending) await this.#sync(); if (!this.#store || ['NONE', ...ENDED].includes(this.state.phase)) return;
      if (this.#commits && this.state.terms?.proof === 'GITHUB') await this.#askGitHub().catch(e => { if (!(e instanceof Refused) || e.code === 503) throw e; }); // the day was settled by the clock first, which is fine
      const s = this.state, now = this.#now(), t = step(s, { type: 'tick', by: 'system', at: now }).state; if (now - s.lastAt > 6 * 3600e3 || JSON.stringify({ ...t, lastAt: 0 }) !== JSON.stringify({ ...s, lastAt: 0 })) await this.#send({ type: 'tick', by: 'system' });
    } catch (e) { if (!(e instanceof Refused)) throw e; } // Box is silent or does not match: tried again on the next tick
  }); }
  async #askGitHub() {
    const now = this.#now(), s = this.state; if ((s.phase !== 'ACTIVE' && s.phase !== 'FINAL_WARNING') || now - this.#asked < 10 * 60e3) return; this.#asked = now;
    for (const [day, d] of s.days.entries()) {
      if (d.start > now || d.result === 'KEPT' || d.result === 'EXCUSED' || now > d.end + 47 * 3600e3) continue;
      let shas: string[]; try { shas = await this.#commits!(s.terms!.repo!, d.start, d.end); } catch { if (this.state.outageSince === null) await this.#send({ type: 'outage', by: 'system', on: true }); return; }
      if (this.state.outageSince !== null) await this.#send({ type: 'outage', by: 'system', on: false });
      if (shas.some(x => !Object.hasOwn(this.state.shas, x)) || (now >= d.end && d.checkedAt < d.end)) await this.#send({ type: 'commits', by: 'system', day, shas });
    }
  }

  // ---------- owner ----------
  /** Hands the owner's browser VAULT's half of a fresh key. */
  draft() { return this.#run(async () => {
    await this.#sync().catch(e => { if (!(e instanceof Refused)) throw e; });
    if (this.endingPending) throw new Refused('ENDING_PENDING'); const p = this.state.phase; if (this.damaged && p !== 'QUIT') throw new Refused('HISTORY_DAMAGED'); // only QUIT is left
    if (this.#unread) throw new Refused('STORAGE_DOWN', 503);
    if (!['NONE', 'REVEALED', ...ENDED].includes(p)) throw new Refused('ALREADY_STARTED');
    if (p === 'REVEALED') { destroyShare(this.#dir); await this.#sync(); } // the old share goes, and Box knows, before a new contract begins
    if (!this.#store || p !== 'NONE' || this.#has('V.destroyed')) this.#load(this.#now().toString(36).padStart(9, '0') + randomBytes(4).toString('hex'));
    return { id: this.id, V: Buffer.from(createShare(this.#dir)).toString('base64url') };
  }); }
  propose(p: { id: string; terms: Terms; check: string; box: string; picture: Picture }) { return this.#run(async () => {
    if (!this.#store || p.id !== this.id) throw new Refused('NO_DRAFT'); if (this.state.phase !== 'NONE') throw new Refused('ALREADY_STARTED');
    const box = Buffer.from(String(p.box), 'base64url'), picture = shrink(p.picture);
    if (box.length < 64 || box.length > MAX_BOX || box.subarray(0, 3).toString() !== 'RE1') throw new Refused('NOT_SEALED', 400);
    if (p.terms?.proof === 'GITHUB') { if (!/^[\w.-]{1,100}\/[\w.-]{1,100}$/.test(p.terms.repo ?? '')) throw new Refused('BAD_REPO', 400); const now = this.#now(); await this.#commits?.(p.terms.repo!, now - 864e5, now).catch(() => { throw new Refused('REPO_NOT_PUBLIC', 400); }); }
    await this.#sync(); if (p.id !== this.id) throw new Refused('NO_DRAFT'); await this.#clear();
    const file = await this.#put(this.id + '.sealed.' + createHash('sha256').update(box).digest('hex').slice(0, 16), box); writeFileSync(join(this.#dir, 'picture.json'), JSON.stringify(picture)); await this.#append({ type: 'propose', by: 'owner', terms: p.terms, seal: { id: this.id, check: p.check, file } });
  }); }
  /** Proof is a sentence, not a photo, so no picture of anything reaches VAULT. The sentence stays here; Box gets only its hash. */
  prove(text: string, day?: number) { return this.#run(async () => {
    const t = String(text).trim().slice(0, 200), on = day ?? this.status().day - 1; if (!t) throw new Refused('EMPTY', 400);
    const id = createHash('sha256').update(on + '|' + t.toLowerCase().replace(/\s+/g, ' ')).digest('hex'), notes = this.#notes(); notes[id] = t;
    await this.#send({ type: 'proof', by: 'owner', id, ...(day === undefined ? {} : { day }) }); writeFileSync(join(this.#dir, 'notes.json'), JSON.stringify(notes));
  }); }
  /** Destroys V before anything else is attempted, so nothing can stand in the way. Then tells Box. */
  async quit() {
    if (!this.#dir) return { marked: true }; destroyShare(this.#dir); const id = this.id;
    const told = this.#run(async () => {
      if (id !== this.id || (this.#store!.state.phase === 'NONE' && this.#live)) return { marked: true };
      try { await this.#sync(); return { marked: true }; }
      catch (e) { if (!(e instanceof Refused)) throw e; if (!this.damaged) return { marked: false }; try { await this.#put(id + '.ended', Buffer.from('ended')); writeFileSync(join(this.#dir, 'ended'), ''); return { marked: true }; } catch { return { marked: false }; } } // the chain is broken, so the ending gets a file of its own
    });
    let bell: NodeJS.Timeout; return Promise.race([told, new Promise<{ marked: boolean }>(r => { bell = setTimeout(r, 10e3, { marked: false }); })]).finally(() => clearTimeout(bell)); // V is gone already; do not keep the owner waiting for Box
  }
  #notes(): Record<string, string> { return this.#has('notes.json') ? JSON.parse(readFileSync(join(this.#dir, 'notes.json'), 'utf8')) as Record<string, string> : {}; }
  view() { const s = this.state, notes = this.#notes(); return { ...this.status(), id: this.id, endingPending: this.endingPending, boxSilent: !this.#live, damaged: this.damaged, checkpoints: this.#has('V') ? this.#saved : 0, terms: s.terms, results: s.days.map(d => d.result), dates: s.days.map(d => d.date), proofs: s.proofs.map(p => ({ id: p.id, day: p.day, ok: p.ok, text: notes[p.id] ?? '' })) }; }

  // ---------- witness: the proof is checked here and again by the rules ----------
  #witness(id: string, proof: string) { const check = checkOf(String(proof)); if (!this.id || id !== this.id || check !== this.state.seal?.check) throw new Refused('NOT_YOURS', 403); return check; }
  /** The witness's door is shut unless a contract needs one. It stays open for a week after the end, so their page can say so and delete W. */
  get wantsWitness() { const { phase, lastAt } = this.state; return phase !== 'NONE' && (!ENDED.includes(phase) || this.#now() < lastAt + 7 * 864e5); }
  witnessView(id: string, proof: string) { this.#witness(id, proof); return this.view(); }
  async #asWitness(id: string, proof: string, e: { type: 'accept' | 'decline' } | { type: 'review'; id: string; ok: boolean }) { const check = this.#witness(id, proof); return this.#run(async () => { await this.#sync(); if (this.state.phase === 'QUIT') throw new Refused('ENDED'); if (e.type === 'accept' && this.state.phase === 'AWAITING_WITNESS') await this.#clear(); await this.#append({ ...e, by: 'witness', check } as Loose<Event>); }); }
  accept(id: string, proof: string) { return this.#asWitness(id, proof, { type: 'accept' }); }
  decline(id: string, proof: string) { return this.#asWitness(id, proof, { type: 'decline' }); }
  review(id: string, proof: string, proofId: string, ok: boolean) { return this.#asWitness(id, proof, { type: 'review', id: proofId, ok: ok === true }); }
  /** The only path that lets go of V after a contract starts. Box is asked last of all, so an ending recorded anywhere stops it. */
  async open(id: string, proof: string) {
    const check = this.#witness(id, proof);
    return this.#run(async () => {
      await this.#sync(); const over = () => { if (ENDED.includes(this.state.phase)) throw new Refused('ENDED'); }; over();
      if (this.state.phase !== 'REVEALED') { const s = this.status(); if (s.phase !== 'FINAL_WARNING') throw new Refused('NOTHING_TO_SEE'); if (this.#now() < s.warningEndsAt!) throw new Refused('TOO_EARLY'); }
      const box = await this.#files.get(this.state.seal!.file).catch(() => this.#boxFailed());
      await this.#sync(); over(); if (this.state.phase !== 'REVEALED') await this.#append({ type: 'open', by: 'witness', check });
      return { V: Buffer.from(readShare(this.#dir)).toString('base64url'), box: Buffer.from(box).toString('base64url') };
    });
  }
}
