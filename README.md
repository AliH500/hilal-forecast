# Hilal Forecast

Single-page crescent (hilal) visibility forecast. Pick any location, see every new moon from 1950 to 2050, and view a world visibility map for any Islamic month. All astronomy runs in the browser, so there is no server or build step.

## Files
- `index.html` : the complete, self-contained site. Open it in a browser or upload it anywhere.
- `vendor/astronomy.browser.min.js` : Astronomy Engine 2.1.19 (MIT), for self-hosting.
- `tools/make_geo.py` : regenerates the coastline and border data from the `world-atlas` npm package (Natural Earth, public domain).
- `src/geo.json` : the generated coastline and border data embedded in `index.html`.
- `src/head.html` : the page `<head>` and all CSS.
- `src/app.template.html` : the page body, translations, occasions list and all code, with a `__GEO__` placeholder that is replaced by `geo.json`.
- `tools/build.py` : rebuilds `index.html` from `src/head.html`, `src/app.template.html` and `src/geo.json`.
- `tools/make_occasions.py` : rewrites the occasions list (`const OCC=`) in the template from the Hijri events workbook. Run `python3 tools/make_occasions.py Book1.xlsx` then `python3 tools/build.py`.

## Publish
Upload `index.html` to any static host (GitHub Pages, Netlify, Cloudflare Pages, your own web server). No build is needed.

## Self-host the astronomy library (optional)
By default `index.html` loads Astronomy Engine from jsDelivr. To avoid the CDN, copy `vendor/astronomy.browser.min.js` next to `index.html` and change the script tag to:
`<script src="vendor/astronomy.browser.min.js"></script>`

## How it works
- Astronomy Engine gives the new moon, sunset, moonset and the moon and sun positions for each location.
- Visibility is rated with published criteria: Yallop (1997), Odeh (2004) and MABIMS (alt >= 3 deg, elongation >= 6.4 deg). It is not a copy of Moonsighting.com's method.
- The map computes a 4 degree grid of local-sunset results, interpolates it into smooth bands and draws white lines where the rating changes. It covers 60S to 72N.
- Islamic month names come from the browser's Umm al-Qura calendar (month number and year only) with the names set in the code, and can differ by a day from a criterion's start date.

## Calendar tab
Ask for a year (1950 to 2050) and get a daily Hijri/Gregorian calendar built from the predicted first day of each Hijri month for the selected location and criterion. View it as month grids or a table, and download it as CSV with Hijri year, month and day, Gregorian year, month and day, and day of week. On the published Claude page the download uses the `downloads` capability; when you host the page yourself it falls back to a normal browser download.

## Occasions
Special occasions from the Hijri events workbook are attached to their Hijri month and day and repeat every Hijri year, following the predicted calendar for the chosen location and criterion.
- Grid view: occasion days are shaded by day type (Nek, Miyana, Nahs, Nahs-e-Akbar) with a small dot; hover, focus or tap a day for a pop-up with the date, day type, category and the event in English and Urdu.
- Table view: an Occasion column lists each event with its day type, and the row is shaded the same way.
- CSV: adds Occasion (English), Occasion (Urdu), Category and Day Type columns.
- Eclipses are one-off events and stay on their actual Gregorian date. Jumu'atul Wida and Youm-ul-Quds move to the last Friday of Ramadan each year.

## Layout and themes
- Each tab has its own toolbar. Location, criterion, "Use my location" and "Enter coordinates" appear in whichever tab is open, because both the forecast and the calendar depend on them. The forecast's "Year (AD)" filter appears only on the Forecast tab; the Calendar tab has its own year box.
- A theme menu next to the language menu offers Classic Navy (default), Emerald & Gold, Lapis & Turquoise and Sandstone Dusk. Each theme has a dark-mode version, and the browser remembers the choice. Theme colours are CSS variables under `:root[data-palette="..."]` in `src/head.html`.

## Languages
English, Urdu, Arabic and Persian (right-to-left). Strings are in the `K` list and the `V` object near the top of the script; each language array must stay the same length and order as `K`.

## Limits
Geometric forecast only. Weather, horizon and observer skill decide real sightings. Local religious authorities decide official dates.
