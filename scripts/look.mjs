// Ad hoc screenshots: node scripts/look.mjs out.png [WxH] [query] [js to run in page] [wait ms]
import { chromium } from 'playwright';
const [out, size = '1600x900', query = '', js = '', wait = '1500'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number), phone = width < 600;
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1 });
  page.on('pageerror', e => console.log('PAGEERROR', e.message)); page.on('console', m => { if (m.type() !== 'debug' && m.type() !== 'info') console.log(m.type(), m.text().slice(0, 600)); });
  await page.goto('http://127.0.0.1:5173/' + query); await page.waitForTimeout(4000);
  if (js) { const r = await page.evaluate(js); if (r !== undefined) console.log(JSON.stringify(r)); await page.waitForTimeout(Number(wait)); }
  await page.screenshot({ path: out });
  console.log(await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
} finally { await browser.close(); }
