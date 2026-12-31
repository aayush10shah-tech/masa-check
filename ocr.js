// Reads the words in a photo, on the device, with Tesseract. Loaded only when someone takes a photo.
const base = new URL('vendor/ocr/', import.meta.url).href;
let ready;

function load() {
  ready ??= new Promise((ok, bad) => {
    const s = document.createElement('script');
    s.src = base + 'tesseract.min.js'; s.onload = ok; s.onerror = () => bad(new Error('no reader'));
    document.head.append(s);
  }).then(() => window.Tesseract.createWorker(['eng', 'spa'], 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false, gzip: true }))
    .catch((e) => { ready = undefined; throw e; });
  return ready;
}

// Grey, evenly lit and a sensible size: phone photos are too big, and small ones too coarse.
export function prepare(bitmap, turn = 0) {
  const long = Math.max(bitmap.width, bitmap.height), k = Math.min(2200 / long, Math.max(1, 1400 / long));
  const w = Math.round(bitmap.width * k), h = Math.round(bitmap.height * k), c = document.createElement('canvas');
  [c.width, c.height] = turn % 180 ? [h, w] : [w, h];
  const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(c.width / 2, c.height / 2); g.rotate(turn * Math.PI / 180); g.drawImage(bitmap, -w / 2, -h / 2, w, h);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = y; hist[y]++; }
  const n = d.length / 4; let lo = 0, hi = 255, a = 0, b = 0;
  while (lo < 254 && (a += hist[lo]) < n * 0.01) lo++;
  while (hi > lo + 1 && (b += hist[hi]) < n * 0.01) hi--;
  for (let i = 0; i < d.length; i += 4) { const y = Math.max(0, Math.min(255, (d[i] - lo) * 255 / (hi - lo))); d[i] = d[i + 1] = d[i + 2] = y; }
  g.putImageData(im, 0, 0);
  return c;
}

export async function readPhoto(blob) {
  const worker = await load(), bitmap = await createImageBitmap(blob);
  let best;
  for (const turn of [0, 90, 270]) {
    const { data } = await worker.recognize(prepare(bitmap, turn), { rotateAuto: true });
    if (!best || data.confidence > best.confidence) best = { text: data.text, confidence: data.confidence };
    if (best.confidence >= 60) break;      // sideways text reads as nonsense, so try turning it
  }
  return best;
}
