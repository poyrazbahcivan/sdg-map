#!/usr/bin/env python3
"""Build SDG Map data from the official Sustainable Development Report 2026 database.

Input:  data/raw/database_2026.xlsx (SDSN, CC BY-NC-ND 4.0), downloaded from
        https://dashboards.sdgindex.org/static/downloads/database_2026.xlsx
Output: data/generated/*.json   (read by the Next.js build)
        public/api/v1/**.json    (open, static JSON for anyone to reuse)

Values are copied as published. Nothing here edits a figure; it only reshapes,
renames countries to common English names, and rounds for display size.

Run: python3 scripts/data/build.py   (needs openpyxl and pycountry)
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
import urllib.request
from collections import Counter
from datetime import date
from pathlib import Path

import openpyxl
import pycountry

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw" / "database_2026.xlsx"
SOURCE_URL = "https://dashboards.sdgindex.org/static/downloads/database_2026.xlsx"
SHA256 = "ac34ef41945cf3cb69d420841e66eef6bf4d43dc5a76186e0c5a2ed658c7b892"
GEN = ROOT / "data" / "generated"
API = ROOT / "public" / "api" / "v1"

EDITION = 2026
FIRST_YEAR = 2000
LAST_BACKDATED = 2025

DASH = {"green": "achieved", "yellow": "challenges", "orange": "significant", "red": "major", "grey": "na", "gray": "na"}
TREND = {"↑": "onTrack", "➚": "improving", "→": "stagnating", "↓": "decreasing", "•": "na", "n/a": "na"}

# World Bank style names in the SDR become the names people search for.
NAMES = {
    "Bahamas, The": "Bahamas", "Congo, Dem. Rep.": "DR Congo", "Congo, Rep.": "Congo",
    "Egypt, Arab Rep.": "Egypt", "Gambia, The": "Gambia", "Iran, Islamic Rep.": "Iran",
    "Korea, Dem. Rep.": "North Korea", "Korea, Rep.": "South Korea", "Kyrgyz Republic": "Kyrgyzstan",
    "Lao PDR": "Laos", "Micronesia, Fed. Sts.": "Micronesia", "Russian Federation": "Russia",
    "Slovak Republic": "Slovakia", "St. Kitts and Nevis": "Saint Kitts and Nevis",
    "St. Lucia": "Saint Lucia", "St. Vincent and the Grenadines": "Saint Vincent and the Grenadines",
    "Syrian Arab Republic": "Syria", "Venezuela, RB": "Venezuela", "Yemen, Rep.": "Yemen",
    "Turkiye": "Türkiye", "Viet Nam": "Vietnam", "Brunei Darussalam": "Brunei",
    "Cabo Verde": "Cape Verde", "Czechia": "Czechia", "Cote d'Ivoire": "Côte d'Ivoire",
    "Sao Tome and Principe": "São Tomé and Príncipe", "Curacao": "Curaçao",
}

REGIONS = {
    "OECD": "OECD", "E. Europe & C. Asia": "Eastern Europe and Central Asia",
    "East & South Asia": "East and South Asia", "LAC": "Latin America and the Caribbean",
    "MENA": "Middle East and North Africa", "Oceania": "Oceania", "Sub-Saharan Africa": "Sub-Saharan Africa",
}

GOALS = [
    (1, "No Poverty", "End poverty in all its forms everywhere", "#E5243B"),
    (2, "Zero Hunger", "End hunger, achieve food security and improved nutrition and promote sustainable agriculture", "#DDA63A"),
    (3, "Good Health and Well-being", "Ensure healthy lives and promote well-being for all at all ages", "#4C9F38"),
    (4, "Quality Education", "Ensure inclusive and equitable quality education and promote lifelong learning opportunities for all", "#C5192D"),
    (5, "Gender Equality", "Achieve gender equality and empower all women and girls", "#FF3A21"),
    (6, "Clean Water and Sanitation", "Ensure availability and sustainable management of water and sanitation for all", "#26BDE2"),
    (7, "Affordable and Clean Energy", "Ensure access to affordable, reliable, sustainable and modern energy for all", "#FCC30B"),
    (8, "Decent Work and Economic Growth", "Promote sustained, inclusive and sustainable economic growth, full and productive employment and decent work for all", "#A21942"),
    (9, "Industry, Innovation and Infrastructure", "Build resilient infrastructure, promote inclusive and sustainable industrialization and foster innovation", "#FD6925"),
    (10, "Reduced Inequalities", "Reduce inequality within and among countries", "#DD1367"),
    (11, "Sustainable Cities and Communities", "Make cities and human settlements inclusive, safe, resilient and sustainable", "#FD9D24"),
    (12, "Responsible Consumption and Production", "Ensure sustainable consumption and production patterns", "#BF8B2E"),
    (13, "Climate Action", "Take urgent action to combat climate change and its impacts", "#3F7E44"),
    (14, "Life Below Water", "Conserve and sustainably use the oceans, seas and marine resources for sustainable development", "#0A97D9"),
    (15, "Life on Land", "Protect, restore and promote sustainable use of terrestrial ecosystems, sustainably manage forests, combat desertification, and halt and reverse land degradation and halt biodiversity loss", "#56C02B"),
    (16, "Peace, Justice and Strong Institutions", "Promote peaceful and inclusive societies for sustainable development, provide access to justice for all and build effective, accountable and inclusive institutions at all levels", "#00689D"),
    (17, "Partnerships for the Goals", "Strengthen the means of implementation and revitalize the Global Partnership for Sustainable Development", "#19486A"),
]


def fail(msg: str) -> None:
    print(f"data build failed: {msg}", file=sys.stderr)
    sys.exit(1)


def ensure_raw() -> None:
    if not RAW.exists():
        RAW.parent.mkdir(parents=True, exist_ok=True)
        print(f"downloading {SOURCE_URL}")
        urllib.request.urlretrieve(SOURCE_URL, RAW)
    digest = hashlib.sha256(RAW.read_bytes()).hexdigest()
    if digest != SHA256:
        fail(f"checksum mismatch for {RAW.name}: {digest} (expected {SHA256}); update SHA256 only after reviewing the new file")


def num(v, digits=2):
    if v is None or v == "":
        return None
    if isinstance(v, str):
        s = v.strip().replace(",", "")
        if s in {"", "NA", "N/A", "n/a", "..", "-"}:
            return None
        try:
            v = float(s)
        except ValueError:
            return None
    if isinstance(v, (int, float)):
        if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
            return None
        r = round(float(v), digits)
        return int(r) if r == int(r) and abs(r) < 1e15 else r
    return None


def clean(s):
    return " ".join(str(s).split()) if s is not None else None


def rows(ws):
    it = ws.iter_rows(values_only=True)
    header = [clean(h) if h is not None else None for h in next(it)]
    return header, [r for r in it if any(c is not None for c in r)]


def write(path: Path, obj) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    data = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    path.write_text(data, encoding="utf-8")
    return len(data)


def iso2(iso3: str):
    c = pycountry.countries.get(alpha_3=iso3)
    if c:
        return c.alpha_2.lower()
    return {"XKX": "xk"}.get(iso3)


def main() -> None:
    ensure_raw()
    wb = openpyxl.load_workbook(RAW, read_only=True, data_only=True)

    # Codebook: indicator metadata.
    ch, crows = rows(wb["Codebook"])
    ci = {h: i for i, h in enumerate(ch)}
    indicators = {}
    for r in crows:
        code = clean(r[ci["IndCode"]])
        if not code:
            continue
        indicators[code] = {
            "code": code,
            "goal": int(r[ci["SDG"]]),
            "label": clean(r[ci["Indicator"]]),
            "description": clean(r[ci["Description"]]),
            "source": clean(r[ci["Source"]]),
            "link": clean(r[ci["Dwldlink"]]),
            "refYear": num(r[ci["Reference_Year"]], 0),
            "optimum": num(r[ci["Optimum (= 100)"]], 4),
            "green": num(r[ci["Green threshold"]], 4),
            "red": num(r[ci["Red threshold"]], 4),
            "lower": num(r[ci["Lower Bound (=0)"]], 4),
            "global": clean(r[ci["Global"]]) == "yes",
            "spillover": clean(r[ci["Spillover"]]) == "yes",
        }

    # Main sheet: 2026 results.
    h, data = rows(wb[f"SDR{EDITION} Data"])
    col = {name: i for i, name in enumerate(h) if name}
    def c(name):
        if name not in col:
            fail(f"missing column {name!r}")
        return col[name]

    ind_cols = {}
    for code in indicators:
        yk = f"Year: {code}"
        if yk not in col:
            continue
        ind_cols[code] = {
            "value": col[yk] - 1,
            "year": col[yk],
            "imputed": col.get(f"Imputation: {code}"),
            "norm": col.get(f"Normalized Score: {code}"),
            "dash": col.get(f"Dashboard Color: {code}"),
            "trend": col.get(f"Trend: {code}"),
        }

    countries, aggregates = {}, []
    for r in data:
        iso3 = clean(r[c("Country Code ISO3")])
        raw_name = clean(r[c("country")])
        goal_scores = [num(r[c(f"Goal {g} Score")], 2) for g in range(1, 18)]
        if iso3.startswith("_"):
            aggregates.append({"id": iso3[1:], "name": raw_name, "score": num(r[c(f"{EDITION} SDG Index Score")], 2), "goals": goal_scores})
            continue
        goals = []
        for g in range(1, 18):
            goals.append({
                "score": goal_scores[g - 1],
                "dash": DASH.get(clean(r[c(f"Goal {g} Dash")]) or "grey", "na"),
                "trend": TREND.get(clean(r[c(f"Goal {g} Trend")]) or "•", "na"),
            })
        inds = []
        for code, ic in ind_cols.items():
            value = num(r[ic["value"]], 3)
            if value is None:
                continue
            meta = indicators[code]
            inds.append({
                "code": code,
                "goal": meta["goal"],
                "value": value,
                "year": num(r[ic["year"]], 0),
                "imputed": bool(ic["imputed"] is not None and r[ic["imputed"]] not in (None, "", 0, "0")),
                "norm": num(r[ic["norm"]], 1) if ic["norm"] is not None else None,
                "dash": DASH.get(clean(r[ic["dash"]]) or "grey", "na") if ic["dash"] is not None else "na",
                "trend": TREND.get(clean(r[ic["trend"]]) or "•", "na") if ic["trend"] is not None else "na",
            })
        rank = r[c(f"{EDITION} SDG Index Rank")]
        countries[iso3] = {
            "iso3": iso3,
            "iso2": iso2(iso3),
            "name": NAMES.get(raw_name, raw_name),
            "officialName": raw_name,
            "region": REGIONS.get(clean(r[c("Regions used for the SDR")]), clean(r[c("Regions used for the SDR")])),
            "population": num(r[c("Population in 2025")], 0),
            "score": num(r[c(f"{EDITION} SDG Index Score")], 2),
            "rank": int(rank) if rank not in (None, "") else None,
            "spillover": num(r[c("International Spillovers Score (0-100)")], 1),
            "spilloverRank": num(r[c("International Spillovers Rank")], 0),
            "missing": num(r[c("Percentage missing values")], 1),
            "goals": goals,
            "indicators": inds,
        }

    # Time series of raw indicator values.
    rh, rrows = rows(wb["All Raw Data"])
    ri = {name: i for i, name in enumerate(rh) if name}
    series: dict[str, dict[str, list]] = {}
    for r in rrows:
        iso3 = clean(r[ri["id"]])
        if iso3 not in countries:
            continue
        year = int(r[ri["year"]])
        bucket = series.setdefault(iso3, {})
        for code in ind_cols:
            if code in ri:
                v = num(r[ri[code]], 3)
                if v is not None:
                    bucket.setdefault(code, []).append([year, v])

    # Backdated SDG Index and goal scores by year (same method, carried forward).
    bh, brows = rows(wb["Backdated SDG Index"])
    bi = {name: i for i, name in enumerate(bh) if name}
    years = list(range(FIRST_YEAR, LAST_BACKDATED + 1))
    history = {iso3: {"index": [None] * len(years), "goals": [[None] * len(years) for _ in range(17)]} for iso3 in countries}
    for r in brows:
        iso3 = clean(r[bi["id"]])
        if iso3 not in history:
            continue
        y = int(r[bi["year"]])
        if y < FIRST_YEAR or y > LAST_BACKDATED:
            continue
        k = y - FIRST_YEAR
        history[iso3]["index"][k] = num(r[bi["sdgi_s"]], 2)
        for g in range(1, 18):
            history[iso3]["goals"][g - 1][k] = num(r[bi[f"goal{g}"]], 1)

    kh, krows = rows(wb["Backdated - Ranks over time"])
    rank_years = [int(str(x).split()[0]) for x in kh[2:] if x]
    rank_hist = {}
    for r in krows:
        iso3 = clean(r[0])
        if iso3 in countries:
            rank_hist[iso3] = [int(v) if isinstance(v, (int, float)) else None for v in r[2:2 + len(rank_years)]]

    # ---- validation: refuse to build on surprising data ----
    ranked = [x for x in countries.values() if x["rank"] is not None]
    if len(countries) != 193:
        fail(f"expected 193 UN member states, got {len(countries)}")
    if not 160 <= len(ranked) <= 193:
        fail(f"unexpected ranked count {len(ranked)}")
    rk = sorted(x["rank"] for x in ranked)
    dup = [k for k, n in Counter(rk).items() if n > 1]
    for x in ranked:
        if not (0 <= x["score"] <= 100):
            fail(f"score out of range for {x['iso3']}")
        for g in x["goals"]:
            if g["score"] is not None and not (0 <= g["score"] <= 100):
                fail(f"goal score out of range for {x['iso3']}")
    by_score = sorted(ranked, key=lambda x: -x["score"])
    for a, b in zip(by_score, by_score[1:]):
        if a["rank"] > b["rank"] and a["score"] != b["score"]:
            fail(f"rank order disagrees with score order at {a['iso3']} / {b['iso3']}")
    missing_iso2 = [k for k, v in countries.items() if not v["iso2"]]
    if missing_iso2:
        fail(f"no ISO2 code for {missing_iso2}")

    # ---- outputs ----
    meta = {
        "edition": EDITION,
        "title": f"Sustainable Development Report {EDITION}",
        "publisher": "UN Sustainable Development Solutions Network (SDSN)",
        "citation": "Fuller, G., Iablonovski, G., Lafortune, G. and Sachs, J. D. (2026). The SDG Index and Dashboards. In Part 2, Sustainable Development Report 2026. Paris: SDSN; Dublin: Dublin University Press. DOI: 10.82163/225",
        "doi": "10.82163/225",
        "license": "CC BY-NC-ND 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by-nc-nd/4.0/",
        "sourceUrl": "https://dashboards.sdgindex.org/",
        "downloadUrl": SOURCE_URL,
        "sha256": SHA256,
        "built": date.today().isoformat(),
        "years": [FIRST_YEAR, LAST_BACKDATED],
        "rankYears": rank_years,
        "countries": len(countries),
        "ranked": len(ranked),
        "tiedRanks": dup,
        "indicators": len(ind_cols),
    }
    goals_out = [{"id": g, "title": t, "statement": s, "color": col_} for g, t, s, col_ in GOALS]
    for g in goals_out:
        g["indicators"] = [k for k, v in indicators.items() if v["goal"] == g["id"] and k in ind_cols]

    summary = []
    for x in sorted(countries.values(), key=lambda x: (x["rank"] or 999, x["name"])):
        hi = history[x["iso3"]]["index"]
        summary.append({
            "iso3": x["iso3"], "iso2": x["iso2"], "name": x["name"], "region": x["region"],
            "population": x["population"], "score": x["score"], "rank": x["rank"],
            "spillover": x["spillover"],
            "g": [[gg["score"], gg["dash"], gg["trend"]] for gg in x["goals"]],
            "hist": hi,
            "ranks": rank_hist.get(x["iso3"]),
        })

    goal_hist = {x["iso3"]: history[x["iso3"]]["goals"] for x in countries.values()}

    sizes = {}
    sizes["meta"] = write(GEN / "meta.json", meta)
    # ISO 3166 numeric -> alpha-3, for joining Natural Earth shapes (world-atlas ids) to SDR rows.
    write(GEN / "m49.json", {c.numeric: c.alpha_3 for c in pycountry.countries})
    sizes["goals"] = write(GEN / "goals.json", goals_out)
    sizes["indicators"] = write(GEN / "indicators.json", {k: v for k, v in indicators.items() if k in ind_cols})
    sizes["summary"] = write(GEN / "summary.json", summary)
    sizes["aggregates"] = write(GEN / "aggregates.json", aggregates)
    sizes["goal-history"] = write(ROOT / "public" / "data" / "goal-history.json", {"years": years, "countries": goal_hist})
    sizes["summary-public"] = write(ROOT / "public" / "data" / "summary.json", summary)
    total_country = 0
    for iso3, x in countries.items():
        detail = dict(x)
        detail["series"] = series.get(iso3, {})
        detail["history"] = history[iso3]
        detail["ranks"] = rank_hist.get(iso3)
        total_country += write(GEN / "countries" / f"{iso3}.json", detail)
        write(API / "countries" / f"{iso3.lower()}.json", {"meta": {k: meta[k] for k in ("title", "citation", "license", "sourceUrl")}, "country": detail})

    # Open API index files.
    write(API / "index.json", {
        "meta": meta,
        "endpoints": {
            "countries": "/api/v1/countries.json",
            "country": "/api/v1/countries/{iso3}.json",
            "goals": "/api/v1/goals.json",
            "indicators": "/api/v1/indicators.json",
            "regions": "/api/v1/regions.json",
        },
    })
    write(API / "countries.json", {"meta": meta, "countries": summary})
    write(API / "goals.json", {"meta": meta, "goals": goals_out})
    write(API / "indicators.json", {"meta": meta, "indicators": list(indicators[k] for k in ind_cols)})
    write(API / "regions.json", {"meta": meta, "regions": aggregates})

    # CSV of headline results for spreadsheet users.
    import csv
    with open(ROOT / "public" / "api" / "v1" / "sdg-index-2026.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["iso3", "country", "region", "rank", "sdg_index_score"] + [f"goal{g}_score" for g in range(1, 18)] + [f"goal{g}_rating" for g in range(1, 18)] + [f"goal{g}_trend" for g in range(1, 18)])
        for s in summary:
            w.writerow([s["iso3"], s["name"], s["region"], s["rank"] or "", s["score"] if s["score"] is not None else ""] + [gg[0] if gg[0] is not None else "" for gg in s["g"]] + [gg[1] for gg in s["g"]] + [gg[2] for gg in s["g"]])

    print(f"countries {len(countries)} (ranked {len(ranked)}), indicators {len(ind_cols)}, aggregates {len(aggregates)}")
    print(f"tied ranks: {dup or 'none'}; rank years {rank_years[0]}-{rank_years[-1]}")
    print("sizes (KB): " + ", ".join(f"{k} {v / 1024:.0f}" for k, v in sizes.items()) + f", country files {total_country / 1024:.0f}")


if __name__ == "__main__":
    main()
