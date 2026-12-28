// Append-only, hash-chained event log. State is never stored, only rebuilt, so a restart cannot disagree with history.
// The record that counts is the one in Box (see vault.ts). This file is VAULT's copy of it.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, truncateSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { newState, step, type Event, type State, type Step } from './rules.ts';

const hash = (prev: string, e: string) => createHash('sha256').update(prev + e).digest('hex');

// ponytail: one process, one contract, synchronous writes. Judge sessions (Phase 4) get their own in-memory state.
export class Store {
  state: State = newState();
  /** One hash per event, so the copy can be compared with the names in Box. */
  readonly hashes: string[] = [];
  #file: string;
  constructor(dir: string) {
    mkdirSync(dir, { recursive: true }); this.#file = join(dir, 'log.jsonl');
    if (!existsSync(this.#file)) return;
    const text = readFileSync(this.#file, 'utf8'), whole = text.lastIndexOf('\n') + 1;
    if (whole < text.length) truncateSync(this.#file, Buffer.byteLength(text.slice(0, whole))); // a write cut short by a crash was never acknowledged
    for (const line of text.slice(0, whole).split('\n').filter(Boolean)) {
      const { e, h } = JSON.parse(line) as { e: Event; h: string };
      if (hash(this.hashes.at(-1) ?? '', JSON.stringify(e)) !== h) throw new Error('history has been altered; refusing to run');
      const r = step(this.state, e); if (r.refused) throw new Error('history contains a refused event; refusing to run');
      this.state = r.state; this.hashes.push(h);
    }
  }
  /** What the log would look like with this event added. Changes nothing. */
  next(e: Event) { const r = step(this.state, e), body = JSON.stringify(e), h = hash(this.hashes.at(-1) ?? '', body); return { r, n: this.hashes.length + 1, h, line: '{"e":' + body + ',"h":"' + h + '"}\n' }; }
  /** Adds one finished line, after checking it follows from the last one. On disk before the caller hears about it. */
  commit(line: string) {
    const { e, h } = JSON.parse(line) as { e: Event; h: string }, w = this.next(e); if (w.h !== h || w.line !== line || w.r.refused) throw new Error('this record does not follow from the last one');
    const fd = openSync(this.#file, 'a'); try { writeSync(fd, line); fsyncSync(fd); } finally { closeSync(fd); } this.state = w.r.state; this.hashes.push(h);
  }
  send(e: Event): Step { const w = this.next(e); if (!w.r.refused) this.commit(w.line); return w.r; }
}
