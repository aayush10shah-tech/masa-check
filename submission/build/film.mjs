// Records the demo: the real page in a phone-sized frame, timed to work/timeline.json, with cards beside it.
// Needs the page served at BASE (the repository root) and CAM, a video file Chrome uses as the camera.
// Writes work/frames/*.jpg, work/frames.txt (ffmpeg concat list) and ../screenshots/*.png.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const base = process.env.BASE ?? 'http://localhost:8773/', stills = process.argv.includes('--stills');
const tl = JSON.parse(readFileSync('work/timeline.json', 'utf8')), S = Object.fromEntries(tl.scenes.map((s) => [s.scene, s]));
const products = JSON.parse(readFileSync('../../data/products.json', 'utf8')), stats = JSON.parse(readFileSync('../../data/stats.json', 'utf8'));
const listOf = (brand, folic) => products.find((p) => p.b.startsWith(brand) && p.k === 'tortilla' && p.f === folic).i;
const WITH = listOf('Tortillas Santos', 1), WITHOUT = listOf('El Comal', 0);
const W = 1280, H = 720, DPR = 1.5;
rmSync('work/frames', { recursive: true, force: true }); mkdirSync('work/frames', { recursive: true }); mkdirSync('../screenshots', { recursive: true });

const b = await chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${process.env.CAM}`] });

// Two labels to photograph, drawn from the USDA list
const art = await b.newPage({ viewport: { width: 900, height: 620 }, deviceScaleFactor: 1.5 });
for (const [name, blur, contrast] of [['sharp', 0.4, 0.95], ['blurry', 4.2, 0.6]]) {
  await art.setContent(`<body style="margin:0;height:620px;display:grid;place-items:center;background:#8d7a58;perspective:1500px;filter:blur(${blur}px) contrast(${contrast})"><div style="width:640px;padding:34px 38px;background:linear-gradient(110deg,#fffdf4,#ddd6c2);color:#1c1c1c;transform:rotateY(-10deg) rotate(-1.5deg);font:27px/1.35 Arial"><b>INGREDIENTS:</b> ${WITH}</div>`);
  await art.screenshot({ path: `work/${name}.jpg`, type: 'jpeg', quality: 85 });
}
await art.close();

const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, locale: 'en-US', permissions: ['camera'] });
const p = await c.newPage(), cdp = await c.newCDPSession(p), frames = [];
cdp.on('Page.screencastFrame', (f) => {
  const file = `frames/${String(frames.length).padStart(5, '0')}.jpg`;
  writeFileSync(`work/${file}`, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp, file]);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await p.route('**/stage', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><link rel="stylesheet" href="${base}styles.css"><style>
  body { margin: 0; padding: 0; max-width: none; width: ${W}px; height: ${H}px; overflow: hidden; background: #fff; }
  #phone { position: absolute; left: 86px; top: 28px; width: 392px; height: 660px; border: 9px solid #111; border-radius: 30px; }
  #side, #card { position: absolute; color: #111; display: flex; flex-direction: column; justify-content: center; gap: 24px; box-sizing: border-box; }
  #side { left: 560px; top: 28px; width: 650px; height: 530px; } #card { inset: 0; background: #fff; padding: 36px 86px 130px; }
  #card:empty { display: none; }
  .t1 { font-size: 132px; line-height: 1; font-weight: 900; letter-spacing: -.02em; } .t2 { font-size: 56px; line-height: 1.12; font-weight: 800; letter-spacing: -.01em; text-wrap: balance; } .t3 { font-size: 33px; line-height: 1.3; font-weight: 500; text-wrap: balance; } .t4 { font-size: 22px; font-weight: 500; }
  .row { opacity: 0; transition: opacity .3s; } .row.on { opacity: 1; }
  .rule { border-top: 14px solid #111; } mark { background: #ffc814; color: inherit; padding: 0 .12em; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 44px; } .two div { border-top: 14px solid #111; border-bottom: 2px solid #111; padding: 16px 0; font: 500 25px/1.42 Archivo, sans-serif; text-transform: uppercase; }
  .two mark { background: none; padding: 0; margin: 0; font-weight: inherit; } .two.found mark { background: #ffc814; box-shadow: 0 0 0 5px #ffc814; font-weight: 800; } .two .off { transition: opacity .3s; } .two.found .off { opacity: .3; }
  .grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 12px; } .grid i { height: 74px; border: 3px solid #111; display: block; } .grid i.on { background: #ffc814; }
  .bars { display: grid; grid-template-columns: 330px 1fr 170px; gap: 16px 26px; align-items: center; font-size: 34px; font-weight: 700; } .bars span { height: 34px; border: 3px solid #111; display: block; } .bars i { display: block; height: 100%; background: #111; }
  #cap { position: absolute; z-index: 9; right: 70px; bottom: 34px; width: max-content; max-width: 640px; background: #111; color: #fff; font: 600 23px/1.35 Archivo, sans-serif; padding: 8px 18px; text-align: center; text-wrap: balance; }
  #card:not(:empty) ~ #cap { right: 50%; transform: translateX(50%); max-width: 1060px; } #cap:empty { display: none; }
  </style><iframe id="phone" src="${base}" allow="camera"></iframe><div id="side"></div><div id="card"></div><div id="cap"></div>` }));
