// Makes a throwaway contract on the live VAULT, through the private tunnel. Refuses if somebody already owns VAULT. The "photo" is text, and W never leaves this process.
import { randomBytes } from 'node:crypto';
import { checkOf } from '../vault/share.ts';
import { fromB64, lock, newShare, proofOf, toB64 } from '../vault/pages/split.js';
import { DATA, VAULT, inside, tunnel } from './fly.mjs';
export const PHOTO = 'the throwaway hostage '.repeat(20);
export async function throwaway() {
  let shut = [], cookie = ''; const open = async () => { shut.forEach(f => f()); shut = [await tunnel(VAULT, 18480, 8080), await tunnel(VAULT, 18482, 8082)]; }; await open();
  const post = async (path, body = {}, again = true) => { let r; try { r = await fetch('http://127.0.0.1:' + (path.startsWith('witness/') ? 18482 : 18480) + '/api/' + path, { method: 'POST', body: JSON.stringify(body), headers: { cookie, connection: 'close' }, signal: AbortSignal.timeout(70e3) }); } catch (e) { if (!again) throw e; await open(); return post(path, body, false); } /* a tunnel left idle is dropped */ cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie; const v = await r.json(); return { code: r.status, ...v }; };
  const close = () => shut.forEach(f => f()), need = async (path, body) => { const r = await post(path, body); if (r.code !== 200) { close(); throw new Error(path + ': ' + r.code + ' ' + r.error); } return r; };
  if ((await need('auth/me')).claimed) { close(); throw new Error('VAULT already has an owner. This wipes data, so it will not run.'); }
  await need('auth/claim', { code: inside(VAULT, [], 'cat', DATA + '/setup-code').trim(), pass: randomBytes(24).toString('base64url') });
  const { id, V } = await need('owner/draft'), W = newShare(), proof = await proofOf(W, id); await need('owner/propose', { id, box: toB64(await lock(fromB64(V), W, id, new TextEncoder().encode(PHOTO))), check: checkOf(proof), picture: { w: 12, h: 12, rgb: Buffer.alloc(432, 90).toString('base64') }, terms: { tz: 'Asia/Kolkata', days: 7, missLimit: 3, proof: 'WITNESS', target: 1, confirm: { mine: true, silly: true, nobodyElse: true, notIntimate: true } } });
  await need('witness/accept', { id, proof }); return { id, V, W, proof, post, close };
}
