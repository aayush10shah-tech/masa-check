import { T, REFS } from './strings.js';
import { byCode, isCode, code, search, packsWithFolic } from './find.js';
import { findFolic, readLabel } from './reader.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
const store = { get: () => { try { return localStorage.getItem('lang'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('lang', v); } catch { /* private mode */ } } };
const products = await (await fetch('data/products.json')).json();
let lang = store.get() ?? (navigator.language?.startsWith('es') ? 'es' : 'en');
let shown = null;                      // what the result area shows, so a change of language can redraw it
const t = (key, fill = {}) => T[lang][key].replace(/\{(\w+)\}/g, (_, k) => fill[k]);
const month = (d) => new Date(d + '-15T12:00').toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { month: 'long', year: 'numeric' });

// Survey of 111 stores, Bustrak and others 2026: packs with folic acid, packs found.
const SURVEY = [['flour', 25, 50], ['tostada', 3, 88], ['tortilla', 2, 178]];

function paint() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('shares').replaceChildren(...SURVEY.map(([k, a, b]) => {
    const bar = el('i'); bar.style.width = (100 * a / b) + '%';
    return el('tr', {}, el('th', { scope: 'row', textContent: t(k) }), el('td', { className: 'bar' }, el('span', {}, bar)), el('td', { textContent: t('of', { a, b }) }));
  }));
  $('refs').replaceChildren(...REFS.map(([name, href]) => el('li', {}, el('a', { href, textContent: name }))));
  if (shown) shown();
  if (!$('matches').hidden) list();
}

function marked(text) {
  const out = []; let at = 0;
  for (const [a, b] of findFolic(text).hits) { if (a < at) continue; out.push(text.slice(at, a), el('mark', { textContent: text.slice(a, b) })); at = b; }
  return [...out, text.slice(at)];
}
// Red is kept for evidence from 2024 on. An older record says what was true then, so its date goes in the verdict.
const verdictBar = (v, date) => el('p', { className: 'verdict ' + v + (date && date < '2024' ? ' old' : '') }, el('span', { textContent: date ? t('labelIn', { date: month(date) }) : t('label') }), el('strong', { textContent: t(v) }));
const button = (key, act, main) => el('button', { type: 'button', className: 'plain' + (main ? ' main' : ''), textContent: t(key), onclick: act });
const snap = () => $('photo').click();

function copyNote(name) {
  return button('copy', async (e) => {
    const b = e.currentTarget, text = t('note', { name });
    try { await navigator.clipboard.writeText(text); b.textContent = t('copied'); } catch { b.replaceWith(el('p', { textContent: text })); }
  });
}
function packs(kind) {
  const list = packsWithFolic(products, kind);
  return [el('h3', { textContent: t('packs') }),
    el('ul', { className: 'packs' }, ...list.map((p) => el('li', {}, el('span', { textContent: `${p.b}: ${p.n}` }), el('small', { textContent: month(p.d) })))),
    el('p', { className: 'src', textContent: t('packsNote') })];
}
function show(draw, move = true) {
  shown = () => { $('result').hidden = false; $('result').replaceChildren(...draw().flat().filter(Boolean)); };
  shown();
  if (move) { $('result').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('result').focus({ preventScroll: true }); }
}

function showProduct(p) {
  const v = p.f ? 'yes' : 'no', name = `${p.b} ${p.n}`;
  show(() => [
    el('p', { className: 'what', textContent: `${p.b}: ${p.n}${p.w ? ', ' + p.w : ''}` }), verdictBar(v, p.d),
    el('p', {}, t(p.f ? 'recordYes' : 'record', { date: month(p.d) }), ' ', p.f ? null : t('look')),
    el('div', { className: 'acts' }, button('snap', snap, true), p.f ? null : copyNote(name)),
    el('p', { className: 'list' }, el('b', { textContent: t('ingredients') + ': ' }), ...marked(p.i)),
    ...(p.f ? [] : packs(p.k))]);
}
function showUnknown(c) {
  show(() => [el('p', { className: 'what', textContent: t('unknownWhat', { code: c }) }), verdictBar('unsure'),
    el('p', { textContent: t('unknown', { code: c, n: products.length.toLocaleString('en-US') }) }), el('div', { className: 'acts' }, button('snap', snap, true))]);
}
function lookUp(s) { const p = byCode(products, s); $('matches').hidden = true; p ? showProduct(p) : showUnknown(s.replace(/\D/g, '')); }

