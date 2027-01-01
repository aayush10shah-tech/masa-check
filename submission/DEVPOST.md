**Name:** Masa Check
**Tagline:** Does your corn masa have folic acid? Scan the pack or photograph its ingredients. English and Spanish.
**Track:** Nutrition & Food Security (also fits Maternal, Child & Reproductive Health)
**Team:** Aayush Shah (solo)
**Links:** https://aayush10shah-tech.github.io/masa-check/ and https://github.com/aayush10shah-tech/masa-check
**Video:** https://youtu.be/c-46dV-glfg
**Built with:** javascript, html, css, python, webassembly, tesseract.js, zxing, usda-fooddata-central, github-pages, node.js

## The problem

Folic acid prevents many serious birth defects of the brain and spine. The spine closes in the first month of pregnancy, often before anyone knows. That is why enriched wheat flour in the US has had to include it since 1998. Corn masa was left out.

In US survey data from 2017 to 2020, 87.8% of Hispanic women of reproductive age usually got less than the advised 400 micrograms a day (Wang and others, 2024).

FDA has allowed folic acid in masa flour since 2016, but it is a choice. In a 2026 survey of 111 stores, 25 of 50 masa flours had it, but only 2 of 178 packs of corn tortillas (Bustrak and others). The packs look the same. You have to find two words in a long list of acids.

## What it does

Masa Check answers one question about the pack in your hand: does it list folic acid?

- **Scan the barcode.** It looks up the ingredients in a copy of USDA's data and shows how old that record is.
- **Photograph the ingredients.** The phone reads the text and marks the words "folic acid" or "ácido fólico".
- **Type** a brand, a product or the barcode number.

If the answer is no, it shows packs that do list it and gives you a short note to send to the maker. It works in English and Spanish. Barcodes and photos never leave the phone.

**Who it helps:** anyone who could become pregnant and eats corn tortillas or masa, the people who shop for them, and the health workers who advise them.

## What I found while building it

I sorted 1,209 products from USDA FoodData Central by rule. Between records dated 2025 and 2026, **20 corn tortilla, tostada and taco shell barcodes went from no folic acid to folic acid. None went the other way.** All 20 are from two brands.

But 481 of the 507 corn records are from 2023 or earlier. So a normal barcode app can give an answer that is years old. That changed the design: every answer shows its date, and the page can read the pack itself.

## How I built it

It is plain HTML, CSS and JavaScript with no server. Barcodes are read with zxing and photos with Tesseract, both running in the browser through WebAssembly. Python scripts pull the masa and tortilla products out of USDA's 2026 file and sort them.

The label reader allows for one misread letter ("fo1ic acid") without mixing up other acids. It has three answers: listed, not listed, and can't tell.

I started on December 31, 2026. All the code is new, apart from the open-source libraries.

## How I tested it

- Automatic tests check the reader and the lookup, including every one of the 1,209 products.
- I drew 96 ingredient labels from USDA text, tilted and blurred them, and ran them through the page's own reader. **60 answers were right, 36 were "can't tell" and none were wrong.** These are drawn labels, not photos of real packs. Real packs will be harder.
- I tested the live barcode camera with a computer-made video of a barcode.

## Obstacles and limits

- **It is not medical advice, and fortified masa does not replace a supplement.** By law masa flour can have at most about 46 micrograms in a 30-gram scoop.
- The evidence that masa fortification lowers birth defects is still thin. CDC researchers estimated that it could prevent about 40 cases a year. One study found no significant fall after the 2016 rule, when few products had folic acid.
- "Not listed" means the words are not in that record or photo. It is not a lab test.
- Loose tortillas and restaurant food have no label.
- No one outside the project has tested it yet, and a native speaker has not checked the Spanish.

## What's next

These are plans: test it on real packs in stores, ask a community health worker to check the Spanish, then offer clinics and WIC offices a poster with the link. It has no server, so more users add almost no cost. The USDA file can be refreshed with two scripts.

## Sources

- Bustrak and others, 2026: https://doi.org/10.1002/bdr2.70084
- Wang and others, 2024: https://doi.org/10.1002/bdr2.2321
- Wang and others, 2021: https://pmc.ncbi.nlm.nih.gov/articles/PMC8073626/
- Williams and others, 2015: https://pmc.ncbi.nlm.nih.gov/articles/PMC4584791/
- Hamner and Tinker, 2014: https://pmc.ncbi.nlm.nih.gov/articles/PMC4480372/
- Khalid and others, 2023: https://pmc.ncbi.nlm.nih.gov/articles/PMC10132414/
- Folic acid limit: https://www.ecfr.gov/current/title-21/section-172.345
- USDA FoodData Central, Branded Foods, October 29, 2026

Some of these were read as abstracts, not full papers.

## Credits

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, find sources, write the code and tests, analyse the data, and draft this text and the video. The video's voice is synthetic.
