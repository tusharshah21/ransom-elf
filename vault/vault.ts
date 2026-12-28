// Everything VAULT does. Decisions come from rules.ts; this file only carries them out.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { newState, statusView, step, type Event, type State, type Terms } from './rules.ts';
import { checkOf, createShare, destroyShare, readShare } from './share.ts';
import { Store } from './store.ts';

/** Where ciphertext lives: Box in production, a folder in tests and on a laptop. */
export interface Files { name: string; put(name: string, data: Uint8Array): Promise<string>; get(id: string): Promise<Uint8Array>; has(name: string): Promise<boolean> }
/** Commit SHAs pushed to a repo between two instants. Throws if GitHub cannot be asked. */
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

export class Vault {
  damaged = false; id = ''; #dir = ''; #store: Store | null = null; #busy = false; #asked = 0;
  #root: string; #files: Files; #commits: Commits | null; #now: () => number;
  constructor(root: string, files: Files, commits: Commits | null = null, now = Date.now) {
    this.#root = join(root, 'contracts'); this.#files = files; this.#commits = commits; this.#now = now; mkdirSync(this.#root, { recursive: true });
    const last = readdirSync(this.#root).sort().at(-1); if (last) this.#load(last);
  }
  #load(id: string) { this.id = id; this.#dir = join(this.#root, id); this.#store = null; this.damaged = false; try { this.#store = new Store(this.#dir); } catch { this.damaged = true; return; } this.#clean(); }
  /** True when Box is only a folder on this machine. The page must say so. */
  get standIn() { return this.#files.name.startsWith('MOCK'); }
  get state(): Readonly<State> { return this.#store?.state ?? newState(); }
  /** What ELF may know. Time is moved on in a copy, so a VAULT that has just woken answers correctly and reading still writes nothing. */
  status() { const at = Math.max(this.#now(), this.state.lastAt); return statusView(step(this.state, { type: 'tick', by: 'system', at }).state, at); }
  picture(): Picture | null { const f = join(this.#dir, 'picture.json'); return this.#dir && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as Picture : null; }

  #send(e: Loose<Event>) { if (!this.#store) throw new Refused('NO_CONTRACT'); const r = this.#store.send({ ...e, at: this.#now() } as Event); this.#clean(); if (r.refused) throw new Refused(r.refused); }
  /** Runs after every event and on every start, so a crash between the decision and the deed is repaired. */
  #clean() { if (ENDED.includes(this.state.phase)) { destroyShare(this.#dir); for (const f of ['picture.json', 'notes.json']) rmSync(join(this.#dir, f), { force: true }); } }
  /** A mark kept outside this machine. A disk restored from an old checkpoint finds it and ends the contract again. */
  async #mark() { const f = join(this.#dir, 'marked'); if (!existsSync(join(this.#dir, 'V.destroyed')) || existsSync(f)) return; await this.#files.put(this.id + '.ended', Buffer.from('ended')); writeFileSync(f, ''); }
  async #stillOn() { if (await this.#files.has(this.id + '.ended').catch(() => { throw new Refused('STORAGE_DOWN', 503); })) { destroyShare(this.#dir); this.#send({ type: 'quit', by: 'owner' }); throw new Refused('ENDED'); } }

  async tick() {
    if (!this.#store || this.state.phase === 'NONE') return;
    if (!ENDED.includes(this.state.phase)) { if (this.#commits && this.state.terms?.proof === 'GITHUB') await this.#askGitHub(); this.#send({ type: 'tick', by: 'system' }); }
    await this.#mark().catch(() => {}); // Box is down: tried again on the next tick
  }
  async #askGitHub() {
    const now = this.#now(), s = this.state; if ((s.phase !== 'ACTIVE' && s.phase !== 'FINAL_WARNING') || now - this.#asked < 10 * 60e3) return; this.#asked = now;
    for (const [day, d] of s.days.entries()) {
      if (d.start > now || d.result === 'KEPT' || d.result === 'EXCUSED' || now > d.end + 47 * 3600e3) continue;
      try { const shas = await this.#commits!(s.terms!.repo!, d.start, d.end); if (this.state.outageSince !== null) this.#send({ type: 'outage', by: 'system', on: false }); this.#send({ type: 'commits', by: 'system', day, shas }); }
      catch (e) { if (!(e instanceof Refused) && this.state.outageSince === null) this.#send({ type: 'outage', by: 'system', on: true }); return; }
    }
  }

  // ---------- owner ----------
  /** Hands the owner's browser VAULT's half of a fresh key. */
  draft() {
    if (this.damaged && !existsSync(join(this.#dir, 'V.destroyed'))) throw new Refused('HISTORY_DAMAGED'); // only QUIT is left
    if (this.#store && !['NONE', 'REVEALED', ...ENDED].includes(this.state.phase)) throw new Refused('ALREADY_STARTED');
    if (this.state.phase === 'REVEALED') this.#send({ type: 'quit', by: 'owner' }); // the old share goes before a new contract begins
    if (!this.#store || this.state.phase !== 'NONE') { const id = this.#now().toString(36).padStart(9, '0') + randomBytes(4).toString('hex'); mkdirSync(join(this.#root, id), { recursive: true }); this.#load(id); }
    return { id: this.id, V: Buffer.from(createShare(this.#dir)).toString('base64url') };
  }
  async propose(p: { id: string; terms: Terms; check: string; box: string; picture: Picture }) {
    if (this.#busy) throw new Refused('BUSY'); if (!this.#store || p.id !== this.id) throw new Refused('NO_DRAFT');
    const box = Buffer.from(String(p.box), 'base64url'), picture = shrink(p.picture);
    if (box.length < 64 || box.length > MAX_BOX || box.subarray(0, 3).toString() !== 'RE1') throw new Refused('NOT_SEALED', 400);
    if (p.terms?.proof === 'GITHUB' && !/^[\w.-]{1,100}\/[\w.-]{1,100}$/.test(p.terms.repo ?? '')) throw new Refused('BAD_REPO', 400);
    this.#busy = true;
    try { const file = await this.#files.put(this.id + '.sealed', box).catch(() => { throw new Refused('STORAGE_DOWN', 503); }); writeFileSync(join(this.#dir, 'picture.json'), JSON.stringify(picture)); this.#send({ type: 'propose', by: 'owner', terms: p.terms, seal: { id: this.id, check: p.check, file } }); }
    finally { this.#busy = false; }
  }
  /** Proof is a sentence, not a photo, so no picture of anything reaches VAULT. */
  prove(text: string, day?: number) {
    const t = String(text).trim().slice(0, 200), on = day ?? this.status().day - 1; if (!t) throw new Refused('EMPTY', 400);
    const id = createHash('sha256').update(on + '|' + t.toLowerCase().replace(/\s+/g, ' ')).digest('hex'), notes = this.#notes(); notes[id] = t;
    this.#send({ type: 'proof', by: 'owner', id, ...(day === undefined ? {} : { day }) }); writeFileSync(join(this.#dir, 'notes.json'), JSON.stringify(notes));
  }
  /** Destroys V before anything else is attempted, so no later failure can stand in the way. */
  async quit() {
    if (!this.#dir) return { marked: true };
    destroyShare(this.#dir); if (this.#store && this.state.phase !== 'QUIT') this.#send({ type: 'quit', by: 'owner' });
    try { await this.#mark(); return { marked: true }; } catch { return { marked: false }; }
  }
  #notes(): Record<string, string> { const f = join(this.#dir, 'notes.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as Record<string, string> : {}; }
  view() { const s = this.state, notes = this.#notes(); return { ...this.status(), id: this.id, terms: s.terms, results: s.days.map(d => d.result), dates: s.days.map(d => d.date), proofs: s.proofs.map(p => ({ id: p.id, day: p.day, ok: p.ok, text: notes[p.id] ?? '' })) }; }

  // ---------- witness: the proof is checked here and again by the rules ----------
  #witness(id: string, proof: string) { const check = checkOf(String(proof)); if (!this.id || id !== this.id || check !== this.state.seal?.check) throw new Refused('NOT_YOURS', 403); return check; }
  witnessView(id: string, proof: string) { this.#witness(id, proof); return this.view(); }
  async accept(id: string, proof: string) { const check = this.#witness(id, proof); await this.#stillOn(); this.#send({ type: 'accept', by: 'witness', check }); }
  decline(id: string, proof: string) { this.#send({ type: 'decline', by: 'witness', check: this.#witness(id, proof) }); }
  review(id: string, proof: string, proofId: string, ok: boolean) { this.#send({ type: 'review', by: 'witness', id: proofId, ok: ok === true, check: this.#witness(id, proof) }); }
  /** The only path that lets go of V after a contract starts. Box is read first, so a failure there changes nothing. */
  async open(id: string, proof: string) {
    const check = this.#witness(id, proof), file = this.state.seal!.file;
    if (this.state.phase !== 'REVEALED') { this.#send({ type: 'tick', by: 'system' }); if (this.state.phase !== 'FINAL_WARNING') throw new Refused('NOTHING_TO_SEE'); if (this.#now() < this.state.warningEndsAt!) throw new Refused('TOO_EARLY'); }
    let box: Uint8Array;
    await this.#stillOn(); try { box = await this.#files.get(file); } catch { throw new Refused('STORAGE_DOWN', 503); }
    if (this.state.phase !== 'REVEALED') this.#send({ type: 'open', by: 'witness', check });
    return { V: Buffer.from(readShare(this.#dir)).toString('base64url'), box: Buffer.from(box).toString('base64url') };
  }
}
