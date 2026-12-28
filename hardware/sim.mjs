// SIMULATOR: draws the board's 8 by 13 lights, red LED and button on a page. The frames come from the real board program (board/python/main.py), through the real relay. The visitor is a script.
// node hardware/sim.mjs, then open http://127.0.0.1:5304. It talks to nothing but itself.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { relay } from './relay.ts';

const PORT = 5304, handle = relay(), day = { phase: 'ACTIVE', day: 2, days: 7, misses: 0, left: 50000, mood: 'idle' };
/** A demo session, step by step. The clock is pretend, as it is on the page. */
const STEPS = [
  ['Nothing paired', null], ['Day 2, quiet evening', day], ['A new excuse', { ...day, mood: 'shifty', left: 9000 }], ['The same excuse again', { ...day, mood: 'glare', left: 3000 }], ['Ten minutes left', { ...day, mood: 'glare', left: 590 }], ['Last minute', { ...day, mood: 'glare', left: 58 }],
  ['Final warning', { ...day, phase: 'FINAL_WARNING', day: 5, misses: 3, mood: 'glare', left: 80000 }], ['Quiet, after a serious reply', { ...day, mood: 'quiet' }], ['Midnight passes, no news', { ...day, left: 1 }], ['ELF does not answer', { ...day, cut: true }], ['Released', { ...day, phase: 'RELEASED', left: null }], ['Quit', { ...day, phase: 'QUIT', left: null }],
];
let at = 0, auto = true, facts = null, told = 0, code = '', child = null, last = '', timer; const screens = new Set();
const post = (o, who = 'page') => handle(who, JSON.stringify(o)), send = () => { const s = 'data: ' + JSON.stringify({ frame: last, at, auto, code }) + '\n\n'; for (const r of screens) r.write(s); };
function tell() { clearTimeout(timer); if (!facts) return; const { cut, ...f } = facts; if (f.left > 1) f.left = Math.max(2, f.left - Math.round((Date.now() - told) / 1000)); if (facts.left === 1 && Date.now() - told > 3000) return; const a = post({ do: 'tell', code, demo: true, ...f }); if (a.body.end) return step(STEPS.length - 1); timer = setTimeout(tell, 5000); }
function board(c) { child?.kill(); const p = child = spawn(process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3'), ['-u', fileURLToPath(new URL('./board/python/main.py', import.meta.url)), '--sim', 'http://127.0.0.1:' + PORT, c]); let rest = ''; p.stdin.on('error', () => {}); p.on('error', e => console.error('Python did not start: ' + e.message)); p.stdout.on('data', d => { if (p !== child) return; const l = (rest + d).split(/\r?\n/); rest = l.pop(); if (l.length) { last = l.at(-1); send(); } }); }
/** Every step pairs again, so the filming speed and the quiet rule start fresh. */
function step(i) { at = i; facts = STEPS[i][1]; told = Date.now(); clearTimeout(timer); code = facts ? post({ do: 'pair', demo: true, film: true }, 'pair' + told).body.code : ''; tell(); board(code); send(); }
setInterval(() => { if (auto) step((at + 1) % STEPS.length); }, 20e3);

const PAGE = `<!doctype html><meta charset="utf-8"><title>NIBS, the body (simulator)</title><meta name="viewport" content="width=device-width"><style>
body{margin:0;background:#17120f;color:#f0e6d6;font:16px/1.4 system-ui;display:grid;justify-items:center;gap:18px;padding:22px}h1{font-size:18px;margin:0}
#board{background:#0d3b45;border-radius:16px;padding:26px;display:grid;gap:22px}#m{display:grid;grid-template-columns:repeat(13,30px);gap:9px;background:#06090d;padding:16px;border-radius:8px}#m i{width:30px;height:30px;border-radius:50%;background:#131a24}
.row{display:flex;gap:26px;align-items:center;justify-content:space-between}#led{width:26px;height:26px;border-radius:50%;background:#3d1210}#led.on{background:#ff3226;box-shadow:0 0 22px 6px #ff3226}
button{font:inherit;color:inherit;background:#3a2c24;border:1px solid #8b7461;border-radius:8px;padding:8px 12px}button[aria-pressed=true]{background:#8a2a22}button:focus-visible{outline:3px solid #ffd36b}#steps{display:flex;flex-wrap:wrap;gap:8px;max-width:640px;justify-content:center}</style>
<h1>SIMULATOR. Nothing here has run on the real board.</h1><div id="board"><div id="m" role="img" aria-label="8 by 13 lights"></div><div class="row"><span class="row"><span id="led"></span><span id="ledt">red LED off</span></span><button id="b">Hold one second: end the demo</button></div></div><p id="s" role="status"></p><div id="steps"></div>
<script>const $=q=>document.querySelector(q),m=$('#m');for(let i=0;i<104;i++)m.append(document.createElement('i'));const go=(p,o)=>fetch(p,{method:'POST',body:JSON.stringify(o)});
const names=${JSON.stringify(STEPS.map(s => s[0]))};names.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>go('/step',i);$('#steps').append(b)});
let t=0;const b=$('#b'),down=()=>{if(!t){go('/press',1);t=setInterval(()=>go('/press',1),100)}},up=()=>{clearInterval(t);t=0};b.onpointerdown=down;b.onpointerup=b.onpointerleave=b.onblur=up;b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();down()}};b.onkeyup=up;
new EventSource('/frames').onmessage=e=>{const d=JSON.parse(e.data),f=d.frame;if(!f)return;for(let i=0;i<104;i++){const v=+f[i];m.children[i].style.cssText=v?'background:rgba(90,170,255,'+(.2+v*.114)+');box-shadow:0 0 '+v*2+'px rgba(70,150,255,.7)':''}const on=f[104]==='1';$('#led').className=on?'on':'';$('#ledt').textContent='red LED '+(on?'on':'off');const s='Step: '+names[d.at]+'. Board says: '+f.slice(106)+'. Code: '+(d.code||'none')+(d.auto?'. Moving on by itself':'');if($('#s').textContent!==s)$('#s').textContent=s;[...$('#steps').children].forEach((x,i)=>x.setAttribute('aria-pressed',i===d.at))}</script>`;

createServer(async (q, r) => {
  let s = ''; for await (const c of q) if ((s += c).length > 1000) return r.writeHead(413).end();
  if (q.method === 'POST' && q.url === '/api/board') { if (facts?.cut) return r.writeHead(503).end(); const a = handle('board', s); return r.writeHead(a.code, { 'content-type': 'application/json' }).end(JSON.stringify(a.body)); }
  if (q.method === 'POST' && q.url === '/press') { if (child?.stdin.writable) child.stdin.write('x\n'); return r.end(); }
  if (q.method === 'POST' && q.url === '/step') { const i = Number(s); if (STEPS[i]) { auto = false; step(i); } return r.end(); }
  if (q.url === '/frames') { r.writeHead(200, { 'content-type': 'text/event-stream' }); screens.add(r); q.on('close', () => screens.delete(r)); return send(); }
  r.writeHead(q.url === '/' ? 200 : 404, { 'content-type': 'text/html' }).end(q.url === '/' ? PAGE : 'not here');
}).listen(PORT, '127.0.0.1', () => { step(0); console.log('Simulator: http://127.0.0.1:' + PORT); });
process.on('exit', () => child?.kill()); process.on('SIGINT', () => process.exit()); process.on('SIGTERM', () => process.exit());
