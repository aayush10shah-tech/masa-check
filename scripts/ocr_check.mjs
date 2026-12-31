// Measures the photo reader: draws ingredient lists from the product data as printed labels, spoils them
// the way phone photos are spoiled, and runs the page's own reader on them.
// Usage: node scripts/ocr_check.mjs (page served at BASE, playwright-core and Chrome installed)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:8773/', N = Number(process.env.N ?? 12);
const products = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url)));
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const pick = (list, n) => { const a = [...new Map(list.map((p) => [p.i, p])).values()]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const corn = products.filter((p) => ['flour', 'tortilla', 'tostada'].includes(p.k) && p.i.length < 420);
const cases = [...pick(corn.filter((p) => p.f), N), ...pick(corn.filter((p) => !p.f), N)];
const LEVELS = { clear: [0, 0, 1], tilted: [12, 0.6, 0.8], blurred: [18, 1.7, 0.5], poor: [28, 2.2, 0.4] };   // degrees of tilt, blur in px, contrast
const FONTS = ['Arial', 'Arial Narrow', 'Verdana', 'Franklin Gothic Medium', 'Tahoma'];
if (process.env.OUT) mkdirSync(process.env.OUT, { recursive: true });

const b = await chromium.launch({ channel: 'chrome' });
const jobs = Object.entries(LEVELS).flatMap(([level, set]) => cases.map((p, i) => ({ level, set, p, i }))), out = [];
async function run(page) {
  const art = await b.newPage({ viewport: { width: 940, height: 560 }, deviceScaleFactor: 1.5 });
  for (let job; (job = jobs.shift());) {
    const { level, set: [tilt, blur, contrast], p, i } = job, caps = i % 2 ? 'uppercase' : 'none', side = i % 3 - 1;
    await art.setContent(`<body style="margin:0;height:560px;display:grid;place-items:center;background:#b9a98c;perspective:1500px;filter:blur(${blur}px) contrast(${contrast})">
      <div style="width:820px;padding:34px;background:linear-gradient(${100 + 20 * side}deg,#fff,#d9d4c8);color:#1c1c1c;transform:rotateY(${side * tilt}deg) rotateX(${tilt / 3}deg) rotate(${side * tilt / 8}deg);font:${19 + i % 4}px/1.3 '${FONTS[i % FONTS.length]}',Arial;text-transform:${caps}"><b></b> <span></span></div>`);
    await art.evaluate((s) => { const has = /^\W*ingredients/i.test(s); document.querySelector('b').textContent = has ? '' : 'Ingredients:'; document.querySelector('span').textContent = s; }, p.i);
    const shot = await art.screenshot({ type: 'jpeg', quality: 70 });
    if (process.env.OUT && i % 12 === 1) writeFileSync(`${process.env.OUT}/${level}-${i}.jpg`, shot);
    const r = await page.evaluate(async (b64) => {
      const blob = await (await fetch('data:image/jpeg;base64,' + b64)).blob(), t0 = performance.now();
      const { readPhoto } = await import('./ocr.js'), { readLabel } = await import('./reader.js');
      const x = await readPhoto(blob); return { ...readLabel(x.text, x.confidence), confidence: x.confidence, text: x.text, ms: performance.now() - t0 };
    }, shot.toString('base64'));
    out.push({ level, truth: p.f ? 'yes' : 'no', got: r.verdict, why: r.why, confidence: Math.round(r.confidence), ms: Math.round(r.ms), text: r.text.replace(/\s+/g, ' ') });
  }
}
const pages = [];                      // opened one at a time: small local servers drop bursts of requests
for (let i = 0; i < 3; i++) { const p = await b.newPage(); await p.goto(BASE); await p.waitForSelector('[data-ready]', { state: 'attached' }); pages.push(p); }
console.time('reads'); await Promise.all(pages.map(run)); console.timeEnd('reads'); await b.close();
const table = {};
for (const level of Object.keys(LEVELS)) { table[level] = {}; for (const truth of ['yes', 'no']) { const s = out.filter((x) => x.level === level && x.truth === truth); table[level]['folic acid ' + (truth === 'yes' ? 'on label' : 'not on label')] = { n: s.length, yes: s.filter((x) => x.got === 'yes').length, no: s.filter((x) => x.got === 'no').length, unsure: s.filter((x) => x.got === 'unsure').length }; } }
const ms = out.map((x) => x.ms).sort((a, z) => a - z);
const result = { note: 'Labels drawn on a computer from USDA ingredient lists, not photos of real packs.', levels: { tilted: 'up to 12 degrees, light blur', blurred: 'up to 18 degrees, blur, half contrast', poor: 'up to 28 degrees, strong blur, 40% contrast' }, table, medianSeconds: +(ms[ms.length >> 1] / 1000).toFixed(1) };
console.log(JSON.stringify(result, null, 1));
for (const x of out.filter((x) => x.truth !== x.got)) console.log(x.level, x.truth, '->', x.got, x.why, x.confidence, x.text.slice(0, 160));
writeFileSync(new URL('../data/ocr-check.json', import.meta.url), JSON.stringify(result, null, 1));
