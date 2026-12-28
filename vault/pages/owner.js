// @ts-check
import { lock, newShare, proofOf, toB64, fromB64 } from './split.js';
/** @param {string} id @returns {any} */
const $ = id => document.getElementById(id);
const say = (/** @type {string} */ t) => { $('say').textContent = t; }, show = (/** @type {string} */ id, /** @type {boolean} */ on) => { $(id).hidden = !on; };
const WORDS = /** @type {Record<string, string>} */ ({ LOG_IN: 'Log in first.', WRONG_CODE: 'That is not the setup code.', WRONG_PASSPHRASE: 'Wrong passphrase.', PASSPHRASE_TOO_SHORT: 'Use 12 characters or more.', STORAGE_DOWN: 'The storage did not answer, so nothing has started. Try again.', SLOW_DOWN: 'Too many tries. Wait a minute.', ENDING_PENDING: 'The last deal is not closed in Box yet. Wait a little.', HISTORY_DAMAGED: 'The record in Box does not match. Only Quit works now.', REPO_NOT_PUBLIC: 'GitHub did not show that repository. It must be public, and GitHub must be reachable.', DUPLICATE: 'You already handed that in.', ALREADY_KEPT: 'That day is already kept.', TOO_LATE: 'That day is closed.', CHECKPOINTS_LEFT: 'Fly still has an old copy of VAULT, so nothing has started. Delete its checkpoints, then try again.', BAD_REPO: 'Write the repository as owner/name.', BAD_TERMS: 'The miss limit cannot be more than the number of days.' });
/** @param {string} path @param {object} [data] @returns {Promise<any>} */
async function call(path, data = {}) {
  const r = await fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }), v = await r.json();
  if (!r.ok) throw new Error(WORDS[v.error] ?? 'VAULT said no: ' + v.error); return v;
}
/** @param {string} id @param {string} type @param {(e: Event) => Promise<unknown>} f */
const on = (id, type, f) => $(id).addEventListener(type, async (/** @type {Event} */ e) => { e.preventDefault(); try { await f(e); } catch (x) { say(/** @type {Error} */ (x).message); } });
const SAID = /** @type {Record<string, string>} */ ({ NONE: 'No deal yet.', AWAITING_WITNESS: 'Waiting for your friend to accept. Nothing counts until they do.', ACTIVE: 'The deal is on.', FINAL_WARNING: 'Final warning. After 24 hours your friend may open the photo.', RELEASED: 'You kept your word. VAULT destroyed its half of the key.', REVEALED: 'Your friend may open the photo now. Quit still destroys the key.', QUIT: 'You quit. VAULT destroyed its half of the key. The unreadable file stays in Box until you delete it.', DECLINED: 'Your friend said no. VAULT destroyed its half of the key.' });

let door = '', again = /** @type {any} */ (0);
async function refresh() {
  const me = await call('auth/me'); door = me.witnessUrl; show('standIn', me.standIn); show('gate', !me.in); show('codeRow', !me.claimed); $('gateTitle').textContent = me.claimed ? 'Log in' : 'First visit: choose a passphrase';
  if (!me.in) { show('now', false); show('make', false); return; }
  const c = await call('owner/contract'), over = ['NONE', 'RELEASED', 'REVEALED', 'QUIT', 'DECLINED'].includes(c.phase);
  clearTimeout(again); if (c.endingPending) again = setTimeout(() => refresh().catch(() => {}), 20000); // staying awake while the ending is not in Box yet
  show('pending', c.endingPending); show('silent', c.boxSilent && !c.endingPending); show('broken', c.damaged); show('saved', c.checkpoints !== 0); $('savedText').textContent = c.checkpoints === null ? 'Fly did not say how many checkpoints there are, so there may be one.' : 'Checkpoints: ' + c.checkpoints + '.';
  show('now', true); show('make', over); $('phase').textContent = SAID[c.phase] + (c.warningEndsAt ? ' It ends ' + new Date(c.warningEndsAt).toLocaleString() + '.' : '');
  $('days').replaceChildren(...c.dates.map((/** @type {string} */ d, /** @type {number} */ i) => { const li = document.createElement('li'); li.textContent = d + ': ' + c.results[i].toLowerCase(); return li; }));
  const open = c.dates.map((/** @type {string} */ d, /** @type {number} */ i) => ({ d, i })).filter((/** @type {{i: number}} */ { i }) => i === c.day - 1 || c.results[i] === 'MISSED');
  show('proofForm', c.terms?.proof === 'WITNESS' && ['ACTIVE', 'FINAL_WARNING'].includes(c.phase) && open.length > 0);
  $('proofDay').replaceChildren(...open.reverse().map((/** @type {{d: string, i: number}} */ { d, i }) => new Option(i === c.day - 1 ? 'Today, ' + d : d + ' (I could not reach VAULT)', i === c.day - 1 ? '' : String(i))));
}

