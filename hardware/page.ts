// PROPOSAL, not in use. The visitor's page tells the relay about its own pretend session, and hears if the button on the board was held.
export type Facts = { phase: string; day: number; days: number; misses: number; left: number | null; mood: string };
export async function desk(film: boolean, facts: () => Facts, show: (code: string) => void, end: () => void) {
  const post = async (o: object) => { const r = await fetch('/api/board', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); if (!r.ok) throw new Error(String(r.status)); return await r.json() as { code: string; end: boolean; next: number }; };
  const { code } = await post({ do: 'pair', demo: true, film }); show(code); let timer = 0, last = 0;
  const tell = async () => { clearTimeout(timer); last = Date.now(); let next = 30; try { const a = await post({ do: 'tell', code, demo: true, ...facts() }); next = a.next; if (a.end) end(); } catch (e) { if ((e as Error).message === '404') return show('expired, reload to pair again'); } clearTimeout(timer); timer = window.setTimeout(tell, next * 1000); };
  void tell(); return () => { clearTimeout(timer); timer = window.setTimeout(tell, Math.max(200, last + 2000 - Date.now())); }; // call this when something changed
}
