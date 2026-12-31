"""Sort USDA branded foods into the plain corn masa products this page is about.

Only plain staples count: masa flour, corn tortillas, tostadas and taco shells, plus
wheat flour tortillas for comparison. Chips, kits, stuffed or cooked dishes are left out.
"""
import re

FOLIC = re.compile(r'fol[iy]c|folate|folacin|f[oó]lico|[aá]?cido\s+f.?lico', re.I)
WHEAT = re.compile(r'\bwheat\b|enriched (?:bleached |unbleached )*flour|harina de trigo', re.I)
CORN = re.compile(r'\b(?:corn|ma[ií]z|masa|hominy|nixtamal\w*)\b(?!\s*(?:starch|oil|syrup|dextrin|gluten|sugar|fiber|protein))', re.I)
OILS = re.compile(r'\([^()]*\b(?:oil|soybean|canola|cottonseed)\b[^()]*\)', re.I)
NOT_PLAIN = re.compile(r'chip|strip|kit\b|dinner|soup|salad|dip\b|salsa|sauce|season|pupusa|tamal|enchilada|quesadilla|taquito|flauta|burrito|stuffed|filled|filling|chicken|beef|pork|cheese|queso|bean|bowl|casserole|cracker|crisp|snack|cookie|cake|mix(?:es)?\b|breaded|crust|topping|lasagna|rolled|cassava|almond|cauliflower|coconut|chickpea|egg\b|avocado|fries|triangle|dessert|cinnamon|churro|wrap|grain[- ]free|masala|yamasa|arepa|popcorn|pasta|noodle|nut\b|nuts\b|stuffer|dipping|crumb|combo|value pack|gordita|brown rice|gluten[- ]free (?:flour|spinach|plain)|sope|chalupa|bacon|shrimp|fish', re.I)

OTHER_GRAIN = re.compile(r'\b(?:rice|tapioca|sorghum|potato|cassava|oat)\b', re.I)


def says_folic(text):
    return bool(FOLIC.search(text or ''))


def kind(name, ingredients, category):
    """Return 'flour', 'tortilla', 'tostada', 'blend', 'wheat' or None."""
    if not ingredients.strip():
        return None
    ing = OILS.sub(' ', ingredients)
    corn, wheat = CORN.search(ing), WHEAT.search(ing)
    n = name.lower()
    if re.search(r'\bmasa\b|maseca|masabrosa|nixtamal', n) and category == 'Flours & Corn Meal' and corn and not wheat:
        if re.search(r'tamal|preparad|masarepa|arepa', n):
            return None
        return 'flour'
    if NOT_PLAIN.search(n):
        return None
    if re.search(r'tostada|taco shell|tostaditas', n):
        return 'tostada' if corn and not wheat else None
    if 'tortilla' in n and not category.startswith(('Chips', 'Snacks', 'Flavored Snack')):
        flour_name = 'flour' in n and not CORN.search(n)
        if wheat and (flour_name or not corn):
            return 'wheat'
        if corn and wheat:
            return 'blend'
        # Corn has to be a main ingredient, not a trace in a rice or tapioca tortilla.
        if corn and not flour_name and corn.start() < 70 and not OTHER_GRAIN.search(ing[:corn.start()]):
            return 'tortilla'
    return None
