#!/usr/bin/env python3
"""Run the Sunbelt Network Businesses for Sale Scraper and save the results.

Actor: https://apify.com/foundry-data/sunbelt-network-scraper

Setup:
    pip install -r requirements.txt
    export APIFY_TOKEN="your-apify-api-token"   # Apify Console > Settings > API & Integrations
    python run_sunbelt.py
"""

import csv
import json
import os
import sys

from apify_client import ApifyClient

ACTOR_ID = "foundry-data/sunbelt-network-scraper"

RUN_INPUT = {
    "state": "Texas",
    "industry": "Manufacturing",
    "minCashFlow": 250000,
    "maxListings": 50,
    "includeDetails": True,  # adds full financials, description, and broker contacts
}


def main() -> int:
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        print("Set the APIFY_TOKEN environment variable first.", file=sys.stderr)
        return 1

    client = ApifyClient(token)

    # Optional: cap what this run may cost (Pay-Per-Event budget in USD).
    run = client.actor(ACTOR_ID).call(run_input=RUN_INPUT, max_total_charge_usd=1.00)
    if run is None or run.status != "SUCCEEDED":
        print(f"Run did not succeed: {getattr(run, 'status', 'no run returned')}", file=sys.stderr)
        return 1

    items = client.dataset(run.default_dataset_id).list_items(clean=True).items
    print(f"Fetched {len(items)} Sunbelt businesses for sale (run {run.id}).")

    with open("sunbelt-listings.json", "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)

    if items:
        columns = list(dict.fromkeys(k for item in items for k in item))
        with open("sunbelt-listings.csv", "w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=columns)
            writer.writeheader()
            writer.writerows(items)

    for item in items[:5]:
        print(
            f"- {item.get('title')} | {item.get('location')} | "
            f"asking {item.get('askingPriceRaw')} | cash flow {item.get('cashFlowRaw')} | "
            f"broker {item.get('brokerName')}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
