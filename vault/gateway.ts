// Box through the Sprites gateway, and GitHub's public API. No key is ever on this machine: the gateway adds Box's, and only for a Sprite its policy allows.
// Checked against real Box on 28 December 2026. Uploading has a path of its own at Fly, unlike in Box's API.
import type { Commits, Files } from './vault.ts';

interface Link { provider?: string; gateway_base_url?: string }
interface Items { entries: { name: string; id: string; type: string }[]; total_count: number }
export function box(folderName: string, ask: typeof fetch = fetch): Files {
  /** The connector is looked up every time, so one that is taken away stops working at once. */
  async function call(path: string, init: RequestInit = {}) {
    const l = await ask('http://sprite.internal/v1/gateway/list', { signal: AbortSignal.timeout(10e3) }); if (!l.ok) throw new Error('gateway ' + l.status);
    const base = (await l.json() as { connections?: Link[] }).connections?.find(c => c.provider === 'box')?.gateway_base_url; if (!base) throw new Error('no box connector for this Sprite');
    const r = await ask(base + path, { ...init, signal: AbortSignal.timeout(30e3) }); if (!r.ok) throw new Error('box ' + r.status); return r;
  }
  async function items(folder: string) { const all: Items['entries'] = []; for (;;) { const v = await (await call('/2.0/folders/' + folder + '/items?fields=name,type&limit=1000&offset=' + all.length)).json() as Items; if (!Array.isArray(v.entries)) throw new Error('box gave no list'); all.push(...v.entries); if (!v.entries.length || all.length >= v.total_count) return all; } }
  let home = '';
  /** Our folder in Box, made the first time. */
  async function folder() {
    if (home) return home; const found = (await items('0')).find(x => x.type === 'folder' && x.name === folderName); if (found) return home = found.id;
    const v = await (await call('/2.0/folders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: folderName, parent: { id: '0' } }) })).json() as { id?: string }; if (!v.id) throw new Error('box gave no folder id'); return home = v.id;
  }
  return {
    name: 'Box, through the gateway',
    async put(name, data) { const f = new FormData(); f.set('attributes', JSON.stringify({ name, parent: { id: await folder() } })); f.set('file', new Blob([Uint8Array.from(data)]), name); const v = await (await call('/upload/files/content', { method: 'POST', body: f })).json() as { entries?: { id?: string }[] }, id = v.entries?.[0]?.id; if (!id) throw new Error('box gave no file id'); return id; },
    async get(id) { return new Uint8Array(await (await call('/2.0/files/' + encodeURIComponent(id) + '/content')).arrayBuffer()); },
    async list(prefix) { return (await items(await folder())).filter(x => x.type === 'file' && x.name.startsWith(prefix)).map(({ name, id }) => ({ name, id })); },
  };
}
/** Commits on the default branch of a public repo, dated inside the day. No login: GitHub allows 60 requests an hour from one address, and vault.ts asks at most 6 times an hour. Any other answer than a list throws, which counts as an outage. */
export const github = (ask: typeof fetch = fetch): Commits => async (repo, from, to) => {
  const r = await ask('https://api.github.com/repos/' + repo + '/commits?per_page=100&since=' + new Date(from).toISOString() + '&until=' + new Date(to - 1000).toISOString(), { headers: { accept: 'application/vnd.github+json' }, redirect: 'error', signal: AbortSignal.timeout(20e3) }); if (!r.ok) throw new Error('github ' + r.status);
  const v: unknown = await r.json(); if (!Array.isArray(v)) throw new Error('github gave no list'); return v.map(c => String((c as { sha: string }).sha));
};
