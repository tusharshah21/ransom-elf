// Box and GitHub through the Sprites gateway. No key is ever on this machine: the gateway adds it, and only for a Sprite its policy allows.
// UNVERIFIED until a real connector exists: the Box paths follow Box's own API and must be checked against the connector's usage_snippet.
import type { Commits, Files } from './vault.ts';

interface Link { provider?: string; gateway_base_url?: string }
/** Asked every time and never remembered, so a connector that is taken away stops working at once. */
async function base(provider: string, ask: typeof fetch) {
  const r = await ask('http://sprite.internal/v1/gateway/list', { signal: AbortSignal.timeout(10e3) }); if (!r.ok) throw new Error('gateway ' + r.status);
  const url = (await r.json() as { connections?: Link[] }).connections?.find(c => c.provider === provider)?.gateway_base_url; if (!url) throw new Error('no ' + provider + ' connector for this Sprite'); return url;
}
async function call(provider: string, path: string, init: RequestInit, ask: typeof fetch) { const r = await ask(await base(provider, ask) + path, { ...init, signal: AbortSignal.timeout(60e3) }); if (!r.ok) throw new Error(provider + ' ' + r.status); return r; }

export function box(folderId: string, ask: typeof fetch = fetch): Files {
  return {
    name: 'Box, through the gateway',
    async put(name, data) { const f = new FormData(); f.set('attributes', JSON.stringify({ name, parent: { id: folderId } })); f.set('file', new Blob([Uint8Array.from(data)]), name); const v = await (await call('box', '/2.0/files/content', { method: 'POST', body: f }, ask)).json() as { entries?: { id?: string }[] }, id = v.entries?.[0]?.id; if (!id) throw new Error('box gave no file id'); return id; },
    async get(id) { return new Uint8Array(await (await call('box', '/2.0/files/' + encodeURIComponent(id) + '/content', {}, ask)).arrayBuffer()); },
    async has(name) { for (let offset = 0; ; offset += 1000) { const v = await (await call('box', '/2.0/folders/' + encodeURIComponent(folderId) + '/items?fields=name&limit=1000&offset=' + offset, {}, ask)).json() as { entries: { name: string }[]; total_count: number }; if (!Array.isArray(v.entries)) throw new Error('box gave no list'); if (v.entries.some(e => e.name === name)) return true; if (offset + 1000 >= v.total_count) return false; } },
  };
}
/** Every commit on the default branch dated inside the day. */
export const github = (ask: typeof fetch = fetch): Commits => async (repo, from, to) => {
  const q = '/repos/' + repo + '/commits?per_page=100&since=' + new Date(from).toISOString() + '&until=' + new Date(to - 1000).toISOString(), v: unknown = await (await call('github', q, { headers: { accept: 'application/vnd.github+json' } }, ask)).json();
  if (!Array.isArray(v)) throw new Error('github gave no list'); return v.map(c => String((c as { sha: string }).sha));
};
