// MOCK VAULT: the real rules engine, in your browser, on a pretend clock, guarding a fictional hostage.
// In production the room sees only the read-only status, and these actions live on VAULT's own pages.
import { newState, statusView, step, type Effect, type Event } from '../../vault/rules.ts';

const check = '0'.repeat(64); // judge mode holds no shares and guards nothing real
const H = 3600e3, tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
let s = newState(), skew = 0;
export const now = () => Date.now() + skew;
const apply = (e: Event): Effect[] => { const r = step(s, e); s = r.state; return r.effects; };

export function start() {
  s = newState(); skew = 0; const t = new Date().setHours(0, 0, 0, 0) - H; // accepted an hour before midnight, so today is day 1
  apply({ type: 'propose', by: 'owner', at: t, seal: { id: 'demo', check, file: 'demo' }, terms: { tz, days: 7, missLimit: 3, proof: 'WITNESS', target: 1, confirm: { mine: true, silly: true, nobodyElse: true, notIntimate: true } } });
  apply({ type: 'accept', by: 'witness', at: t, check }); apply({ type: 'tick', by: 'system', at: t + H }); apply({ type: 'tick', by: 'system', at: now() });
}
export const status = () => statusView(s, now());
export const results = () => s.days.map(d => d.result);
export const today = () => statusView(s, now()).day - 1;
export const fingerprint = () => JSON.stringify(s);
/** MOCK PROOF: hands in a pretend photo and has a pretend witness approve it. */
export function prove() { const id = 'mock-' + now(), a = step(s, { type: 'proof', by: 'owner', at: now(), id }); if (a.refused) return { refused: a.refused, effects: [] as Effect[] }; s = a.state; return { refused: '', effects: [...a.effects, ...apply({ type: 'review', by: 'witness', at: now(), id, ok: true, check })] }; }
/** TIME MACHINE: walks the pretend clock past the next midnight, or past the end of the final warning. */
export function skipDay() {
  const v = status(), warned = v.warningEndsAt;
  const to = warned ?? v.deadlineAt; if (!to) return [];
  skew += to - now() + 60e3;
  return warned ? apply({ type: 'open', by: 'witness', at: now(), check }) : apply({ type: 'tick', by: 'system', at: now() });
}
export const quit = () => apply({ type: 'quit', by: 'owner', at: now() });
