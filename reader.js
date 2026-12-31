// Decides what a piece of label text says about folic acid. No page code here, so the tests can use it.
// A wrong "yes" is the worst mistake: it could stop someone looking further. A shaky "no" becomes "unsure".

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Edit distance, stopping early once it passes 1.
export function within1(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

const words = (text) => [...text.matchAll(/[\p{L}\p{N}|!]+/gu)].map((m) => ({
  at: m.index, end: m.index + m[0].length,
  w: plain(m[0]).replace(/[1|!]/g, 'l').replace(/0/g, 'o'),
}));
const ACID = ['acid', 'acido', 'acide'];
const near = (w, list) => list.some((x) => within1(w, x));

// Finds "folic acid", "acido folico", "folacin" and one-letter misreadings such as "fo1ic" or "tolic acid".
export function findFolic(text) {
  const ws = words(text), hits = [];
  let folateOnly = false;
  ws.forEach((x, i) => {
    const prev = ws[i - 1], next = ws[i + 1];
    const exact = x.w === 'folic' || x.w === 'folico' || x.w === 'folacin' || x.w === 'folacina'
      || within1(x.w, 'folicacid') || within1(x.w, 'acidofolico'); // run together, as some labels and scans have it
    const paired = (next && near(next.w, ACID)) || (prev && near(prev.w, ACID));
    // One letter off only counts next to "acid". "Malic acid" and "sorbic acid" are two or more letters away.
    const close = !exact && paired && (within1(x.w, 'folic') || within1(x.w, 'folico'));
    if (exact || close) {
      const before = plain(text.slice(Math.max(0, x.at - 160), x.at));
      const cut = Math.max(before.lastIndexOf('.'), before.lastIndexOf('ingred'));
      if (/not a significant source|no es una fuente significativa|\bno (?:added )?$|\bwithout $|\bsin $/.test(before.slice(cut + 1))) return;
      const a = prev && near(prev.w, ACID) ? prev.at : x.at;
      const b = next && near(next.w, ACID) ? next.end : x.end;
      hits.push([a, b]);
    } else if (/^folat[eo]$/.test(x.w)) folateOnly = true;
  });
  return { hits, folateOnly: folateOnly && !hits.length };
}

// Reads text taken from a photo. verdict: 'yes' | 'no' | 'unsure'. why: a key for the page to explain.
export function readLabel(text, confidence = 100) {
  const { hits, folateOnly } = findFolic(text);
  const ws = words(text);
  if (hits.length) return { verdict: 'yes', why: 'found', hits };
  const header = ws.some((x) => x.w.length > 8 && /^.?ngredient/.test(x.w)) || /ingredient/.test(plain(text));
  const corn = ws.some((x) => ['corn', 'maiz', 'masa', 'nixtamal', 'nixtamalized', 'nixtamalizado'].includes(x.w));
  const water = ws.some((x) => ['water', 'agua', 'lime', 'cal', 'hydroxide', 'hidroxido', 'calcium', 'calcio', 'hydrated', 'hidratada'].includes(x.w));
  if (ws.length < 3) return { verdict: 'unsure', why: 'blank', hits };
  if (confidence < 70) return { verdict: 'unsure', why: 'blurry', hits };
  if (!header || !corn) return { verdict: 'unsure', why: folateOnly ? 'folate' : 'nolist', hits };
  if (!water) return { verdict: 'unsure', why: 'partial', hits };
  return { verdict: 'no', why: 'notfound', hits };
}
