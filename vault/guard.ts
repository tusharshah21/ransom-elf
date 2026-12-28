// Cheap refusals. Every service on VAULT passes through here before it does any work.
import type { IncomingMessage, Server } from 'node:http';

/** The visitor's address as Fly reports it. Fly overwrites this header on public addresses; x-real-ip and x-forwarded-for can be faked. */
export const caller = (req: IncomingMessage) => String(req.headers['fly-client-ip'] ?? req.socket.remoteAddress);
/** So many requests a minute from one address, and so many from everybody. The global count also bounds the memory used. */
export function limiter(each: number, all: number, now = Date.now) {
  let minute = 0, total = 0; const by = new Map<string, number>();
  return (who: string) => { const m = Math.floor(now() / 60e3); if (m !== minute) { minute = m; total = 0; by.clear(); } if (total >= all) return false; const n = (by.get(who) ?? 0) + 1; if (n > each) return false; by.set(who, n); total++; return true; };
}
export function harden(srv: Server, seconds = 10) { srv.headersTimeout = 5e3; srv.requestTimeout = seconds * 1e3; srv.keepAliveTimeout = 2e3; srv.maxConnections = 100; return srv; }
