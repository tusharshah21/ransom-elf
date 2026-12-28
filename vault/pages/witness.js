// @ts-check
import { fromB64, proofOf, unlock } from './split.js';
/** @param {string} id @returns {any} */
const $ = id => document.getElementById(id);
const say = (/** @type {string} */ t) => { $('say').textContent = t; }, show = (/** @type {string} */ id, /** @type {boolean} */ on) => { $(id).hidden = !on; }, KEY = 'witness';
// The half after the # is moved into this browser's storage, then wiped from the address bar. It is never sent.
const m = /^#([\w-]{1,40})\.([\w-]{43})$/.exec(location.hash); if (m) { localStorage.setItem(KEY, m[1] + '.' + m[2]); history.replaceState(null, '', '/w'); }
const [id, w] = (localStorage.getItem(KEY) ?? '.').split('.'), W = w ? fromB64(w) : null, proof = W ? await proofOf(W, id) : '';
const forget = (/** @type {string} */ t) => { localStorage.removeItem(KEY); for (const s of ['ask', 'judge', 'look']) show(s, false); $('phase').textContent = t; };
/** @param {string} act @param {object} [more] @returns {Promise<any>} */
async function call(act, more = {}) {
  const r = await fetch('/api/witness/' + act, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, proof, ...more }) }), v = await r.json();
  if (r.status === 404 || (r.status === 403 && v.error === 'NOT_YOURS')) { forget('This link no longer opens anything. This browser has deleted its half of the key.'); throw new Error(''); }
  if (!r.ok) throw new Error(v.error === 'STORAGE_DOWN' ? 'The storage did not answer. Nothing has changed. Try again later.' : v.error === 'SLOW_DOWN' ? 'Too many tries. Wait a minute.' : v.error === 'TOO_EARLY' ? 'Not yet. They still have time.' : 'VAULT said no: ' + v.error); return v;
}
const ENDED = /** @type {Record<string, string>} */ ({ RELEASED: 'They kept their word. There is nothing to see.', QUIT: 'Your friend quit. There is nothing to see.', DECLINED: 'You said no. Thank you for being honest.' });
async function refresh() {
  if (!W) { $('phase').textContent = 'Open the link your friend sent you.'; return; }
  const c = await call('state'); if (ENDED[c.phase]) return forget(ENDED[c.phase] + ' This browser has deleted its half of the key. Please delete the message with the link too.');
  const early = c.phase === 'FINAL_WARNING' && Date.now() < c.warningEndsAt;
  $('phase').textContent = c.phase === 'AWAITING_WITNESS' ? 'A friend picked you.' : 'Day ' + Math.max(c.day, 0) + ' of ' + c.days + '. Missed: ' + c.misses + ' of ' + c.missLimit + '.';
  show('ask', c.phase === 'AWAITING_WITNESS'); $('terms').textContent = c.terms.days + ' days. ' + c.terms.missLimit + ' missed days is the limit. ' + (c.terms.proof === 'GITHUB' ? 'GitHub commits are the proof.' : 'You decide each day whether they did it.');
  const todo = c.proofs.filter((/** @type {{ok: boolean | null}} */ p) => p.ok === null); show('judge', c.phase !== 'AWAITING_WITNESS' && todo.length > 0);
  $('proofs').replaceChildren(...todo.map((/** @type {{id: string, day: number, text: string}} */ p) => {
    const d = document.createElement('div'), q = document.createElement('p'); q.textContent = c.dates[p.day] + ': "' + p.text + '"'; d.append(q);
    for (const [t, ok] of /** @type {[string, boolean][]} */ ([['Yes, they did', true], ['No', false]])) { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', () => run(async () => { await call('review', { proofId: p.id, ok }); say('Noted.'); await refresh(); })); d.append(b); }
    return d;
  }));
  show('look', c.phase === 'FINAL_WARNING' || c.phase === 'REVEALED'); show('open', !early); $('when').textContent = early ? 'They have until ' + new Date(c.warningEndsAt).toLocaleString() + '. After that you may open it.' : 'You may open it. Nobody else can, and it will not be sent anywhere.';
}
const run = (/** @type {() => Promise<unknown>} */ f) => f().catch(e => say(e.message));
$('accept').addEventListener('click', () => run(async () => { await call('accept'); say('Thank you. It starts at midnight, their time. Keep this link.'); await refresh(); }));
$('decline').addEventListener('click', () => run(async () => { await call('decline'); await refresh(); }));
$('open').addEventListener('click', () => run(async () => {
  const r = await call('open'), img = await createImageBitmap(new Blob([await unlock(fromB64(r.V), /** @type {Uint8Array} */ (W), id, fromB64(r.box))], { type: 'image/jpeg' })), c = $('photo'); // opened here, in this browser, and nowhere else
  c.width = img.width; c.height = img.height; c.style.imageRendering = 'auto'; c.getContext('2d').drawImage(img, 0, 0); c.hidden = false; show('open', false); say('Be kind.');
}));
run(refresh);