on('gateForm', 'submit', async () => { const pass = $('pass').value; $('codeRow').hidden ? await call('auth/login', { pass }) : await call('auth/claim', { code: $('code').value, pass }); $('gateForm').reset(); say('You are in.'); await refresh(); });
on('proofForm', 'submit', async () => { const day = $('proofDay').value; await call('owner/proof', { text: $('proofText').value, ...(day ? { day: Number(day) } : {}) }); $('proofForm').reset(); say('Handed in. Your friend decides.'); await refresh(); });
on('proofKind', 'change', async () => show('github', $('proofKind').value === 'GITHUB'));
let armed = false;
on('quit', 'click', async () => {
  if (!armed) { armed = true; $('quit').textContent = 'Press again to quit'; setTimeout(() => { armed = false; $('quit').textContent = 'Quit'; }, 6000); return; }
  const r = await call('owner/quit'); armed = false; $('quit').textContent = 'Quit'; show('invite', false); await refresh();
  say(r.marked ? 'Done. The key is destroyed on VAULT, and the ending is recorded in Box.' : 'The key is destroyed on VAULT. The ending is not in Box yet. Keep this page open.');
});

/** Draws the photo smaller, which also drops its location and camera data. @param {ImageBitmap} img @param {number} max */
function draw(img, max) { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return { c, g }; }
/** @param {ImageBitmap} img */
function squares(img) { const { c, g } = draw(img, 12), px = g.getImageData(0, 0, c.width, c.height).data, rgb = new Uint8Array(c.width * c.height * 3); for (let i = 0; i < rgb.length; i++) rgb[i] = px[Math.floor(i / 3) * 4 + i % 3]; return { c, w: c.width, h: c.height, rgb: btoa(String.fromCharCode(...rgb)) }; }
on('photo', 'change', async () => { const f = $('photo').files[0]; if (!f) return; const s = squares(await createImageBitmap(f)), p = $('preview'); p.width = s.w; p.height = s.h; p.style.width = '180px'; p.getContext('2d').drawImage(s.c, 0, 0); p.hidden = false; });

on('makeForm', 'submit', async () => {
  say('Locking the photo in this browser.');
  const img = await createImageBitmap($('photo').files[0]), blob = await new Promise(r => draw(img, 1600).c.toBlob(r, 'image/jpeg', 0.85)), { id, V } = await call('owner/draft'), W = newShare(), { w, h, rgb } = squares(img);
  const box = toB64(await lock(fromB64(V), W, id, new Uint8Array(await /** @type {Blob} */ (blob).arrayBuffer()))), hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(await proofOf(W, id))));
  const confirm = Object.fromEntries(['mine', 'silly', 'nobodyElse', 'notIntimate'].map(k => [k, $(k).checked]));
  await call('owner/propose', { id, box, picture: { w, h, rgb }, check: [...hash].map(b => b.toString(16).padStart(2, '0')).join(''), terms: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, days: Number($('dayCount').value), missLimit: Number($('missLimit').value), proof: $('proofKind').value, target: Number($('target').value), repo: $('repo').value.trim(), confirm } });
  $('link').textContent = (door || location.origin) + '/w#' + id + '.' + toB64(W); show('invite', true); $('makeForm').reset(); $('preview').hidden = true; await refresh(); $('invite').scrollIntoView(); say('Locked. Send the link to your friend.');
});
on('copy', 'click', async () => { await navigator.clipboard.writeText($('link').textContent); say('Copied. It is not saved anywhere else.'); });
refresh().catch(e => say(e.message));
