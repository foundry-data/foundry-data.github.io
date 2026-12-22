// Weekly FDA warning letter monitor using the FDA Warning Letters Scraper & Monitor.
// Actor: https://apify.com/foundry-data/fda-warning-letters-scraper
//
// With monitorMode enabled, each run returns ONLY newly posted warning letters
// (changeType = "new_letter") and letters whose status changed, such as a newly
// posted closeout ("closeout_added") or company response ("response_added").
// FDA typically posts new warning letters weekly, usually on Tuesdays.
//
// Setup:
//   npm install
//   export APIFY_TOKEN="your-apify-api-token"
//   node run_fda_monitor.mjs

import { writeFile } from 'node:fs/promises';
import { ApifyClient } from 'apify-client';

const ACTOR_ID = 'foundry-data/fda-warning-letters-scraper';

const input = {
  monitorMode: true,
  monitorStateName: 'fda-warning-letters-monitor',
  maxLetters: 100,
  includeLetterDetails: true, // MARCS-CMS ID, recipient name/title/address, product type
  includeFullText: true, // full cleaned letter text
  openOnly: false,
  // Optional filters, e.g.:
  // issuingOffice: 'CDER',
  // subjectKeyword: 'CGMP',
  // companyName: 'Pfizer',
};

const token = process.env.APIFY_TOKEN;
if (!token) {
  console.error('Set the APIFY_TOKEN environment variable first.');
  process.exit(1);
}

const client = new ApifyClient({ token });
const run = await client.actor(ACTOR_ID).call(input, { maxTotalChargeUsd: 2.0 });
if (run.status !== 'SUCCEEDED') {
  console.error(`Run did not succeed: ${run.status}`);
  process.exit(1);
}

const { items } = await client.dataset(run.defaultDatasetId).listItems({ clean: true });
if (!items.length) {
  console.log('No new FDA warning letters or status changes since the previous monitor run.');
  process.exit(0);
}

const stamp = new Date().toISOString().slice(0, 10);
await writeFile(`fda-warning-letters-${stamp}.json`, JSON.stringify(items, null, 2));
await writeFile(`fda-warning-letters-${stamp}.csv`, toCsv(items));
console.log(`${items.length} FDA warning letter records returned. Saved fda-warning-letters-${stamp}.json/.csv.`);

for (const item of items) {
  const contact = [item.recipientName, item.recipientTitle].filter(Boolean).join(' ');
  const citations = (item.citedCfrSections ?? []).join(', ') || 'no CFR citations extracted';
  console.log(
    `- [${item.changeType ?? 'letter'}] ${item.letterIssueDate} | ${item.companyName} | ` +
      `${item.issuingOffice} | ${citations}${contact ? ` | ${contact}` : ''}`,
  );
}

function toCsv(rows) {
  if (!rows.length) return '';
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const escape = (value) => {
    if (value === null || value === undefined) return '';
    const text = Array.isArray(value)
      ? value.join('; ')
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [columns.join(','), ...rows.map((row) => columns.map((c) => escape(row[c])).join(','))].join('\n') + '\n';
}
