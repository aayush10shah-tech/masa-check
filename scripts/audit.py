"""Print every product by kind, for checking the rules by eye."""
import json,sys,collections,re
from classify import kind,says_folic
L=json.load(open(sys.argv[1]));g=collections.defaultdict(list);rest=[]
for r in L:
    n=' '.join([r['brand_name'],r['description'],r['short_description']]);k=kind(n,r['ingredients'],r['branded_food_category'])
    (g[k].append(r) if k else rest.append(r))
for k,v in g.items():print(k,len(v),'folic',sum(says_folic(r['ingredients']) for r in v),collections.Counter(r['branded_food_category'] for r in v).most_common(6))
want=sys.argv[2] if len(sys.argv)>2 else None
if want=='rest':
    for r in rest:
        if re.search(r'tortilla|masa\b|maseca|tostada|taco shell',r['description'],re.I) and not re.search(r'chip|strip|masala',r['description'],re.I) and r['branded_food_category'] in('Mexican Dinner Mixes','Flours & Corn Meal','Bread','Breads & Buns'):print(r['brand_name'],'|',r['description'][:90],'|',r['ingredients'][:60])
elif want:
    for r in sorted(g[want],key=lambda r:r['brand_name']):print(int(says_folic(r['ingredients'])),r['modified_date'],r['brand_name'] or r['brand_owner'],'|',r['description'][:70],'|',r['ingredients'][:70])
