# Lifespark: advertising and business results (sample)

A Saint Paul Agency reporting page for **Lifespark** and its 52 senior living communities in Minnesota and Wisconsin. It shows ad investment next to inquiries and move-ins for the whole company, any region or a single community, with the channel breakdown underneath.

> **Sample data.** The community names, addresses and map locations are Lifespark's own (lifespark.com/our-locations, Dec 2, 2026). The **$10,000 per community a month** budget is illustrative, not Lifespark's actual budget or a promised result, and every number (units, spend, leads, occupancy) is made up to show the reporting format.

**Live page:** https://saintpaulagency.github.io/lifespark-dashboard/

## What it reports, and what it doesn't

The page reports what the accounts and the sales CRM say. It has no recommendations, targets or before/after comparisons: Lifespark already advertises, so there is no baseline to measure an agency's impact against, and their benchmarks and primary KPI haven't been agreed yet. Cost per move-in is not shown; cost per inquiry appears only in the channel detail.

The opening view leads with three numbers, in this order:

1. **Ad investment** (sample budget).
2. **Inquiries**: from paid ads and in total from all sources, side by side.
3. **Total move-ins (all sources)**: every move-in, whatever the lead source, so it doesn't imply each one came from an ad.

Occupancy appears only as supporting context (a line under the headline numbers, a scorecard column and a map option).

## One link, any location, four ways to view it

Pick **Location** (all communities, one of six regions, or any community) and a **period** (Jun – Nov 2026, a month, the last 30 or 7 days, or custom dates). Everything follows both, and **Copy link** shares exactly what's on screen.

| View | What it's for |
|---|---|
| **Dashboard** | Overview, Communities and Channels. Click a community on the map or in a table to open it. |
| **Presentation** | A 10-slide deck from the same numbers. Arrow keys to move, **F** for full screen. |
| **Report / PDF** | Letter-size pages. **Download PDF / Print** saves it as a PDF. Printing from any view prints the report. |
| **Data** | Every dataset as CSV (full file, or just this location and period), previews, a copy-ready email summary and definitions. |

## Dashboard tabs

- **Overview:** the three headline numbers with occupancy as context; ad investment by channel; inquiries over time (total and paid ads); inquiries by source; inquiries → tours → move-ins split by lead source; the map (color by paid-ad inquiries, total inquiries, move-ins or occupancy); and the regions table (or, for one community, how it compares with the average community).
- **Communities:** averages per community, the map, the regions table and the sortable community scorecard (ad investment, paid-ad inquiries, total inquiries, tours, move-ins, occupancy).
- **Channels:** Google Search, Performance Max, Meta and billboards side by side, channel detail (impressions, clicks, inquiries, cost per inquiry, tour rate), paid-ad inquiries by channel over time, cost per inquiry by region and channel, and the billboard near each community (from Saint Paul Agency's digital board inventory, within 5 miles).

## Sample setup

- 52 communities, all advertising, in six regions: North Metro (12), East & South Metro (9), West Metro (12), Outer Metro (7), Greater Minnesota (7), Wisconsin (5).
- **$10,000 a month per community, exactly, every month** ($520,000 a month, $3,120,000 for Jun 1 – Nov 30, 2026).
  - With a digital board within 5 miles (26 communities): Google Search $4,000, Performance Max $2,000, Meta $2,500, billboard $1,500 (an 8-second spot every 96 seconds, 900 plays a day).
  - Without one: Google Search $4,800, Performance Max $2,200, Meta $3,000.

## Files

```
index.html             the page
assets/css/app.css     SPA brand styles (Poppins, navy/royal/sky)
assets/js/charts.js    small chart kit (lines, bars, tables, community map), no dependencies
assets/js/app.js       rollups by location and period, the four views, slides and report
assets/js/data.js      the dataset the page reads (window.LS)
data/*.csv             the same data as CSV files
tools/                 rebuilds data.js and the CSVs; check_page.js tests every view
```

## Swapping in real data

The page only reads `assets/js/data.js`. Replace the sample generator in `tools/make_data.py` with real exports and keep the same shapes:

- **Ads:** daily spend, impressions and clicks per community and channel (Google Ads campaigns split by community, Meta ad sets by community, the billboard vendor's proof-of-play).
- **Sales CRM:** every inquiry, tour and move-in with its date, community and lead source (call tracking numbers, web forms, Meta lead forms, referrals).
- **Occupancy:** units per community and daily move-ins and move-outs (or month-end occupied units).

```bash
cd tools && npm install && cd ..
python3 tools/make_data.py      # writes assets/js/data.js and data/*.csv
```

## Checks before publishing

Serve the folder (`python3 -m http.server 8765`), then run `node tools/check_page.js http://localhost:8765/index.html <screenshot folder>`. It opens every tab, slide, report and data view for all communities, two regions and two communities, at desktop light and dark, tablet, and phone light and dark. It fails on overlapping text, a label on a map dot, contrast under 7:1, sideways scroll, anything running past a slide, a report page taller than letter size, or a console error.

Prepared by [Saint Paul Agency](https://saintpaulagency.com).
