"""Build data/products.json and data/stats.json from USDA FoodData Central.

Usage: python scripts/build_data.py rows.json
rows.json holds the rows of food.csv joined to branded_food.csv for product names that mention
masa, tortillas, tostadas or tacos (see extract.py). One barcode can have many dated records.
"""
import collections, json, re, sys
from classify import kind, says_folic

RELEASE = '2026-10-29'
rows = [r for r in json.load(open(sys.argv[1], encoding='utf8')) if r['description']]
by_code = collections.defaultdict(list)
for r in rows:
    code = r['gtin_upc'].lstrip('0')
    if code.isdigit() and len(code) >= 8:
        by_code[code].append(r)


def when(r):
    return r['modified_date'] or r['publication_date']


def size(w):
    """'4.4 lbs/2 kg' stays as written, tidied. Long multi-pack strings are dropped."""
    w = re.sub(r'\bonz\b', 'oz', re.sub(r'\s+', ' ', w).strip().lower())
    return w if len(w) <= 24 else ''


def name_of(r):
    return ' '.join([r['brand_name'], r['description'], r['short_description']])


def pretty(text):
    text = re.sub(r'\s+', ' ', text).strip(' ,')
    if text.isupper():
        text = re.sub(r"[A-Z][A-Z']*", lambda m: m.group(0).capitalize(), text)
    parts = [p.strip() for p in text.split(',')]          # "White Corn Tortillas, White Corn" repeats itself
    if len(parts) > 1 and parts[-1].lower() in ' '.join(parts[:-1]).lower():
        parts = parts[:-1]
    return ', '.join(parts)


products, changed = [], []
for code, versions in by_code.items():
    versions.sort(key=lambda r: (r['publication_date'], int(r['fdc_id'])))
    r = versions[-1]
    k = kind(name_of(r), r['ingredients'], r['branded_food_category'])
    if not k:
        continue
    brand = pretty(r['brand_name'] or r['brand_owner'])
    name = pretty(r['description'])
    if name.lower().startswith(brand.lower() + ', '):
        name = name[len(brand) + 2:]
    elif name.lower().startswith(brand.lower() + ' '):
        name = name[len(brand) + 1:]
    folic = says_folic(r['ingredients'])
    bulk = bool(re.search(r'\bbulk\b|\b(?:1\d\d|[2-9]\d\d) ?(?:count|ct)\b|\d{3}/', name, re.I)) or brand == 'Mexican Original' or len(code) > 13
    products.append(dict(c=code, b=brand, n=name, k=k, f=int(folic), d=when(r)[:7], i=re.sub(r'\s+', ' ', r['ingredients']).strip(), s=int(bulk), w=size(r['package_weight'])))
    old = [v for v in versions if v['ingredients'].strip() and says_folic(v['ingredients']) != folic]
    if old and k in ('flour', 'tortilla', 'tostada'):
        changed.append(dict(code=code, brand=brand, name=name, kind=k, now=folic, now_date=when(r), before_date=when(old[-1])))

products.sort(key=lambda p: (p['k'], p['b'], p['n'], p['c']))
stats = dict(source='USDA FoodData Central, Branded Foods', release=RELEASE, kinds={}, by_record_year={}, changed=changed)
for k in ('flour', 'tortilla', 'tostada', 'blend', 'wheat'):
    s = [p for p in products if p['k'] == k]
    stats['kinds'][k] = dict(n=len(s), folic=sum(p['f'] for p in s))
for label, test in (('to 2023', lambda y: y <= '2023'), ('2024 and 2025', lambda y: '2024' <= y <= '2025'), ('2026', lambda y: y == '2026')):
    stats['by_record_year'][label] = {k: dict(n=sum(1 for p in products if p['k'] == k and test(p['d'][:4])), folic=sum(p['f'] for p in products if p['k'] == k and test(p['d'][:4]))) for k in stats['kinds']}
json.dump(products, open('data/products.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
json.dump(stats, open('data/stats.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(stats, indent=1, ensure_ascii=False))
