# Masa Check

Find out if a pack of corn masa, tortillas or tostadas has folic acid. English and Spanish.

**Try it:** https://aayush10shah-tech.github.io/masa-check/ (works best on a phone)  
**Watch the demo (2:30):** https://youtu.be/c-46dV-glfg

Folic acid prevents many serious defects of the brain and spine. The spine closes in the first month of pregnancy, often before anyone knows. The US has required folic acid in enriched wheat flour since 1998, but corn masa was left out. For families who eat corn tortillas every day, that is a gap, and packs that fill it look the same as packs that don't.

Masa Check answers one question about the pack in your hand, in three ways:

1. **Scan the barcode.** It looks up the ingredient list in a copy of USDA's data and shows how old that record is.
2. **Photograph the ingredients.** Text recognition runs on the phone and looks for "folic acid" or "ácido fólico".
3. **Type** a brand, a product or the barcode number.

If the answer is no, it shows packs that do list folic acid and gives you a short note to send to the maker.

Nothing is uploaded. There is no account and no server.

## What I found in the data

I sorted 1,209 products from USDA FoodData Central (Branded Foods, October 2026) by rule and checked which ingredient lists name folic acid.

| Product | List folic acid |
|---|---|
| Corn masa flour | 5 of 32 |
| Corn tortillas | 5 of 273 |
| Tostadas and taco shells | 22 of 202 |
| Corn and wheat blends | 4 of 27 |
| Wheat tortillas | 431 of 675 |

- **Labels are changing now.** Between USDA records dated 2025 and 2026, 20 corn barcodes went from no folic acid to folic acid. None went the other way. All 20 are from two brands, Old El Paso and Mexican Original.
- **The database is old.** Most corn records are from 2023 or earlier, before that change. A 2026 survey of 111 stores found folic acid in 25 of 50 masa flours, far more than the database shows.

So a database lookup alone would often be wrong. That is why every answer shows the month of its record, and why the page can read the pack itself.

## How well does it read photos?

I drew 96 ingredient labels from USDA lists, tilted and blurred them, and ran them through the page's own reader. Half name folic acid.

| Label | Right | "Can't tell" | Wrong |
|---|---|---|---|
| Clear | 22 of 24 | 2 | 0 |
| Tilted, light blur | 22 of 24 | 2 | 0 |
| Blurred, half contrast | 12 of 24 | 12 | 0 |
| Very blurred, low contrast | 4 of 24 | 20 | 0 |

A wrong "yes" could stop someone looking further, so the reader is built to say "can't tell" when it is unsure. These are drawn labels, **not photos of real packs**. Shiny, creased or curved packs will be harder. Zero wrong in 96 does not mean it is never wrong.

Results: [`data/ocr-check.json`](data/ocr-check.json). Script: [`scripts/ocr_check.mjs`](scripts/ocr_check.mjs).

## Limits

- It is not medical advice. Fortified masa does not replace a supplement. The legal maximum is 0.7 mg per pound of masa flour, about 46 micrograms in a 30-gram scoop. The advice is at least 400 micrograms of folic acid a day for anyone who could become pregnant.
- "Not listed" means the words are not in that record or photo. It is not a lab test.
- Loose tortillas and restaurant food have no label to read.
- The USDA list does not have every product, and makers send in their own data.
- The evidence that masa fortification lowers birth defects is still thin. CDC researchers estimated that it could prevent about 40 cases a year. One study found no significant fall after the voluntary rule of 2016, when few products had it. A 2025 review rated the evidence on differences between groups as low certainty.
- No one outside this project has tested the page yet. The Spanish text has not been checked by a native speaker.

## What would come next

These are plans, not things I have done: test it with real packs in a store, ask a community health worker to check the Spanish and the wording, and offer clinics and WIC offices a poster with a link.

## Run it

```sh
python -m http.server 8773      # then open http://localhost:8773
npm test                        # Node 22 or later, nothing to install
```

To build the data again, download the Branded Foods CSV from [FoodData Central](https://fdc.nal.usda.gov/download-datasets):

```sh
python scripts/extract.py branded.zip rows.json    # pulls the masa and tortilla rows
python scripts/build_data.py rows.json             # writes data/products.json and data/stats.json
python scripts/audit.py rows.json                  # prints products near the edge of each rule
```

## How it is made

Plain HTML, CSS and JavaScript, with no build step.

| File | Job |
|---|---|
| `reader.js` | Decides yes, no or can't tell from label text, allowing for misread letters |
| `ocr.js` | Cleans up the photo and reads it with Tesseract |
| `find.js` | Looks up barcodes and searches names |
| `app.js`, `strings.js` | The page and its words in both languages |
| `scripts/classify.py` | Rules that sort USDA products into the five groups |

## Sources

- Bustrak and others (2026), survey of 111 stores. [doi:10.1002/bdr2.70084](https://doi.org/10.1002/bdr2.70084)
- Wang and others (2024), 87.8% of Hispanic women of reproductive age usually got less than 400 micrograms a day. [doi:10.1002/bdr2.2321](https://doi.org/10.1002/bdr2.2321)
- Wang and others (2021), the advice and the effect of wheat fortification. [PMC8073626](https://pmc.ncbi.nlm.nih.gov/articles/PMC8073626/)
- Williams and others (2015), estimate of 40 more cases a year prevented. [PMC4584791](https://pmc.ncbi.nlm.nih.gov/articles/PMC4584791/)
- Hamner and Tinker (2014), fortifying corn masa flour. [PMC4480372](https://pmc.ncbi.nlm.nih.gov/articles/PMC4480372/)
- Khalid and others (2023), after the voluntary rule. [PMC10132414](https://pmc.ncbi.nlm.nih.gov/articles/PMC10132414/)
- Villalba and others (2025), review. [PMC11983813](https://pmc.ncbi.nlm.nih.gov/articles/PMC11983813/)
- [21 CFR 172.345](https://www.ecfr.gov/current/title-21/section-172.345), the folic acid limit
- USDA FoodData Central, Branded Foods, release of October 29, 2026 (public domain)

Some of these were read as abstracts, not full papers.

## Credits

Built for HackTheCure 2026, starting December 31, 2026. All the code in this repository is new for the event, apart from the libraries below.

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, find sources, write the code and tests, analyse the data, and draft the write-up and demo video. The video's voice is synthetic (Kokoro).

Libraries: [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0) and [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) (MIT). Font: Archivo (SIL Open Font License). Licences are next to the files. Code: MIT.
