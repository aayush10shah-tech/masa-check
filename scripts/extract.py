"""Pull masa, tortilla, tostada and taco rows out of the USDA branded foods download.

Get FoodData_Central_branded_food_csv_2026-10-29.zip from https://fdc.nal.usda.gov/download-datasets/
Usage: python scripts/extract.py that.zip rows.json     (about two minutes)
"""
import csv, io, json, re, sys, zipfile

csv.field_size_limit(10**8)
NAME = re.compile(r'masa|tortilla|tostada|maiz|ma\u00edz|nixtamal|maseca|taco|tamal|pupusa|sope|arepa|corn flour|corn meal|cornmeal', re.I)
z = zipfile.ZipFile(sys.argv[1])


def table(name):
    path = next(n for n in z.namelist() if n.endswith('/' + name))
    r = csv.reader(io.TextIOWrapper(z.open(path), encoding='utf8', newline=''))
    head = next(r)
    return head, r


head, r = table('food.csv')
d = head.index('description')
food = {row[0]: dict(zip(head, row)) for row in r if NAME.search(row[d])}
head, r = table('branded_food.csv')
rows = [{**food[row[0]], **dict(zip(head, row))} for row in r if row[0] in food]
json.dump(rows, open(sys.argv[2], 'w', encoding='utf8'))
print(len(rows), 'rows')
