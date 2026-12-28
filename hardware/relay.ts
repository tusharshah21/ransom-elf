// PROPOSAL, not in use: ELF does not have this route until hardware/live.patch is approved and applied.
// A pretend demo session tells it a few numbers, and one board that knows the pairing code reads them. Memory only. It never contacts VAULT and it refuses anything marked real.
import { randomInt } from 'node:crypto';
import type { Status } from '../vault/rules.ts';

const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ23456789', PHASES: Status['phase'][] = ['ACTIVE', 'FINAL_WARNING', 'RELEASED', 'REVEALED', 'QUIT'], MOODS = ['idle', 'glare', 'shifty', 'quiet'];
/** Every check keeps the Sprite awake for at least its 30 second idle time, so five minutes apart is about a tenth of the day, and five seconds apart is all of it. */
export const LIMIT = { check: 300, film: 5, filming: 600e3, silent: 720e3, longest: 3 * 3600e3, rooms: 50, perMinute: 60, pairs: 5, misses: 10, bytes: 300 };
export interface Told { phase: Status['phase']; day: number; days: number; misses: number; left: number | null; mood: string }
interface Room { born: number; at: number; film: boolean; end: boolean; told: Told | null }

/** Exactly these fields, and nothing a person could have typed. One unknown field and the whole message is refused. */
export function readTold(o: Record<string, unknown>): Told | null {
  const int = (x: unknown, max: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max;
  if (Object.keys(o).sort().join() !== 'code,day,days,demo,do,left,misses,mood,phase' || !PHASES.includes(o.phase as Told['phase']) || !MOODS.includes(o.mood as string)) return null;
  if (!int(o.day, 31) || !int(o.days, 30) || !int(o.misses, 30) || !(o.left === null || int(o.left, 90000))) return null; // the longest day has 25 hours
  return { phase: o.phase as Told['phase'], day: o.day as number, days: o.days as number, misses: o.misses as number, left: o.left as number | null, mood: o.mood as string };
}

export function relay(now = Date.now) {
  const rooms = new Map<string, Room>(), count = new Map<string, number>(); let since = 0;
  const over = (key: string, max: number) => { const n = (count.get(key) ?? 0) + 1; count.set(key, n); return n > max; };
  return (who: string, text: string): { code: number; body: object } => {
    const t = now(), no = (code: number, error: string) => ({ code, body: { error } });
    if (t - since >= 60e3) { since = t; count.clear(); } if (count.size > 5000) return no(429, 'FULL');
    for (const [c, r] of rooms) if (t - r.at > LIMIT.silent || t - r.born > LIMIT.longest) rooms.delete(c);
    if (over(who, LIMIT.perMinute)) return no(429, 'SLOW');
    let o: Record<string, unknown>; try { o = JSON.parse(text.length > LIMIT.bytes ? '' : text) as typeof o; if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; } catch { return no(400, 'BAD'); }
    if (o.live !== undefined || (o.do === 'pair' || o.do === 'tell') && o.demo !== true) return no(403, 'DEMO ONLY');
    if (o.do === 'pair') {
      if (over('pair ' + who, LIMIT.pairs)) return no(429, 'SLOW'); if (rooms.size >= LIMIT.rooms) return no(429, 'FULL');
      let code = ''; do code = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (rooms.has(code));
      rooms.set(code, { born: t, at: t, film: o.film === true, end: false, told: null }); return { code: 200, body: { code } };
    }
    if ((count.get('miss ' + who) ?? 0) >= LIMIT.misses) return no(429, 'SLOW');
    const r = typeof o.code === 'string' ? rooms.get(o.code) : undefined; if (!r) { over('miss ' + who, 0); return no(404, 'NO DEMO'); }
    const next = r.film && t - r.born < LIMIT.filming ? LIMIT.film : LIMIT.check;
    if (o.do === 'tell') {
      const told = readTold(o); if (!told) return no(400, 'BAD'); if (r.told?.mood === 'quiet') told.mood = 'quiet'; // once quiet, quiet until the page pairs again
      r.told = told; r.at = t; if (told.phase !== 'ACTIVE' && told.phase !== 'FINAL_WARNING') r.end = false; return { code: 200, body: { end: r.end, next } };
    }
    if (o.do === 'look') { if (!r.told) return no(404, 'NO DEMO'); const age = Math.round((t - r.at) / 1000), { left } = r.told; return { code: 200, body: { ...r.told, left: left === null ? null : Math.max(0, left - age), age, next } }; }
    if (o.do === 'end') { r.end = !!r.told && ['ACTIVE', 'FINAL_WARNING'].includes(r.told.phase); return { code: 200, body: { ok: r.end } }; }
    return no(400, 'BAD');
  };
}
