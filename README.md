# B2B Intelligence MCP Server (`b2b-intelligence-mcp`)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![MCP](https://img.shields.io/badge/MCP-1.x-blue.svg)](https://modelcontextprotocol.io)
[![Glama MCP Server](https://glama.ai/mcp/servers/Atharros/b2b-intelligence-mcp/badge)](https://glama.ai/mcp/servers/Atharros/b2b-intelligence-mcp)

A lightweight **Model Context Protocol (MCP)** server giving **Claude Desktop, Claude Code, Cursor, Windsurf, and VS Code** direct access to **7 zero-browser, PII-conscious B2B intelligence tools** powered by hosted Apify Actors (transparent Pay-per-Event pricing, zero headless browser bloat, zero residential proxy markups).

## Try Online via Glama

This server is listed on [Glama MCP Servers](https://glama.ai/mcp/servers/Atharros/b2b-intelligence-mcp), where you can:

- browse all 7 tools, input schemas, and check the server's quality score
- test the server online before installing using [MCP Inspector](https://glama.ai/mcp/inspector)

## Available MCP Tools (7)

| Tool | Description | Hosted Actor |
| :--- | :--- | :--- |
| `verify_global_kyb` | Multi-source KYB due diligence across **GLEIF LEI (+ parents), EU VIES VAT, SEC EDGAR, US OFAC SDN sanctions & IANA RDAP** → 0–100 `kybTrustScore` & risk tier. | [global-kyb-due-diligence-mcp](https://apify.com/3DPrintHelmstedt/global-kyb-due-diligence-mcp) |
| `search_public_tenders` | Unified transatlantic public procurement search across **EU TED Europa v3, UK Contracts Finder (OCDS) & USAspending.gov v2** with `bidFitScore`. | [eu-uk-us-public-tenders-mcp](https://apify.com/3DPrintHelmstedt/eu-uk-us-public-tenders-mcp) |
| `audit_ai_readiness` | Zero-browser GEO/SEO audit of 12 AI bots in `robots.txt`, `/llms.txt`, JSON-LD, security headers & SPF/DMARC (0–100 score + fixes). | [ai-readiness-geo-auditor](https://apify.com/3DPrintHelmstedt/ai-readiness-geo-auditor) |
| `enrich_dach_company` | GDPR-safe DE/AT/CH Impressum legal entity extraction (HRB/HRA/FN, VAT ID) + live **EU VIES** validation & tech stack. | [dach-company-enrichment](https://apify.com/3DPrintHelmstedt/dach-company-enrichment) |
| `fetch_ats_company_jobs` | Official **Greenhouse, Ashby & Lever** JSON API job & salary extractor with ATS auto-detection. | [ats-company-jobs-mcp](https://apify.com/3DPrintHelmstedt/ats-company-jobs-mcp) |
| `scan_saas_opportunities` | Underserved SaaS/plugin niche finder across **WordPress.org, Hacker News Algolia & GitHub** APIs (0–100 score, 0 PII). | [saas-opportunity-radar](https://apify.com/3DPrintHelmstedt/saas-opportunity-radar) |
| `monitor_eu_deals` | Real-time European deals monitor across **MyDealz DE, Preisjaeger AT, Dealabs FR, HotUKDeals UK, Chollometro ES, Pepper PL & NL**. | [eu-pepper-deals-monitor](https://apify.com/3DPrintHelmstedt/eu-pepper-deals-monitor) |

## Quickstart

### 1. Build Locally

```bash
git clone https://github.com/Atharros/b2b-intelligence-mcp.git
cd b2b-intelligence-mcp
npm install && npm run build
```

### 2. Add to Claude Desktop / Cursor / VS Code (`.mcp.json`)

Get a free Apify API token at [console.apify.com/settings/integrations](https://console.apify.com/settings/integrations) ($5/mo free credits included):

```json
{
  "mcpServers": {
    "b2b-intelligence": {
      "command": "node",
      "args": ["/absolute/path/to/b2b-intelligence-mcp/dist/index.js"],
      "env": {
        "APIFY_TOKEN": "<YOUR_APIFY_TOKEN>"
      }
    }
  }
}
```

### 3. Or Run via Docker

```bash
docker build -t b2b-intelligence-mcp .
docker run -i --rm -e APIFY_TOKEN="$APIFY_TOKEN" b2b-intelligence-mcp
```

## Live Open Benchmarks & n8n Templates

- Interactive Benchmarks (Top-40 `llms.txt`, 3,319 live ATS roles, Global KYB Showcase): https://atharros.github.io/apify-mcp-toolkit/
- Free n8n Workflow Templates: https://github.com/Atharros/apify-mcp-toolkit

## License

MIT
