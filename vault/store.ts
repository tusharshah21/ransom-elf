// Append-only, hash-chained event log. State is never stored, only rebuilt, so a restart cannot disagree with history.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, truncateSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { newState, step, type Event, type State, type Step } from './rules.ts';

const hash = (prev: string, e: string) => createHash('sha256').update(prev + e).digest('hex');

// ponytail: one process, one contract, synchronous writes. Judge sessions (Phase 4) get their own in-memory state.
export class Store {
  state: State = newState();
  #head = '';
  #file: string;
  constructor(dir: string) {
    mkdirSync(dir, { recursive: true }); this.#file = join(dir, 'log.jsonl');
    if (!existsSync(this.#file)) return;
    const text = readFileSync(this.#file, 'utf8'), whole = text.lastIndexOf('\n') + 1;
    if (whole < text.length) truncateSync(this.#file, Buffer.byteLength(text.slice(0, whole))); // a write cut short by a crash was never acknowledged
    for (const line of text.slice(0, whole).split('\n').filter(Boolean)) {
      const { e, h } = JSON.parse(line) as { e: Event; h: string };
      if (hash(this.#head, JSON.stringify(e)) !== h) throw new Error('history has been altered; refusing to run');
      const r = step(this.state, e); if (r.refused) throw new Error('history contains a refused event; refusing to run');
      this.state = r.state; this.#head = h;
    }
  }
  /** Written to disk before the caller hears about it. The caller performs the returned effects. */
  send(e: Event): Step {
    const r = step(this.state, e); if (r.refused) return r;
    const body = JSON.stringify(e), h = hash(this.#head, body), fd = openSync(this.#file, 'a');
    try { writeSync(fd, '{"e":' + body + ',"h":"' + h + '"}\n'); fsyncSync(fd); } finally { closeSync(fd); }
    this.state = r.state; this.#head = h; return r;
  }
}
