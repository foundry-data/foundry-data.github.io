#!/usr/bin/env python3
"""Weekly SBA acquisition-lead monitor using the SBA 7(a) & 504 Loan Leads Scraper.

Actor: https://apify.com/foundry-data/sba-loan-leads

With monitorMode enabled, the Actor remembers loans it has already returned (in the
key-value store named by monitorStateName). The first run returns a baseline of the
newest matching loans; every later run returns ONLY loans that are new since then.
SBA publishes updated FOIA files quarterly, so a weekly or monthly schedule is plenty.

Setup:
    pip install -r requirements.txt
    export APIFY_TOKEN="your-apify-api-token"
    python run_sba_monitor.py
"""

import csv
import json
import os
import sys
from datetime import datetime, timezone

from apify_client import ApifyClient

ACTOR_ID = "foundry-data/sba-loan-leads"

RUN_INPUT = {
    "program": "both",               # "7a", "504", or "both"
    "changeOfOwnershipOnly": True,   # only loans SBA flagged as Change of Ownership (acquisitions)
    "states": [],                    # e.g. ["TX", "FL"]; empty = all states
    "naicsPrefixes": [],             # e.g. ["5412"] for accounting / bookkeeping firms
    "sortByNewest": True,
    "monitorMode": True,
    "monitorStateName": "sba-loan-leads-monitor",
    "maxRecords": 500,
}


def main() -> int:
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        print("Set the APIFY_TOKEN environment variable first.", file=sys.stderr)
        return 1

    client = ApifyClient(token)
    run = client.actor(ACTOR_ID).call(run_input=RUN_INPUT, max_total_charge_usd=5.00)
    if run is None or run.status != "SUCCEEDED":
        print(f"Run did not succeed: {getattr(run, 'status', 'no run returned')}", file=sys.stderr)
        return 1

    items = client.dataset(run.default_dataset_id).list_items(clean=True).items
    if not items:
        print("No new SBA acquisition loans since the previous monitor run.")
        return 0

    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    json_path = f"sba-new-loans-{stamp}.json"
    csv_path = f"sba-new-loans-{stamp}.csv"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)

    columns = list(dict.fromkeys(k for item in items for k in item))
    with open(csv_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=columns)
        writer.writeheader()
        writer.writerows(items)

    print(f"{len(items)} SBA loan records returned. Saved {json_path} and {csv_path}.")
    for item in items[:10]:
        amount = item.get("grossApproval")
        amount_text = f"{amount:,.0f}" if isinstance(amount, (int, float)) else "n/a"
        print(
            f"- {item.get('approvalDate')} | {item.get('borrowerName')} | "
            f"{item.get('borrowerCity')}, {item.get('borrowerState')} | "
            f"{item.get('naicsDescription')} | {amount_text} USD | "
            f"lender {item.get('lenderName')} | {item.get('dealSizeTier')}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