await p.goto(base + 'stage'); const f = p.frames().find((x) => x.url() === base) ?? await (await p.$('#phone')).contentFrame();
await f.waitForSelector('[data-ready]', { state: 'attached' });
await f.addStyleTag({ content: 'html { scrollbar-width: none; }' });
const card = (html) => p.evaluate((h) => { document.getElementById('card').innerHTML = h; }, html), side = (html) => p.evaluate((h) => { document.getElementById('side').innerHTML = h; }, html);
const on = (i) => p.evaluate((k) => document.querySelectorAll('.row')[k]?.classList.add('on'), i);
const top = () => f.evaluate(() => { document.getElementById('stop').click(); document.getElementById('result').hidden = true; document.getElementById('matches').hidden = true; document.getElementById('q').value = ''; scrollTo(0, 0); });
const click = (sel) => f.evaluate((q) => document.querySelector(q).click(), sel);
const verdict = () => f.evaluate(() => document.querySelector('#result .verdict')?.innerText.replace(/\s+/g, ' '));
const photo = async (name) => { await f.locator('#photo').setInputFiles(`work/${name}.jpg`); await f.waitForSelector('#result .verdict', { timeout: 30000 }); };
const shot = async (name) => { await p.evaluate(() => { document.getElementById('cap').style.visibility = 'hidden'; }); await p.screenshot({ path: `../screenshots/${name}.png` }); await p.evaluate(() => { document.getElementById('cap').style.visibility = ''; }); };
const mark = (s) => s.replace(/folic acid/i, (m) => `<mark>${m}</mark>`);

// Load the text reader before filming, and check what it says about the two labels
await photo('sharp'); const v1 = await verdict(); await photo('blurry'); const v2 = await verdict(); console.log(v1, '|', v2);
if (!/ Listed$/.test(v1) || !/tell$/.test(v2)) throw new Error('unexpected reading');
await top();

