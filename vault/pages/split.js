// @ts-check
// The split key. Runs in the owner's browser, in the witness's browser and in the tests. Never on VAULT with W in hand.
// V comes from VAULT. W is made in the owner's browser and travels only after the # of the witness link, which browsers never send.
const enc = new TextEncoder(), MAGIC = enc.encode('RE1');
/** @typedef {Uint8Array<ArrayBuffer>} Bytes */
/** @returns {Bytes} */
export const newShare = () => crypto.getRandomValues(new Uint8Array(32));
/** @param {Uint8Array} b */
export const toB64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); };
/** @param {string} s @returns {Bytes} */
export const fromB64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));

/** @param {Bytes} secret @param {string} id @param {string} info @returns {Promise<Bytes>} */
async function derive(secret, id, info) {
  const k = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(id), info: enc.encode(info) }, k, 256));
}
/** @param {Uint8Array} V @param {Uint8Array} W @param {string} id */
async function photoKey(V, W, id) {
  if (V.length !== 32 || W.length !== 32) throw new Error('both shares must be 32 bytes');
  const both = new Uint8Array(64); both.set(V); both.set(W, 32);
  return crypto.subtle.importKey('raw', await derive(both, id, 'ransom-elf photo v1'), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
/** Shows that a browser holds W without showing W. VAULT keeps only a hash of this. @param {Bytes} W @param {string} id */
export const proofOf = async (W, id) => toB64(await derive(W, id, 'ransom-elf witness v1'));

/** @param {Uint8Array} V @param {Uint8Array} W @param {string} id @param {Bytes} plain @returns {Promise<Bytes>} */
export async function lock(V, W, id, plain) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(id) }, await photoKey(V, W, id), plain));
  const out = new Uint8Array(15 + c.length); out.set(MAGIC); out.set(iv, 3); out.set(c, 15); return out;
}
/** @param {Uint8Array} V @param {Uint8Array} W @param {string} id @param {Bytes} box @returns {Promise<Bytes>} */
export async function unlock(V, W, id, box) {
  if (MAGIC.some((b, i) => box[i] !== b)) throw new Error('not a sealed photo');
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.slice(3, 15), additionalData: enc.encode(id) }, await photoKey(V, W, id), box.slice(15)));
}
