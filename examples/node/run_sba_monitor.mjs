// Weekly SBA acquisition-lead monitor using the SBA 7(a) & 504 Loan Leads Scraper.
// Actor: https://apify.com/foundry-data/sba-loan-leads
//
// With monitorMode enabled, the Actor remembers loans it has already returned (in the
// key-value store named by monitorStateName). The first run returns a baseline of the
// newest matching loans; every later run returns ONLY loans that are new since then.
// SBA publishes updated FOIA files quarterly, so a weekly or monthly schedule is plenty.
//
// Setup:
//   npm install
//   export APIFY_TOKEN="your-apify-api-token"
//   node run_sba_monitor.mjs

import { writeFile } from 'node:fs/promises';
import { ApifyClient } from 'apify-client';

const ACTOR_ID = 'foundry-data/sba-loan-leads';

const input = {
  program: 'both', // '7a', '504', or 'both'
  changeOfOwnershipOnly: true, // only loans SBA flagged as Change of Ownership (acquisitions)
  states: [], // e.g. ['TX', 'FL']; empty = all states
  naicsPrefixes: [], // e.g. ['5412'] for accounting / bookkeeping firms
  sortByNewest: true,
  monitorMode: true,
  monitorStateName: 'sba-loan-leads-monitor',
  maxRecords: 500,
};

const token = process.env.APIFY_TOKEN;
if (!token) {
  console.error('Set the APIFY_TOKEN environment variable first.');
  process.exit(1);
}

const client = new ApifyClient({ token });
const run = await client.actor(ACTOR_ID).call(input, { maxTotalChargeUsd: 5.0 });
if (run.status !== 'SUCCEEDED') {
  console.error(`Run did not succeed: ${run.status}`);
  process.exit(1);
}

const { items } = await client.dataset(run.defaultDatasetId).listItems({ clean: true });
if (!items.length) {
  console.log('No new SBA acquisition loans since the previous monitor run.');
  process.exit(0);
}

const stamp = new Date().toISOString().slice(0, 10);
await writeFile(`sba-new-loans-${stamp}.json`, JSON.stringify(items, null, 2));
await writeFile(`sba-new-loans-${stamp}.csv`, toCsv(items));
console.log(`${items.length} SBA loan records returned. Saved sba-new-loans-${stamp}.json/.csv.`);

for (const item of items.slice(0, 10)) {
  const amount = typeof item.grossApproval === 'number' ? item.grossApproval.toLocaleString('en-US') : 'n/a';
  console.log(
    `- ${item.approvalDate} | ${item.borrowerName} | ${item.borrowerCity}, ${item.borrowerState} | ` +
      `${item.naicsDescription} | ${amount} USD | lender ${item.lenderName} | ${item.dealSizeTier}`,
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
