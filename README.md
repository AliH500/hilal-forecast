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
- `src/worker.js` : the Cloudflare Worker: visitor counting API, the admin page and its API (see "Visitor counting and admin").
- `wrangler.jsonc` : Cloudflare Worker settings (name, static assets, admin routes, D1 database).
- `migrations/0001_create_visitors.sql` : the `visitors` table of the D1 database, written from the columns `src/worker.js` uses. The file explains how to compare it with the live table.
- `.assetsignore` : files Cloudflare must not publish as static files (the Worker source, build tools, config, `.git`).

## Publish
Upload `index.html` to any static host (GitHub Pages, Netlify, Cloudflare Pages, your own web server). No build is needed.

## Hosting on Cloudflare (live site)
The live site is https://alihani.me/hilal-forecaster/ (also on the Worker's workers.dev address), deployed from the `main` branch of https://github.com/AliH500/hilal-forecast. It is a Cloudflare Worker named `hilal-forecaster` (`wrangler.jsonc`):
- Static files: the repository folder, served under `/hilal-forecaster` (`assets.base_path`). `.assetsignore` keeps everything except the site itself (`index.html`, `vendor/`) from being published.
- `src/worker.js` runs first for `/hilal-forecaster/api/*` and `/hilal-forecaster/admin*`; every other request is answered from the static files.
- D1 database `hilal-forecaster-visitors`, bound as `DB`, table `visitors`.
- Secrets, set in the Cloudflare dashboard or with `npx wrangler secret put NAME` and never committed: `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` (a long random string that signs the admin session cookie).
- The custom-domain route and the build command are set in the Cloudflare dashboard, not in this repository. The live `index.html` matches a fresh `python3 tools/build.py` run on the latest commit, so the deploy rebuilds `index.html` from `src/`. Still run the build and commit `index.html` so the copy in the repository stays current.

## Visitor counting and admin
- The first script in `src/app.template.html` sends one `POST /hilal-forecaster/api/visit` per browser profile (remembered in `localStorage` as `hilal_forecaster_visit_recorded`). The Worker stores the time (UTC), country, city and region (from Cloudflare) and the device and browser (from the User-Agent). It skips bots and only accepts requests from alihani.me, www.alihani.me and the workers.dev address. The numbers are therefore first visits per browser profile, not page views.
- `/hilal-forecaster/admin` is a password login. A signed, HttpOnly session cookie lasts 8 hours. The dashboard shows all-time visitors, new visitors today, the number of countries, the top 10 countries, devices and browsers, new visitors per day for the last 30 days and the latest 25 visitors, with a CSV download of every record. All times are UTC.
- Admin API: `POST api/admin/login`, `POST api/admin/logout`, `GET api/admin/stats`, `GET api/admin/export` (all under `/hilal-forecaster/`).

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
- Each tab has its own toolbar. Location, criterion, "Use my location" and "Enter coordinates" appear in whichever tab is open, because both the forecast and the calendar depend on them. The forecast's "Year (AD)" filter appears only on the Forecast tab and opens on "Next 12 months"; the Calendar tab has its own year box.
- The location and criterion are remembered in the browser and written to the address bar (`#city=karachi&crit=odeh`, or `#lat=..&lon=..&tz=..` for coordinates, rounded to 2 decimals), so a view can be shared as a link. A link's settings win over the saved ones; the saved ones are only replaced when the visitor changes something.
- The map's month list shows dates in the selected location's time zone, and the map opens on that location's first evening after the new moon.
- Today is marked in both calendar views. A footer on both tabs carries the forecast disclaimer and credits.
- A theme menu next to the language menu offers Classic Navy (default), Emerald & Gold, Lapis & Turquoise and Sandstone Dusk. Each theme has a dark-mode version, and the browser remembers the choice. Theme colours are CSS variables under `:root[data-palette="..."]` in `src/head.html`.

## Phones (640px wide and narrower)
All of this is CSS under the `@media (max-width:640px)` block at the end of `src/head.html`, plus small pieces of script that do nothing on wider screens.
- Compact header (small moon beside the title) and tabs that stay pinned at the top while scrolling.
- Toolbar: location on its own row, "Use my location" and "Enter coordinates" side by side, criterion beside year. Form fields are 16px so iPhones do not zoom in on tap.
- Map: labels and the city marker are sized for the screen. "Enlarge map" shows it 2.6x wider in a frame you swipe sideways, centred on the location. Tapping the map (any screen size) shows the reading in a bubble at that spot.
- Forecast table: one card per month (rating and expected first day first, then the details).
- Calendar: one month at a time; swipe or use the arrows, and it opens on the current month. The year has ‹ › buttons and regenerates when changed (any screen size). Table view shows one compact row per day. Occasion details open as a sheet at the bottom of the screen.
- The browser's address bar takes the header colour of the current theme (`theme-color`).

## Languages
English, Urdu, Arabic and Persian (right-to-left). Strings are in the `K` list and the `V` object near the top of the script; each language array must stay the same length and order as `K`.

## Limits
Geometric forecast only. Weather, horizon and observer skill decide real sightings. Local religious authorities decide official dates.
