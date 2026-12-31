// Looks products up by barcode or by name.
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Barcodes arrive as UPC-A, EAN-13 or GTIN-14, with different numbers of zeros in front.
export const code = (s) => s.replace(/\D/g, '').replace(/^0+/, '');
export const isCode = (s) => /^[\d\s-]{8,18}$/.test(s.trim());

export function byCode(products, s) {
  const c = code(s);
  return c.length >= 6 ? products.find((p) => p.c === c) : undefined;
}

// Words people use that the USDA names don't.
const SAME = { harina: ['masa', 'harina'], maiz: ['corn', 'maiz'], blanco: ['white'], blanca: ['white'], amarillo: ['yellow'], amarilla: ['yellow'], azul: ['blue', 'azul'], tostada: ['tostada'], tostadas: ['tostada'], tortillas: ['tortilla'], tacos: ['taco'], shells: ['shell'] };
const ORDER = { flour: 0, tortilla: 1, tostada: 2, blend: 3, wheat: 4 };

export function search(products, q, max = 12) {
  const terms = plain(q).split(/[^a-z0-9']+/).filter((t) => t.length > 1 && !['de', 'la', 'el', 'para', 'con', 'the'].includes(t));
  if (!terms.length) return [];
  const out = [];
  for (const p of products) {
    const hay = ' ' + plain(p.b + ' ' + p.n);
    if (terms.every((t) => (SAME[t] ?? [t]).some((x) => hay.includes(x)))) {
      const brand = plain(p.b).startsWith(terms[0]) ? 0 : 1;
      out.push([brand, ORDER[p.k], -Number(p.d.replace('-', '')), p]);
    }
  }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return out.slice(0, max).map((x) => x[3]);
}

// Packs to look for: same kind first, listed folic acid, sold to shoppers, newest record first, one per brand and name.
export function packsWithFolic(products, kind, max = 5) {
  const want = kind === 'wheat' ? 'wheat' : kind;
  const seen = new Set();
  const good = products.filter((p) => p.f && !p.s && p.k !== 'wheat' && p.k !== 'blend');
  good.sort((a, b) => (b.k === want) - (a.k === want) || ORDER[a.k] - ORDER[b.k] || b.d.localeCompare(a.d));
  return good.filter((p) => { const key = p.b + p.k; if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, max);
}
