"""Rebuild the OCC occasions list in src/app.template.html from the Hijri events workbook.

Usage: python3 tools/make_occasions.py path/to/Book1.xlsx
Columns expected (row 1 = headers): Hijri Date, Hijri Day, Hijri Month, Hijri Month (Urdu),
Weekday, Category, Event (Urdu), Event (English), Day Type (Nek/Bad)

Rules:
- Every event recurs each Hijri year on its Hijri month and day.
- Eclipse rows are one-off astronomical events: they are pinned to the Gregorian date given
  in ECLIPSE_DATES (keyed by the sheet's Hijri date text) so they always fall on the real day.
- Jumu'atul Wida and Youm-ul-Quds float to the last Friday of Ramadan.
"""
import json, re, sys, os
import openpyxl

MONTHS = {"muharram": 1, "safar": 2, "rabi-ul-awwal": 3, "rabi-ul-sani": 4, "jamadi-ul-awwal": 5,
          "jamadi-ul-sani": 6, "rajab": 7, "shaban": 8, "ramadan": 9, "shawwal": 10, "zil qad": 11, "zil hajj": 12}
CATS = ["Historic / Religious Event", "Martyrdom (Shahadat)", "Holy Night", "Eid / Special Day",
        "Birth Anniversary (Wiladat)", "Death Anniversary (Wafat)", "Urs", "Eclipse", "Memorial"]
TYPES = ["Nek (Auspicious)", "Miyana (Moderate)", "Nahs (Inauspicious)", "Nahs-e-Akbar (Highly inauspicious)"]
ECLIPSE_DATES = {"28 Shaban 1448": "2027-02-06", "13 Ramadan 1448": "2027-02-21", "13 Safar 1449": "2027-07-18",
                 "28 Safar 1449": "2027-08-02", "14 Rabi-ul-Awwal 1449": "2027-08-17"}
LAST_FRIDAY = ("jumu'atul wida", "youm-ul-quds")


def month_no(name):
    k = name.lower().split("(")[0].strip()
    if k not in MONTHS:
        raise SystemExit("Unknown Hijri month: " + name)
    return MONTHS[k]


def main(xlsx, template):
    ws = openpyxl.load_workbook(xlsx, read_only=True).worksheets[0]
    occ = []
    for r in list(ws.iter_rows(values_only=True))[1:]:
        if not r or r[0] is None:
            continue
        hdate, day, mon, _, _, cat, ur, en, typ = r[:9]
        if cat not in CATS:
            CATS.append(cat)
        if typ not in TYPES:
            TYPES.append(typ)
        rule = ""
        if cat == "Eclipse":
            rule = ECLIPSE_DATES.get(str(hdate).strip(), "")
            if not rule:
                print("warning: eclipse without a Gregorian date, kept on its Hijri date:", hdate)
        elif en.lower().startswith(LAST_FRIDAY):
            rule = "lastfri"
        occ.append([month_no(mon), int(day), CATS.index(cat), TYPES.index(typ), en.strip(), ur.strip(), rule])
    js = "const OCC=" + json.dumps(occ, ensure_ascii=False, separators=(",", ":")) + ";"
    src = open(template, encoding="utf-8").read()
    src, n = re.subn(r"^const OCC=.*;$", lambda m: js, src, count=1, flags=re.M)
    if n != 1:
        raise SystemExit("OCC line not found in template")
    open(template, "w", encoding="utf-8").write(src)
    print(len(occ), "occasions written")


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    main(sys.argv[1], os.path.join(here, "..", "src", "app.template.html"))
