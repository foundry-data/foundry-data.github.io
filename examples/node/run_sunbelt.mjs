// Run the Sunbelt Network Businesses for Sale Scraper and save the results.
// Actor: https://apify.com/foundry-data/sunbelt-network-scraper
//
// Setup:
//   npm install
//   export APIFY_TOKEN="your-apify-api-token"   # Apify Console > Settings > API & Integrations
//   node run_sunbelt.mjs

import { writeFile } from 'node:fs/promises';
import { ApifyClient } from 'apify-client';

const ACTOR_ID = 'foundry-data/sunbelt-network-scraper';

const input = {
  state: 'Texas',
  industry: 'Manufacturing',
  minCashFlow: 250000,
  maxListings: 50,
  includeDetails: true, // adds full financials, description, and broker contacts
};

const token = process.env.APIFY_TOKEN;
if (!token) {
  console.error('Set the APIFY_TOKEN environment variable first.');
  process.exit(1);
}

const client = new ApifyClient({ token });

// Optional: cap what this run may cost (Pay-Per-Event budget in USD).
const run = await client.actor(ACTOR_ID).call(input, { maxTotalChargeUsd: 1.0 });
if (run.status !== 'SUCCEEDED') {
  console.error(`Run did not succeed: ${run.status}`);
  process.exit(1);
}

const { items } = await client.dataset(run.defaultDatasetId).listItems({ clean: true });
console.log(`Fetched ${items.length} Sunbelt businesses for sale (run ${run.id}).`);

await writeFile('sunbelt-listings.json', JSON.stringify(items, null, 2));
await writeFile('sunbelt-listings.csv', toCsv(items));

for (const item of items.slice(0, 5)) {
  console.log(
    `- ${item.title} | ${item.location} | asking ${item.askingPriceRaw} | ` +
      `cash flow ${item.cashFlowRaw} | broker ${item.brokerName}`,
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
