// VAULT rules. Pure: no I/O, no clock, no randomness. Time arrives in event.at (milliseconds since 1970).
// Everything uncertain resolves in the owner's favour. See SPEC.md, "State machine".
const H = 3600e3, DAY = 24 * H;
export const LIMITS = { warning: DAY, lateProof: DAY, silence: 30 * H, githubWait: 48 * H, witnessWait: 72 * H, witnessOpen: 7 * DAY, proofsPerDay: 5 };

export type Phase = 'NONE' | 'AWAITING_WITNESS' | 'DECLINED' | 'ACTIVE' | 'FINAL_WARNING' | 'RELEASED' | 'REVEALED' | 'QUIT';
export type Result = 'OPEN' | 'PENDING' | 'KEPT' | 'MISSED' | 'EXCUSED';
export type Effect = 'WARN_BOTH' | 'RETURN_PHOTO' | 'SHOW_WITNESS' | 'DESTROY_KEY';
export interface Terms { tz: string; days: number; missLimit: number; proof: 'GITHUB' | 'WITNESS'; target: number; repo?: string; confirm: { mine: boolean; silly: boolean; nobodyElse: boolean; notIntimate: boolean } }
export interface Day { date: string; start: number; end: number; result: Result; commits: number; checkedAt: number }
/** What VAULT remembers about the sealed photo: a hash of the witness's proof of holding share W, and where the ciphertext is. */
export interface Seal { id: string; check: string; file: string }
interface Proof { id: string; day: number; ok: boolean | null }
export interface State { phase: Phase; terms: Terms | null; seal: Seal | null; days: Day[]; proofs: Proof[]; shas: Record<string, number>; misses: number; warningEndsAt: number | null; outages: { from: number; to: number }[]; outageSince: number | null; lastAt: number }

export type Event = { at: number } & (
  | { type: 'propose'; by: 'owner'; terms: Terms; seal: Seal }
  | { type: 'accept' | 'decline' | 'open'; by: 'witness'; check: string }
  | { type: 'proof'; by: 'owner'; id: string; day?: number }
  | { type: 'review'; by: 'witness'; id: string; ok: boolean; check: string }
  | { type: 'commits'; by: 'system'; day: number; shas: string[] }
  | { type: 'outage'; by: 'system'; on: boolean }
  | { type: 'tick'; by: 'system' }
  | { type: 'quit'; by: 'owner' });
export interface Step { state: State; effects: Effect[]; refused?: string }

const WHO = new Map<string, string>([['propose', 'owner'], ['proof', 'owner'], ['quit', 'owner'], ['accept', 'witness'], ['decline', 'witness'], ['review', 'witness'], ['open', 'witness'], ['commits', 'system'], ['outage', 'system'], ['tick', 'system']]);
export const newState = (): State => ({ phase: 'NONE', terms: null, seal: null, days: [], proofs: [], shas: {}, misses: 0, warningEndsAt: null, outages: [], outageSince: null, lastAt: 0 });

// ---------- calendar ----------
const formats = new Map<string, Intl.DateTimeFormat>(), starts = new Map<string, number>();
function localDate(t: number, tz: string) {
  let f = formats.get(tz); if (!f) formats.set(tz, f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }));
  return f.format(t);
}
const nextDate = (d: string, n = 1) => new Date(Date.parse(d + 'T00:00Z') + n * DAY).toISOString().slice(0, 10);
/** First instant of a local date. If a clock change repeats midnight, the later one, which gives the owner more time. */
export function dayStart(date: string, tz: string) {
  const key = tz + date; let t = starts.get(key);
  if (t === undefined) { const step = 15 * 60e3; t = Date.parse(date + 'T00:00Z') + 12 * H; while (localDate(t - step, tz) >= date) t -= step; starts.set(key, t); }
  return t;
}

// ---------- judging ----------
const final = (d: Day) => d.result === 'KEPT' || d.result === 'MISSED' || d.result === 'EXCUSED';
const disturbed = (s: State, d: Day) => s.outages.some(o => o.from < d.end && o.to > d.start) || (s.outageSince !== null && s.outageSince < d.end);

function judge(s: State, i: number, now: number): Result {
  const d = s.days[i], proofs = s.proofs.filter(p => p.day === i), over = now >= d.end;
  if (proofs.some(p => p.ok) || (s.terms!.proof === 'GITHUB' && d.commits >= s.terms!.target)) return 'KEPT';
  if (proofs.some(p => p.ok === null)) return now >= d.end + LIMITS.witnessWait ? 'EXCUSED' : 'PENDING';
  if (!over) return 'OPEN';
  if (disturbed(s, d)) return 'EXCUSED';
  if (s.terms!.proof === 'GITHUB') return d.checkedAt >= d.end ? 'MISSED' : now > d.end + LIMITS.githubWait ? 'EXCUSED' : 'PENDING';
  // Decided from stored timestamps alone: no accepted proof is stamped inside the day, and no outage touches it. When VAULT woke is irrelevant.
  return 'MISSED';
}

