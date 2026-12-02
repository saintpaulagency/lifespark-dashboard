# Lifespark: ad performance by community (sample)

A Saint Paul Agency reporting page for **Lifespark** and its 52 senior living communities in Minnesota and Wisconsin. It shows the whole company at once, any region, or a single community, and whether the ads moved inquiries, tours, move-ins and occupancy.

> **Sample data.** The community names, addresses and map locations are Lifespark's own (lifespark.com/our-locations, Dec 2, 2026). Every number (units, spend, leads, occupancy) is made up to show the reporting format.

**Live page:** https://saintpaulagency.github.io/lifespark-dashboard/

## One link, any location, four ways to view it

Pick **Location** (all communities, one of six regions, or any community) and a **period** (the full Jun–Nov campaign, a month, the last 30 or 7 days, or custom dates). Everything follows both, and **Copy link** shares exactly what's on screen.

| View | What it's for |
|---|---|
| **Dashboard** | Overview, Communities, Channels, and Before & after. Click a community on the map or in a table to open it. |
| **Presentation** | A 12-slide deck from the same numbers. Arrow keys to move, **F** for full screen. |
| **Report / PDF** | Letter-size pages. **Download PDF / Print** saves it as a PDF. Printing from any view prints the report. |
| **Data** | Every dataset as CSV (full file, or just this location and period), previews, a copy-ready email summary and definitions. |

## What's in it

The page reports what the accounts say and nothing more: no recommendations or strategy. Reports and recommendations are made separately from this data.

- **Overview:** the headline numbers, ad spend, inquiries and move-ins from ads, cost per move-in, occupancy against May 31 (the day before ads started), a map of every community colored by occupancy change, the inquiry → tour → move-in funnel, inquiries by source, the inquiry trend against the Jan–May pace, and the lowest and highest cost per move-in (or, for one community, how it ranks).
- **Communities:** the community scorecard (sortable), the map, and results by region.
- **Channels:** Google Search, Performance Max, Meta and billboards side by side, inquiries by channel over time, cost per inquiry by region and channel, and the billboard near each community (from Saint Paul Agency's digital board inventory, within 5 miles).
- **Before & after:** six communities, one per region, ran no ads as a comparison group. The tab shows inquiries, tours, move-ins and occupancy before (Jan–May) and after the ads started, for advertised communities and the comparison group side by side, and by region.

## Sample setup

- 52 communities; 46 advertised and 6 in the comparison group (Landmark of Fridley, Polar Ridge, Harrison Bay, Cedar Creek, Highland, Kettle Park).
- **$2,500 a month per advertised community, exactly, every month** ($115,000 a month, $690,000 for Jun 1 – Nov 30, 2026).
  - With a digital board within 5 miles (23 communities): Google Search $800, Performance Max $450, Meta $750, billboard $500.
  - Without one: Google Search $1,100, Performance Max $550, Meta $850.
- Sales data runs from Jan 1 so the months before the ads can be compared.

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

Serve the folder (`python3 -m http.server 8765`), then run `node tools/check_page.js http://localhost:8765/index.html <screenshot folder>`. It opens every tab, slide, report and data view for all communities, a region, an advertised community and a comparison community, at desktop light and dark, tablet, and phone light and dark. It fails on overlapping text, a label on a map dot, contrast under 7:1, sideways scroll, anything running past a slide, a report page taller than letter size, or a console error.

Prepared by [Saint Paul Agency](https://saintpaulagency.com).
