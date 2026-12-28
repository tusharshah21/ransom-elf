// Talks to NIBS through the real page, microphone, ELF server and speakers. With no address, Deepgram, Pinecone and Gemini are a MOCK gateway on this
// computer, so it proves the wiring and nothing about the partners. Use: node scripts/talk-play.mjs [address of ELF] [tries]. Needs a build in dist.
// With an address, set MIC to a WAV file of somebody speaking for under 3 seconds; it is played into the microphone.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
const real = process.argv[2], tries = Number(process.argv[3] ?? 3), ok = m => console.log('ok  ' + m), errors = []; let kid, gw, base = real, said = 'I was too tired', words = [], pine = [], down = false, distress = false;
const beep = s => { const n = 16000 * s, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.sin(i / 8) * 9000 * Math.abs(Math.sin(i / 1500)), 44 + i * 2); return b; };
if (!real) {
  gw = createServer(async (q, r) => {
    const parts = []; for await (const c of q) parts.push(c); const body = Buffer.concat(parts), u = q.url, send = v => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(v)); };
    if (u.endsWith('/list')) return send({ connections: ['deepgram', 'pinecone', 'gemini'].map(p => ({ provider: p, gateway_base_url: 'http://127.0.0.1:18190/' + p })) }); if (down) { r.statusCode = 503; return r.end(); }
    if (u.includes('/listen')) { assert.ok(body.length > 200); return send({ results: { channels: [{ alternatives: [{ transcript: said }] }] } }); } if (u.includes('/speak')) return r.end(beep(2));
    if (u.includes('/indexes/')) { const b = JSON.parse(body); pine.push([u.split('/').at(-1), b]); return send(b.namespace === 'archive' ? { matches: [{ score: 0.95, metadata: { number: 1, name: 'Too Tired' } }] } : { matches: [] }); }
    if (u.includes('/embed')) return send({ data: JSON.parse(body).inputs.map(i => ({ values: /tired|neend/.test(i.text) ? [1, 0] : [0, 1] })) }); words.push(JSON.parse(JSON.parse(body).contents[0].parts[0].text)); return send({ candidates: [{ content: { parts: [{ text: JSON.stringify({ line: words.at(-1).repeat ? 'Again? On ' + words.at(-1).old_date + ' it was fresher. Shoes on.' : 'Tired. Of what, the sofa? Shoes on.', distress }) }] } }] });
  }).listen(18190, '127.0.0.1');
  kid = spawn(process.execPath, ['elf/server.ts'], { env: { ...process.env, PORT: '18182', HOST: '127.0.0.1', GATEWAY: 'http://127.0.0.1:18190', VISITOR_FILE: 'on', USAGE: join(mkdtempSync(join(tmpdir(), 'nibs-')), 'u.json') }, stdio: 'inherit' }); base = 'http://127.0.0.1:18182/'; await new Promise(r => setTimeout(r, 1500));
}
const sorted = v => v.map(Math.round).sort((x, y) => x - y);
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', ...(process.env.MIC ? ['--use-file-for-fake-audio-capture=' + process.env.MIC] : [])] });
try {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['microphone'] })).newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/503|429/.test(m.text())) errors.push(m.text()); });
  const told = []; p.on('response', async r => { if (r.url().endsWith('/api/plea')) told.push(await r.json().catch(() => null)); });
  await p.goto(base); await p.waitForFunction(() => window.elf?.renderer.info.render.frame > 20, null, { timeout: 60e3 }); await p.mouse.click(5, 5); await p.waitForTimeout(500);
  const phone = p.getByRole('button', { name: 'Hold to plead' }), cap = () => p.locator('#caption').innerText(), hold = async ms => { await phone.focus(); await p.keyboard.down('Enter'); await p.waitForTimeout(ms); await p.keyboard.up('Enter'); };
  const press = async ms => { const q = await phone.boundingBox(); await p.mouse.move(q.x + q.width * 0.55, q.y + q.height * 0.6); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); };
  await p.waitForTimeout(3000); await press(900); assert.match(await cap(), /Deepgram.*Google/s); if (!real) assert.match(await cap(), /at Pinecone, under a random number\. Deleted when you leave, after 24 hours at most/); assert.equal(await p.evaluate(() => elf.clips().length), 0); if (!real) assert.equal(words.length, 0); ok('the first lift records nothing and says where a recording goes');
  await p.screenshot({ path: 'docs/shots/24-notice.jpg', type: 'jpeg', quality: 88 });
  const heardAt = () => p.evaluate(() => ({ react: elf.timing.react - elf.timing.release, sound: elf.timing.sound - elf.timing.release }));
  await p.waitForTimeout(2500); await press(2800); await p.waitForFunction(() => elf.tapes().length === 1, null, { timeout: 25e3 }); await p.waitForFunction(() => elf.timing.sound > 0, null, { timeout: 25e3 }); const t = await heardAt(); assert.ok(t.react < 200, 'reaction took ' + t.react); assert.ok(await p.evaluate(() => elf.clips()[0].size > 500)); await p.waitForTimeout(3500); ok('hold, speak, let go: he moves within 200 ms, answers aloud, and a patch and a tape appear'); console.log('    label: ' + await p.locator('#mock').innerText());
  if (!real) {
    said = 'mujhe neend aa rahi thi'; await hold(2000); await p.waitForFunction(() => /^TAPE, /.test(document.querySelector('#caption').textContent), null, { timeout: 25e3 }); assert.match(await cap(), /TAPE, \d+ \w+: "I was too tired"/); await p.waitForFunction(() => /Again\? On \d+ \w+/.test(document.querySelector('#caption').textContent), null, { timeout: 15e3 }); assert.equal(await p.evaluate(() => elf.tapes().length), 1); assert.equal(words.at(-1).repeat, true); await p.waitForTimeout(4500); ok('the same excuse in Hinglish plays the real old recording, then he quotes its date');
    distress = true; said = 'it is all black and nobody would notice'; await hold(1500); await p.waitForFunction(() => /dropping the act/.test(document.querySelector('#caption').textContent), null, { timeout: 15e3 }); distress = false; assert.equal(await p.evaluate(() => elf.tapes().length), 1); ok('distress seen by the model: fixed words, no tape');
    down = true; await hold(1500); await p.waitForFunction(() => /line is terrible/.test(document.querySelector('#caption').textContent), null, { timeout: 15e3 }); await p.evaluate(() => elf.hear('it was raining')); await p.waitForFunction(() => elf.tapes().length === 2); assert.match(await p.locator('#mock').innerText(), /MOCK words, voice/); down = false; ok('every service down: typing still works and the label says what is not real');
  } else {
    const all = [{ ...t, told: told.at(-1) }]; await p.screenshot({ path: 'docs/shots/25-spoken.jpg', type: 'jpeg', quality: 88 });
    for (let i = 1; i < tries; i++) { // a new visitor every time, so nobody repeats an excuse
      const q = await (await b.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['microphone'] })).newPage(); q.on('response', async r => { if (r.url().endsWith('/api/plea')) told.push(await r.json().catch(() => null)); });
      await q.goto(base); await q.waitForFunction(() => window.elf?.renderer.info.render.frame > 20, null, { timeout: 60e3 }); await q.keyboard.press('Shift'); await q.waitForTimeout(3000); const h = q.getByRole('button', { name: 'Hold to plead' }), hold = async ms => { const x = await h.boundingBox(); await q.mouse.move(x.x + x.width * 0.55, x.y + x.height * 0.6); await q.mouse.down(); await q.waitForTimeout(ms); await q.mouse.up(); };
      await hold(1200); await q.waitForTimeout(2500); await hold(2800); await q.waitForFunction(() => elf.timing.sound > 0, null, { timeout: 40e3 }).catch(() => {}); all.push({ ...await q.evaluate(() => ({ react: elf.timing.react - elf.timing.release, sound: elf.timing.sound ? elf.timing.sound - elf.timing.release : NaN })), told: told.at(-1) }); await q.context().close(); await new Promise(r => setTimeout(r, 3000));
    }
    for (const x of all) console.log(Math.round(x.react) + ' ms to move, ' + Math.round(x.sound) + ' ms to first sound; heard "' + x.told?.heard + '"; NIBS: "' + x.told?.line + '" ' + JSON.stringify(x.told?.real) + ' ' + JSON.stringify(x.told?.ms));
    for (const k of ['react', 'sound']) { const v = sorted(all.map(x => x[k]).filter(Number.isFinite)); console.log(k + ' ms after release: median ' + v[Math.floor(v.length / 2)] + ', worst ' + v.at(-1) + ', measured ' + v.length + ' of ' + all.length); }
  }
  if (!real) { const up = pine.filter(x => x[0] === 'upsert'); assert.ok(up.length >= 1); assert.ok(up.every(x => x[1].namespace === 'visitors' && !/audio|webm/.test(JSON.stringify(x[1].vectors[0].metadata)))); await p.goto('about:blank'); for (let i = 0; i < 20 && !pine.some(x => x[0] === 'delete' && x[1].filter.visit); i++) await new Promise(r => setTimeout(r, 250)); assert.ok(pine.some(x => x[0] === 'delete' && x[1].filter.visit?.$eq === up[0][1].vectors[0].metadata.visit)); ok('words and time were filed under a random number, and leaving the page deletes them'); }
  assert.deepEqual(errors, []); ok('no page errors');
} finally { await b.close(); kid?.kill(); gw?.close(); gw?.closeAllConnections(); }