const caps = [];
for (const s of tl.scenes) for (const l of s.lines) {
  const parts = l.text.match(/[^.?!]+[.?!]+(\s|$)/g)?.map((x) => x.trim()) ?? [l.text], merged = [];
  for (const x of parts) (merged.length && (merged.at(-1) + x).length < 80) ? merged.push(merged.pop() + ' ' + x) : merged.push(x);
  const total = merged.join('').length; let t = l.start;
  for (const x of merged) { const d = (l.end - l.start) * x.length / total; caps.push({ a: t, z: t + d, x }); t += d; }
}
const pair = `<div class="two"><div>${mark(WITH)}</div><div class="off">${WITHOUT}</div></div><p class="t4">Text from USDA FoodData Central</p>`;
await card(pair);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W * DPR, maxHeight: H * DPR });
await p.waitForTimeout(400);
const t0 = performance.now(), wall0 = Date.now() / 1000;
// --stills skips the waits and saves a picture at every step, to check the layout
let still = 0;
const at = async (t) => { if (stills) { await p.waitForTimeout(500); await p.screenshot({ path: `work/still-${String(still++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 70, scale: 'css' }); return; } const w = t0 + t * 1000 - performance.now(); if (w > 0) await p.waitForTimeout(w); };
const line = (scene, i) => S[scene].lines[i].start, end1 = (scene, i) => S[scene].lines[i].end;
await p.evaluate(([list, fixed]) => {
  const el = document.getElementById('cap'), s = performance.now(); let n = 0;
  if (fixed) { setInterval(() => { el.textContent = list[n++ % list.length].x; }, 500); return; }
  setInterval(() => { const t = (performance.now() - s) / 1000, k = list.find((q) => t >= q.a && t < q.z + 0.15), x = k ? k.x : ''; if (el.textContent !== x) el.textContent = x; }, 60);
}, [caps, stills]);

await at(line('hook', 1)); await p.evaluate(() => document.querySelector('.two').classList.add('found'));
await at(S.title.start); await card('<div class="t1">Masa Check</div><div class="rule"></div><div class="t2">Does your masa have folic acid?</div><div class="t3">Aayush Shah, HackTheCure 2026</div>');
await at(S.problem.start); await card('<div class="t2 row">The spine closes in the first month of pregnancy.</div><div class="t2 row">Enriched wheat flour has had folic acid since 1998. Corn masa was left out.</div>');
await on(0); await at(line('problem', 1)); await on(1);
await at(line('problem', 2)); await card(`<div class="t2">Packs with folic acid, 111 stores</div><div class="bars">${[['Masa flour', 25, 50], ['Tostadas', 3, 88], ['Corn tortillas', 2, 178]].map(([n, a, z]) => `<div>${n}</div><span><i style="width:${100 * a / z}%"></i></span><div>${a} of ${z}</div>`).join('')}</div><p class="t4">Bustrak and others, Birth Defects Research, 2026. California, Georgia and Texas.</p>`);

await at(S.scan.start); await card(''); await side('<div class="t2">Scan the barcode</div><div class="t3">1,209 masa and tortilla products from USDA, stored in the page.</div><div class="t4">Demo: the camera picture is a barcode drawn on a computer.</div>'); await shot('01-start');
await at(end1('scan', 0) - 1.6); await click('#scan');
await f.waitForSelector('#result:not([hidden])', { timeout: 15000 }).catch(() => console.log('SCAN DID NOT FINISH'));
await p.waitForTimeout(700); await shot('02-scan');
await at(S.old.start); await top(); await side('<div class="t2">Every answer shows its date</div><div class="t3">A record from years ago can\'t tell you what is on the shelf today.</div>');
await at(line('old', 0) + 0.2); await f.locator('#q').pressSequentially('maseca instant corn', { delay: stills ? 0 : 75 });
await at(line('old', 1) - 0.4); await f.evaluate(() => { const x = [...document.querySelectorAll('#matches button')].find((e) => /25 lbs/.test(e.textContent)); (x ?? document.querySelector('#matches button')).click(); });
await p.waitForTimeout(700); await shot('03-old-record');
await at(S.photo.start); await top(); await side('<div class="t2">Photograph the ingredients</div><div class="t3">The phone reads the text itself. Nothing is uploaded.</div><div class="t4">Demo: a label drawn from USDA text, not a real pack.</div>');
await at(line('photo', 0) + 0.8); await photo('sharp'); await p.waitForTimeout(700); await shot('04-photo');
await at(S.blur.start); await top(); await side('<div class="t2">It would rather say "can\'t tell" than guess</div><div class="t3 row">96 drawn labels: <b>60 right, 36 can\'t tell, 0 wrong</b></div>');
await at(line('blur', 0) + 0.3); await photo('blurry'); await p.waitForTimeout(500); await shot('05-blurry');
await at(line('blur', 1)); await on(0);
await at(S.spanish.start); await side('<div class="t2">En español también</div><div class="t3">Packs that list it, and a note to the maker.</div>');
await click('[data-lang=es]'); await f.evaluate(() => { const q = document.getElementById('q'); q.value = '037297921251'; document.getElementById('form').requestSubmit(); });
await p.waitForTimeout(900); await shot('06-spanish');
await at(line('spanish', 0) + 3.6); await f.evaluate(() => document.querySelector('#result h3').scrollIntoView({ behavior: 'smooth', block: 'center' }));

await at(S.finding.start); await click('[data-lang=en]'); const n = stats.changed.length;
await card(`<div class="t2">Labels are changing right now</div><div class="grid">${'<i></i>'.repeat(n)}</div><div class="t3 row">${n} corn barcodes: no folic acid in the older USDA record, folic acid in the newer one. 0 went the other way.</div><p class="t4 row">Records dated 2025 and 2026. All ${n} from Old El Paso and Mexican Original.</p>`);
await at(line('finding', 1)); await on(0); await p.evaluate(() => document.querySelectorAll('.grid i').forEach((e, i) => setTimeout(() => e.classList.add('on'), i * 110)));
await at(line('finding', 1) + 4.5); await on(1); await shot('07-finding');
const corn = ['flour', 'tortilla', 'tostada'], old = corn.reduce((s, k) => s + stats.by_record_year['to 2023'][k].n, 0), all = corn.reduce((s, k) => s + stats.kinds[k].n, 0);
await at(line('finding', 2)); await card(`<div class="t2">${old} of ${all} corn records are from 2023 or earlier</div><div class="rule"></div><div class="t3">A barcode lookup alone can give an old answer. Masa Check shows the date and reads the pack.</div>`);
await at(S.plan.start); await card('<div class="t2">No server and no account</div><div class="t2 row">Next: real packs, a Spanish check, then clinics</div><p class="t4 row">These are plans. Nobody outside the project has tested it yet.</p>');
await at(line('plan', 1)); await on(0); await on(1);
await at(S.limits.start); await card('<div class="t3">Not medical advice. Fortified masa does not replace a supplement.</div><div class="t3 row">Made with Claude Code. Synthetic voice.</div><div class="rule"></div><div class="t2 row" style="font-size:47px;white-space:nowrap"><mark>aayush10shah-tech.github.io/masa-check</mark></div>');
await at(line('limits', 1)); await on(0); await at(line('limits', 2)); await on(1);
await at(tl.duration + 0.6); await cdp.send('Page.stopScreencast');
if (stills) { await b.close(); process.exit(); }

const end = wall0 + tl.duration + 0.6, keep = frames.filter((x, i) => i === frames.length - 1 || frames[i + 1][0] > wall0);
let list = '';
keep.forEach(([t, file], i) => { const a = i ? Math.max(t, wall0) : wall0, z = i + 1 < keep.length ? keep[i + 1][0] : end; if (z > a) list += `file '${file}'\nduration ${(z - a).toFixed(4)}\n`; });
writeFileSync('work/frames.txt', list + `file '${keep.at(-1)[1]}'\n`);
console.log('frames', frames.length, 'kept', keep.length);
await b.close();
