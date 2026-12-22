# Use Foundry Data Actors from Claude, Cursor, and other AI agents (MCP)

The [Apify MCP server](https://mcp.apify.com) lets AI agents call Apify Actors as tools. The config in [`apify-mcp-config.json`](apify-mcp-config.json) loads exactly three Foundry Data Actors, plus the `get-dataset-items` tool for reading results:

| MCP tool name | Actor |
| --- | --- |
| `foundry-data--sunbelt-network-scraper` | [Sunbelt Network Businesses for Sale Scraper](https://apify.com/foundry-data/sunbelt-network-scraper) |
| `foundry-data--sba-loan-leads` | [SBA 7(a) & 504 Loan Leads Scraper](https://apify.com/foundry-data/sba-loan-leads) |
| `foundry-data--fda-warning-letters-scraper` | [FDA Warning Letters Scraper & Monitor](https://apify.com/foundry-data/fda-warning-letters-scraper) |

Loading only these tools keeps the agent's context small and makes routing predictable.

## Claude Desktop

1. Open **Settings > Developer > Edit Config** (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`).
2. Paste the contents of [`apify-mcp-config.json`](apify-mcp-config.json).
3. Replace `<YOUR_APIFY_TOKEN>` with your Apify API token (Apify Console > Settings > API & Integrations).
4. Restart Claude Desktop.

```json
{
  "mcpServers": {
    "apify-foundry-data": {
      "url": "https://mcp.apify.com?tools=foundry-data/sunbelt-network-scraper,foundry-data/sba-loan-leads,foundry-data/fda-warning-letters-scraper,get-dataset-items",
      "headers": {
        "Authorization": "Bearer <YOUR_APIFY_TOKEN>"
      }
    }
  }
}
```

Prefer not to store a token in the config? Use OAuth instead: set the URL to `https://mcp.apify.com?tools=foundry-data/sunbelt-network-scraper,foundry-data/sba-loan-leads,foundry-data/fda-warning-letters-scraper,get-dataset-items` and remove the `headers` block. Claude opens a browser window so you can sign in to Apify on first use.

## Cursor

Add this to `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (one project). It reads the token from an `APIFY_TOKEN` environment variable:

```json
{
  "mcpServers": {
    "apify-foundry-data": {
      "url": "https://mcp.apify.com?tools=foundry-data/sunbelt-network-scraper,foundry-data/sba-loan-leads,foundry-data/fda-warning-letters-scraper,get-dataset-items",
      "headers": {
        "Authorization": "Bearer ${env:APIFY_TOKEN}"
      }
    }
  }
}
```

If your client cannot connect to remote MCP servers directly, run the local stdio server instead:

```json
{
  "mcpServers": {
    "apify-foundry-data": {
      "command": "npx",
      "args": ["-y", "@apify/actors-mcp-server", "--tools", "foundry-data/sunbelt-network-scraper,foundry-data/sba-loan-leads,foundry-data/fda-warning-letters-scraper,get-dataset-items"],
      "env": { "APIFY_TOKEN": "<YOUR_APIFY_TOKEN>" }
    }
  }
}
```

## Example prompts

- "Find Sunbelt Network manufacturing businesses for sale in Texas with at least $250,000 cash flow, and list the broker contact for each."
- "Show me the newest SBA 7(a) change-of-ownership loans in Florida over $1 million, with borrower, lender, and NAICS industry."
- "List FDA warning letters issued by CDER since October 2026 that cite 21 CFR 211, and summarize the violations."

Runs are billed to the Apify account that owns the token, at each Actor's Pay-Per-Event price. See the [Apify MCP documentation](https://docs.apify.com/platform/integrations/mcp) for the latest client options.
