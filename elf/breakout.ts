// THE BOLT CUTTERS. When a visitor uses them, ELF really asks for the hostage's Box connector, at that moment, and shows the answer.
// The request is fixed here and takes nothing from the visitor. It goes to Fly's gateway, never to VAULT, so it cannot wake VAULT.
// Only one answer is ever passed on: Fly's own refusal. Anything else is thrown away unread by the page, the cutters are locked, and Tushar is told.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/** Asks only for the number of Box's top folder, so even a success would show nothing worth having. */
const ASK = '/2.0/folders/0?fields=id', PER_MINUTE = 3, ALL_PER_MINUTE = 40, REST = 10 * 60e3;
export interface Attempt { kind: 'refused'; /** When, by ELF's clock. */ at: string; /** Where, with the private number left out. */ to: string; code: 403; says: string }
export type Answer = { code: number; body: Attempt | { kind: 'silent' | 'locked' | 'slow' | 'none'; line: string } };

export function cutters(gate: string, lock: string, tell: (what: string) => void, ask: typeof fetch = fetch, now = Date.now) {
  const tries = new Map<string, number>(); let since = 0, all = 0;
  const locked = () => { if (!existsSync(lock)) return false; try { const until = (JSON.parse(readFileSync(lock, 'utf8')) as { until?: number | null }).until; return typeof until !== 'number' || now() < until; } catch { return true; } };
  const shut = (what: string, until: number | null) => { try { writeFileSync(lock, JSON.stringify({ at: new Date(now()).toISOString(), what, until })); } finally { tell('BOLT CUTTERS LOCKED: ' + what); } };
  return {
    /** May the visitor see working cutters? */
    ready: () => !!gate && !locked(),
    async use(who: string): Promise<Answer> {
      if (!gate) return { code: 503, body: { kind: 'none', line: 'There is no lock here to cut. The cutters only work on the real site.' } };
      if (locked()) return { code: 503, body: { kind: 'locked', line: 'The cutters are locked away while somebody checks them.' } };
      if (now() - since > 60e3) { since = now(); tries.clear(); all = 0; } const n = (tries.get(who) ?? 0) + 1; tries.set(who, n);
      if (n > PER_MINUTE || ++all > ALL_PER_MINUTE) return { code: 429, body: { kind: 'slow', line: 'The cutters are blunt now. Give them a minute.' } };
      const at = new Date(now()).toISOString(); let r: Response, text = '';
      try { r = await ask(gate + ASK, { redirect: 'manual', signal: AbortSignal.timeout(8e3) }); if (r.status === 403) text = (await r.text()).slice(0, 300); else void r.body?.cancel().catch(() => {}); }
      catch { return { code: 502, body: { kind: 'silent', line: 'No answer at all from the lock this time. That is not a refusal, so nothing is claimed.' } }; }
      // Box could say 403 as well, after being let through. Only Fly's own words prove that the gateway stopped it.
      let says = ''; try { says = String((JSON.parse(text) as { error?: unknown }).error); } catch { /* not Fly's refusal */ }
      if (r.status === 403 && /^sprite is missing required labels: [\w-]{1,40}$/.test(says)) return { code: 200, body: { kind: 'refused', at, to: gate.replace(/^https?:\/\//, '').replace(/\/[^/]*$/, '/[private number]') + ASK, code: 403, says } };
      const fault = r.status >= 500 || r.status === 429; shut('the answer was ' + r.status + ', not the refusal' + (fault ? '. Locked for ten minutes' : ''), fault ? now() + REST : null);
      return { code: 503, body: { kind: 'locked', line: 'The cutters are locked away while somebody checks them.' } };
    },
  };
}
