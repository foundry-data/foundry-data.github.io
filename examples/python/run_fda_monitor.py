#!/usr/bin/env python3
"""Weekly FDA warning letter monitor using the FDA Warning Letters Scraper & Monitor.

Actor: https://apify.com/foundry-data/fda-warning-letters-scraper

With monitorMode enabled, each run returns ONLY newly posted warning letters
(changeType = "new_letter") and letters whose status changed, such as a newly
posted closeout ("closeout_added") or company response ("response_added").
FDA typically posts new warning letters weekly, usually on Tuesdays.

Setup:
    pip install -r requirements.txt
    export APIFY_TOKEN="your-apify-api-token"
    python run_fda_monitor.py
"""

import csv
import json
import os
import sys
from datetime import datetime, timezone

from apify_client import ApifyClient

ACTOR_ID = "foundry-data/fda-warning-letters-scraper"

RUN_INPUT = {
    "monitorMode": True,
    "monitorStateName": "fda-warning-letters-monitor",
    "maxLetters": 100,
    "includeLetterDetails": True,  # MARCS-CMS ID, recipient name/title/address, product type
    "includeFullText": True,       # full cleaned letter text
    "openOnly": False,
    # Optional filters, e.g.:
    # "issuingOffice": "CDER",
    # "subjectKeyword": "CGMP",
    # "companyName": "Pfizer",
}


def flatten(item: dict) -> dict:
    return {k: "; ".join(map(str, v)) if isinstance(v, list) else v for k, v in item.items()}


def main() -> int:
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        print("Set the APIFY_TOKEN environment variable first.", file=sys.stderr)
        return 1

    client = ApifyClient(token)
    run = client.actor(ACTOR_ID).call(run_input=RUN_INPUT, max_total_charge_usd=2.00)
    if run is None or run.status != "SUCCEEDED":
        print(f"Run did not succeed: {getattr(run, 'status', 'no run returned')}", file=sys.stderr)
        return 1

    items = client.dataset(run.default_dataset_id).list_items(clean=True).items
    if not items:
        print("No new FDA warning letters or status changes since the previous monitor run.")
        return 0

    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    json_path = f"fda-warning-letters-{stamp}.json"
    csv_path = f"fda-warning-letters-{stamp}.csv"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)

    columns = list(dict.fromkeys(k for item in items for k in item))
    with open(csv_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=columns)
        writer.writeheader()
        writer.writerows(flatten(item) for item in items)

    print(f"{len(items)} FDA warning letter records returned. Saved {json_path} and {csv_path}.")
    for item in items:
        contact = " ".join(x for x in [item.get("recipientName"), item.get("recipientTitle")] if x)
        citations = ", ".join(item.get("citedCfrSections") or []) or "no CFR citations extracted"
        print(
            f"- [{item.get('changeType') or 'letter'}] {item.get('letterIssueDate')} | "
            f"{item.get('companyName')} | {item.get('issuingOffice')} | {citations}"
            + (f" | {contact}" if contact else "")
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
