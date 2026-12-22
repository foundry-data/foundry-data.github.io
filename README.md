# Foundry Data: B2B, M&A, and public-data scrapers on Apify

**Foundry Data** builds focused, reliable data Actors on the [Apify Store](https://apify.com/foundry-data) for business acquisition, lending, and regulatory compliance teams. Every Actor returns clean, normalized JSON or CSV, runs on plain HTTP (no headless browser, no paid proxies), and uses **Pay-Per-Event** pricing, so you pay only for the records you receive.

- Website: [foundry-data.github.io](https://foundry-data.github.io/)
- Apify profile: [apify.com/foundry-data](https://apify.com/foundry-data)

## Actors

| Actor | What it extracts | Source updates | Key differentiators | Price (Pay-Per-Event) |
| --- | --- | --- | --- | --- |
| [**Sunbelt Network Businesses for Sale Scraper**](https://apify.com/foundry-data/sunbelt-network-scraper) | Businesses for sale from Sunbelt Network (~1,350 active listings): asking price, gross revenue, cash flow / SDE, down payment, industry, location, year established, employees, real estate, reason for sale, description | Listings change throughout the week | Detail-page enrichment with decoded broker office, name, phone, and email; filters by state, industry, asking price, and cash flow | **$0.003** per listing + **$0.003** per detail enrichment |
| [**SBA 7(a) & 504 Loan Leads Scraper**](https://apify.com/foundry-data/sba-loan-leads) | SBA 7(a) and 504 loan records from the official SBA FOIA dataset: borrower, address, loan amount, SBA guarantee, lender, NAICS industry, franchise, jobs supported, loan status, terms | Quarterly (SBA FOIA release) | **Both 7(a) and 504** in one Actor; **Change-of-Ownership** acquisition-lead tagging (`isAcquisitionLead`); derived `dealSizeTier` and `sbaGuaranteeRatio`; built-in `monitorMode`; auto-discovers the newest quarterly files | **$0.004** per loan record |
| [**FDA Warning Letters Scraper & Monitor**](https://apify.com/foundry-data/fda-warning-letters-scraper) | Official FDA warning letters across pharma, medical devices, biologics, food, supplements, cosmetics, and tobacco: company, issuing office, subject, dates, response and closeout status, full letter text | Weekly (FDA usually posts on Tuesdays) | Built-in `monitorMode` for new letters **and** closeout/response changes; **`citedCfrSections`** (21 CFR citations) and `violationCategories`; recipient executive name, title, and address; MARCS-CMS ID | **$0.008** per warning letter |

Prices shown are the standard (Free tier) Store prices. Paid Apify plans get automatic Store discounts of 10% (Starter), 20% (Scale), and 30% (Business). Each run also charges the standard Apify Actor start event ($0.00005).

## Quick links

| Resource | Link |
| --- | --- |
| Sample data (5 real rows each, JSON + CSV) | [samples/](samples/) |
| Python quickstarts (`apify-client`) | [examples/python/](examples/python/) |
| Node.js quickstarts (`apify-client`) | [examples/node/](examples/node/) |
| n8n weekly workflow templates | [examples/n8n/](examples/n8n/) |
| Claude / Cursor MCP config | [examples/mcp/](examples/mcp/) |

## Sample data

These files are real output from the current Actor builds, exported unchanged except for selecting 5 rows.

| Dataset | JSON | CSV | Notable fields |
| --- | --- | --- | --- |
| Sunbelt businesses for sale (Texas) | [sunbelt-sample.json](samples/sunbelt-sample.json) | [sunbelt-sample.csv](samples/sunbelt-sample.csv) | `askingPrice`, `grossRevenue`, `cashFlow`, `brokerName`, `brokerEmail` |
| SBA 7(a) Change-of-Ownership loans (Texas) | [sba-sample.json](samples/sba-sample.json) | [sba-sample.csv](samples/sba-sample.csv) | `isChangeOfOwnership`, `isAcquisitionLead`, `sbaGuaranteeRatio`, `dealSizeTier` |
| FDA warning letters | [fda-sample.json](samples/fda-sample.json) | [fda-sample.csv](samples/fda-sample.csv) | `citedCfrSections`, `violationCategories`, `recipientName`, `marcsCmsId`, `fullText` |

In the CSV files, list fields such as `citedCfrSections` are joined with `; `.

## Quickstart

### Python

```bash
pip install -r examples/python/requirements.txt
export APIFY_TOKEN="your-apify-api-token"   # Apify Console > Settings > API & Integrations
python examples/python/run_sunbelt.py
python examples/python/run_sba_monitor.py
python examples/python/run_fda_monitor.py
```

### Node.js

```bash
cd examples/node
npm install
export APIFY_TOKEN="your-apify-api-token"
node run_sunbelt.mjs
node run_sba_monitor.mjs
node run_fda_monitor.mjs
```

### REST API (no SDK)

```bash
curl -X POST "https://api.apify.com/v2/acts/foundry-data~sba-loan-leads/run-sync-get-dataset-items" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"program":"both","changeOfOwnershipOnly":true,"states":["TX"],"maxRecords":25}'
```

### AI agents (MCP)

Point Claude Desktop, Cursor, or any MCP client at the Apify MCP server with only the Foundry Data Actors loaded. See [examples/mcp/README.md](examples/mcp/README.md).

```json
{
  "mcpServers": {
    "apify-foundry-data": {
      "url": "https://mcp.apify.com?tools=foundry-data/sunbelt-network-scraper,foundry-data/sba-loan-leads,foundry-data/fda-warning-letters-scraper,get-dataset-items",
      "headers": { "Authorization": "Bearer <YOUR_APIFY_TOKEN>" }
    }
  }
}
```

## Weekly monitoring with Apify Schedules

SBA and FDA have a built-in **`monitorMode`**. The Actor remembers what it has already seen in a named key-value store, so each scheduled run returns **only new records** (and, for FDA, status changes). You are only charged for the records returned.

1. Open the Actor in Apify Console and set your filters.
2. Turn on **Monitor Mode** (`monitorMode: true`). Optionally set `monitorStateName` if you want separate monitors, for example one per state or issuing office.
3. Click **Save as a new task**.
4. Go to **Schedules > Create new**, choose **Weekly**, and attach the saved task.
5. Add an integration (Google Sheets, Slack, email, webhook, Make, n8n, or Zapier) to receive the results.

**SBA monitor input**

```json
{
  "program": "both",
  "changeOfOwnershipOnly": true,
  "monitorMode": true,
  "monitorStateName": "sba-loan-leads-monitor",
  "maxRecords": 500
}
```

- First run: returns the newest matching loans as a baseline and saves every matching loan as "seen".
- Later runs: return only loans not seen before, each with `isNewSinceLastRun: true`.

**FDA monitor input**

```json
{
  "monitorMode": true,
  "monitorStateName": "fda-warning-letters-monitor",
  "maxLetters": 100,
  "includeLetterDetails": true,
  "includeFullText": true
}
```

- First run: returns the newest matching letters with `changeType: "new_letter"` and saves a baseline.
- Later runs: return only newly posted letters (`new_letter`) and letters whose closeout or response status changed (`closeout_added`, `response_added`). A Wednesday schedule works well because FDA usually posts on Tuesdays.

**Sunbelt:** Sunbelt has no monitor mode, but stable `listingId` values make it easy to compare weekly snapshots and spot new or repriced listings. Save a task with your deal-box filters and schedule it weekly.

Prefer n8n? Import [examples/n8n/weekly-sba-acquisition-leads.json](examples/n8n/weekly-sba-acquisition-leads.json) or [examples/n8n/weekly-fda-warning-letters.json](examples/n8n/weekly-fda-warning-letters.json).

## Data sources and disclaimer

- SBA data comes from the official [SBA 7(a) & 504 FOIA dataset](https://data.sba.gov/dataset/7a-504-foia).
- FDA data comes from the official [FDA Warning Letters database](https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/compliance-actions-and-activities/warning-letters).
- Sunbelt data comes from public listing pages on [sunbeltnetwork.com](https://www.sunbeltnetwork.com/business-search/business-results/).
- Foundry Data is an independent publisher and is not affiliated with, endorsed by, or sponsored by Sunbelt Network, the U.S. Small Business Administration, or the U.S. Food and Drug Administration. Users are responsible for using the data in compliance with applicable laws and the source websites' terms.