function list() {
  const found = search(products, $('q').value), box = $('matches');
  box.hidden = $('q').value.trim().length < 2;
  box.replaceChildren(...(found.length ? found.map((p) => el('li', {}, el('button', { type: 'button', onclick: () => { box.hidden = true; showProduct(p); } },
    el('b', { textContent: p.b }), ` ${p.n}${p.w ? ', ' + p.w : ''}`, el('small', { textContent: `${t(p.f ? 'sum' : 'sumNo')}, ${t('rec')} ${month(p.d)}` })))) : [el('li', { className: 'none', textContent: t('none') })]));
}

// Photo of the ingredients
let photoRun = 0;
async function readShot(file) {
  const run = ++photoRun, url = URL.createObjectURL(file), pic = () => el('img', { className: 'shot', src: url, alt: '' });
  stopCamera(); $('matches').hidden = true;
  show(() => [pic(), el('p', { className: 'what', textContent: t('reading') })]);
  let read;
  try { read = await (await import('./ocr.js')).readPhoto(file); } catch (e) { console.error(e); }
  if (run !== photoRun) return;
  if (!read) return show(() => [pic(), verdictBar('unsure'), el('p', { textContent: t('readFail') }), el('div', { className: 'acts' }, button('again', snap, true))]);
  const text = read.text.replace(/\s+/g, ' ').trim(), r = readLabel(text, read.confidence);
  show(() => [pic(), verdictBar(r.verdict), el('p', { textContent: t(r.why) + (r.verdict === 'yes' ? '' : ' ' + t('look')) }),
    el('div', { className: 'acts' }, r.verdict === 'yes' ? null : button('again', snap, r.verdict === 'unsure'), r.verdict === 'no' ? copyNote(t('noteAny')) : null),
    text && r.why !== 'blank' ? el('p', { className: 'list' }, el('b', { textContent: t('textRead') + ': ' }), ...marked(text)) : null,
    ...(r.verdict === 'no' ? packs('tortilla') : [])]);
}

// Live barcode camera
let stream, scanning = 0;
function stopCamera() { scanning++; stream?.getTracks().forEach((x) => x.stop()); stream = null; $('camera').hidden = true; }
async function startCamera() {
  stopCamera(); const run = scanning, note = $('camnote');
  $('result').hidden = true; shown = null; $('matches').hidden = true; $('camera').hidden = false; $('stop').hidden = false; $('video').hidden = false; note.textContent = t('camAsk');
  try {
    window.ZXingWASM.prepareZXingModule({ overrides: { locateFile: (f) => new URL('vendor/' + f, import.meta.url).href } });
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } });
    if (run !== scanning) return s.getTracks().forEach((x) => x.stop());
    stream = s; $('video').srcObject = s; await $('video').play(); note.textContent = t('camAim');
    $('camera').scrollIntoView({ block: 'nearest' });
  } catch (e) { if (run === scanning) { $('video').hidden = true; note.textContent = t('camNo'); } return; }
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), v = $('video');
  let last = '';
  while (run === scanning) {
    if (v.videoWidth) {
      c.width = v.videoWidth; c.height = v.videoHeight; g.drawImage(v, 0, 0);
      let found = [];
      try { found = await window.ZXingWASM.readBarcodes(g.getImageData(0, 0, c.width, c.height), { formats: ['EAN-13', 'UPC-A', 'UPC-E', 'EAN-8', 'ITF'], maxNumberOfSymbols: 1 }); }
      catch (e) { console.error(e); if (run === scanning) note.textContent = t('camNo'); return; }
      if (run !== scanning) return;
      const got = found.find((x) => x.isValid)?.text ?? '';
      if (got && got === last) { stopCamera(); $('q').value = got; navigator.vibrate?.(60); return lookUp(got); }   // two equal reads in a row
      last = got;
    }
    await new Promise((r) => setTimeout(r, 120));
  }
}

$('scan').onclick = startCamera;
$('stop').onclick = stopCamera;
$('snap').onclick = snap;
$('photo').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) readShot(f); };
$('q').oninput = () => { if (!isCode($('q').value)) list(); else $('matches').hidden = true; };
$('form').onsubmit = (e) => { e.preventDefault(); const s = $('q').value; if (isCode(s)) return lookUp(s); const m = search(products, s); m.length === 1 ? ($('matches').hidden = true, showProduct(m[0])) : list(); };
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { lang = b.dataset.lang; store.set(lang); paint(); }; });
addEventListener('pagehide', stopCamera);
paint();
document.documentElement.dataset.ready = '1';
