// The real VAULT, seen from ELF's page: a few read-only facts, fetched once a minute. There is nothing here to change anything with.
import type { Status } from '../../vault/rules.ts';
export interface Live { owner: string; status?: Status; picture?: { w: number; h: number; rgb: string } | null; error?: string; standIn?: boolean }
const EMPTY: Status = { phase: 'NONE', day: 0, days: 0, daysLeft: 0, misses: 0, missLimit: 3, deadlineAt: null, warningEndsAt: null };
let last: Live = { owner: '' };
export const now = () => Date.now();
export const owner = () => last.owner;
export const reachable = () => !!last.status;
export const standIn = () => !!last.standIn;
export const picture = () => last.picture ?? null;
export const status = (): Status => last.status ?? EMPTY;
export const today = () => status().day - 1;
/** ELF is told how many days were missed, not which ones. */
export const results = () => Array.from({ length: status().days }, () => 'OPEN');
export async function load() { try { last = { ...last, ...await (await fetch('/api/live')).json() as Live }; } catch { /* keep what we knew */ } }