function settle(s: State, now: number, fx: Effect[]) {
  const count = () => { s.misses = s.days.filter(d => d.result === 'MISSED').length; };
  if (s.phase === 'FINAL_WARNING') {
    count();
    if (s.misses < s.terms!.missLimit) { s.phase = 'ACTIVE'; s.warningEndsAt = null; }
    else if (now >= s.warningEndsAt! + LIMITS.witnessOpen) { s.phase = 'RELEASED'; fx.push('RETURN_PHOTO', 'DESTROY_KEY'); }
  }
  if (s.phase !== 'ACTIVE') return;
  for (let i = 0; i < s.days.length; i++) {
    if (!final(s.days[i])) s.days[i].result = judge(s, i, now);
    count();
    if (s.misses >= s.terms!.missLimit) { s.phase = 'FINAL_WARNING'; s.warningEndsAt = now + LIMITS.warning; fx.push('WARN_BOTH'); return; }
  }
  if (s.days.every(final)) { s.phase = 'RELEASED'; fx.push('RETURN_PHOTO', 'DESTROY_KEY'); }
}

// ---------- the only way state changes ----------
export function step(old: State, e: Event): Step {
  const no = (refused: string): Step => ({ state: old, effects: [], refused });
  if (WHO.get(e.type) !== e.by) return no('NOT_ALLOWED');
  const s = structuredClone(old), fx: Effect[] = [], sane = Number.isFinite(e.at) && e.at >= 0;

  // QUIT comes before the clock, the rules and every other check. Nothing may stand in front of it.
  if (e.type === 'quit') { s.phase = 'QUIT'; s.warningEndsAt = null; if (sane) s.lastAt = Math.max(s.lastAt, e.at); return { state: s, effects: ['DESTROY_KEY'] }; }
  if (!sane) return no('BAD_TIME');
  if (e.by === 'witness' && (!s.seal || e.check !== s.seal.check)) return no('WRONG_SHARE');
  if (s.phase === 'QUIT') return e.type === 'tick' ? { state: old, effects: [] } : no('QUIT');

  const now = Math.max(s.lastAt, e.at), running = s.phase === 'ACTIVE' || s.phase === 'FINAL_WARNING';
  if (running && now - s.lastAt > LIMITS.silence) { s.outages.push({ from: s.lastAt, to: now }); if (s.phase === 'FINAL_WARNING') s.warningEndsAt = now + LIMITS.warning; }
  s.lastAt = now;
  settle(s, now, fx);
  const today = s.days.findIndex(d => now >= d.start && now < d.end);

  switch (e.type) {
    case 'tick': break;
    case 'propose': {
      const t = e.terms, c = t?.confirm;
      if (s.phase !== 'NONE') return no('ALREADY_STARTED');
      if (!c || c.mine !== true || c.silly !== true || c.nobodyElse !== true || c.notIntimate !== true) return no('NOT_CONFIRMED');
      const int = (n: number, max: number) => Number.isInteger(n) && n >= 1 && n <= max;
      if (!int(t.days, 30) || !int(t.missLimit, t.days) || !int(t.target, 50) || (t.proof !== 'GITHUB' && t.proof !== 'WITNESS')) return no('BAD_TERMS');
      const k = e.seal; if (!k || typeof k.id !== 'string' || !k.id || typeof k.file !== 'string' || !k.file || typeof k.check !== 'string' || !/^[0-9a-f]{64}$/.test(k.check)) return no('NOT_SEALED');
      try { localDate(0, t.tz); } catch { return no('BAD_TIME_ZONE'); }
      s.terms = { tz: t.tz, days: t.days, missLimit: t.missLimit, proof: t.proof, target: t.target, repo: t.repo ?? '', confirm: { mine: true, silly: true, nobodyElse: true, notIntimate: true } };
      s.seal = { id: k.id, check: k.check, file: k.file };
      s.phase = 'AWAITING_WITNESS'; break;
    }
    case 'decline': if (s.phase !== 'AWAITING_WITNESS') return no('NOT_WAITING'); s.phase = 'DECLINED'; fx.push('DESTROY_KEY'); break;
    case 'accept': {
      if (s.phase !== 'AWAITING_WITNESS') return no('NOT_WAITING');
      const { tz, days } = s.terms!, first = nextDate(localDate(now, tz));
      s.days = Array.from({ length: days }, (_, i) => { const date = nextDate(first, i); return { date, start: dayStart(date, tz), end: dayStart(nextDate(date), tz), result: 'OPEN', commits: 0, checkedAt: 0 }; });
      s.phase = 'ACTIVE'; break;
    }
    case 'proof': {
      // Naming a past day is the owner saying "I was not able to reach you". The witness still decides.
      const late = e.day !== undefined && e.day !== today, i = late ? e.day! : today, d = Number.isInteger(i) ? s.days[i] : undefined;
      if (s.phase !== 'ACTIVE' && !(late && s.phase === 'FINAL_WARNING')) return no('NOT_ACTIVE');
      if (s.terms!.proof !== 'WITNESS') return no('WRONG_PROOF');
      if (typeof e.id !== 'string' || !e.id || e.id.length > 128) return no('BAD_PROOF');
      if (!d || d.start > now) return no('NO_DAY');
      if (late && now >= d.end + LIMITS.lateProof) return no('TOO_LATE');
      if (s.proofs.some(p => p.id === e.id)) return no('DUPLICATE');
      if (d.result === 'KEPT') return no('ALREADY_KEPT');
      if (late && d.result !== 'MISSED') return no('NOT_MISSED');
      if (s.proofs.filter(p => p.day === i).length >= LIMITS.proofsPerDay) return no('TOO_MANY');
      s.proofs.push({ id: e.id, day: i, ok: null }); if (late) d.result = 'PENDING'; break;
    }
    case 'review': {
      if (s.phase !== 'ACTIVE') return no('NOT_ACTIVE');
      const p = s.proofs.find(q => q.id === e.id);
      if (!p) return no('NO_SUCH_PROOF');
      if (p.ok !== null) return no('ALREADY_REVIEWED');
      if (final(s.days[p.day])) return no('DAY_SETTLED');
      p.ok = e.ok === true; break;
    }
    case 'commits': {
      if (s.phase !== 'ACTIVE' && s.phase !== 'FINAL_WARNING') return no('NOT_ACTIVE');
      if (s.terms!.proof !== 'GITHUB') return no('WRONG_PROOF');
      const d = Number.isInteger(e.day) ? s.days[e.day] : undefined;
      if (!d || d.start > now) return no('NO_DAY');
      if (now > d.end + LIMITS.githubWait) return no('TOO_LATE');
      if (!Array.isArray(e.shas) || e.shas.some(x => typeof x !== 'string' || !/^[\w-]{1,64}$/.test(x))) return no('BAD_PROOF');
      for (const x of e.shas) if (!Object.hasOwn(s.shas, x)) Object.defineProperty(s.shas, x, { value: e.day, enumerable: true, configurable: true, writable: true });
      d.commits = Object.values(s.shas).filter(n => n === e.day).length; d.checkedAt = now;
      if (d.commits >= s.terms!.target) d.result = 'KEPT'; // late but real evidence overturns a miss
      break;
    }
    case 'outage':
      if (e.on) s.outageSince ??= now;
      else if (s.outageSince !== null) { s.outages.push({ from: s.outageSince, to: Math.max(now, s.outageSince + 1) }); s.outageSince = null; if (s.phase === 'FINAL_WARNING') s.warningEndsAt = now + LIMITS.warning; }
      break;
    case 'open':
      if (s.phase !== 'FINAL_WARNING') return no('NOTHING_TO_SEE');
      if (s.outageSince !== null) return no('OUTAGE');
      if (now < s.warningEndsAt!) return no('TOO_EARLY');
      s.phase = 'REVEALED'; fx.push('SHOW_WITNESS'); break;
  }
  settle(s, now, fx);
  return { state: s, effects: fx };
}

export function replay(log: Event[]): State {
  return log.reduce((s, e) => { const r = step(s, e); if (r.refused) throw new Error('history contains a refused event: ' + r.refused); return r.state; }, newState());
}

/** Everything ELF is ever told. */
export function statusView(s: State, now = s.lastAt) {
  const i = s.days.findIndex(d => now >= d.start && now < d.end);
  return { phase: s.phase, day: i + 1, days: s.days.length, daysLeft: s.days.filter(d => d.end > now).length, misses: s.misses, missLimit: s.terms?.missLimit ?? 0, deadlineAt: i < 0 ? null : s.days[i].end, warningEndsAt: s.warningEndsAt };
}
export type Status = ReturnType<typeof statusView>;
