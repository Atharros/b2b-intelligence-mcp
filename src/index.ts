#!/usr/bin/env node
/**
 * B2B Intelligence MCP Server
 *
 * Exposes 7 zero-browser, Pay-per-Event Apify Actors as native Model Context Protocol (MCP) tools
 * for Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, and custom AI agents.
 *
 * Authentication: set environment variable APIFY_TOKEN.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const APIFY_BASE = "https://api.apify.com/v2/acts";
const CREATOR = "3DPrintHelmstedt";

async function runApifyActor(actorSlug: string, input: Record<string, unknown>, timeoutMs = 90_000): Promise<unknown> {
  const token = (process.env.APIFY_TOKEN || "").trim();
  if (!token) {
    throw new Error(
      "APIFY_TOKEN environment variable is required. Get a free token at https://console.apify.com/settings/integrations"
    );
  }

  const url = `${APIFY_BASE}/${CREATOR}~${actorSlug}/run-sync-get-dataset-items?timeout=90`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "b2b-intelligence-mcp/1.0.0",
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    if (!resp.ok) {
      const errText = (await resp.text()).slice(0, 400);
      throw new Error(`Apify API error (${resp.status}) on ${actorSlug}: ${errText}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

function formatResult(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

const server = new McpServer({
  name: "b2b-intelligence-mcp",
  version: "1.0.0",
});

// 1. Global KYB & Entity Due-Diligence Engine
server.tool(
  "verify_global_kyb",
  "Run multi-source Know-Your-Business (KYB) due diligence across 5 official APIs: GLEIF LEI (+ corporate parents), EU VIES VAT, US SEC EDGAR filings, US OFAC SDN corporate sanctions & IANA RDAP domain age. Returns 0-100 kybTrustScore & riskTier.",
  {
    entities: z
      .array(
        z.object({
          name: z.string().min(2).describe("Corporate legal name (e.g. 'Siemens Aktiengesellschaft')"),
          country: z.string().optional().describe("Optional ISO-2 country code (e.g. 'DE', 'US')"),
          domain: z.string().optional().describe("Optional corporate domain for RDAP age & DNS checks"),
          vatId: z.string().optional().describe("Optional EU VAT ID for live VIES validation (e.g. 'DE129274202')"),
          lei: z.string().optional().describe("Optional 20-char GLEIF LEI"),
          ticker: z.string().optional().describe("Optional US stock ticker (e.g. 'AAPL')"),
        })
      )
      .min(1)
      .max(20)
      .describe("Corporate entities to verify"),
    checkSanctions: z.boolean().default(true).describe("Screen against live US Treasury OFAC SDN entities"),
    checkSecEdgar: z.boolean().default(true).describe("Match US public filings on SEC EDGAR"),
    checkDomainTrust: z.boolean().default(true).describe("Check IANA RDAP domain age & SPF/DMARC"),
    resolveParents: z.boolean().default(true).describe("Resolve GLEIF direct & ultimate corporate parent"),
  },
  async (params) => {
    const data = await runApifyActor("global-kyb-due-diligence-mcp", params, 120_000);
    return formatResult(data);
  }
);

// 2. EU, UK & US Public Tenders Intelligence
server.tool(
  "search_public_tenders",
  "Search government tenders & federal contract awards across EU TED Europa v3, UK Contracts Finder (OCDS) & USAspending.gov v2 in one unified schema with 0-100 bidFitScore.",
  {
    keywords: z.array(z.string().min(2)).min(1).max(5).describe("Procurement keywords (e.g. ['software', 'cybersecurity'])"),
    sources: z
      .array(z.enum(["ted_eu", "uk_contracts", "us_spending"]))
      .default(["ted_eu", "uk_contracts", "us_spending"])
      .describe("Government portals to query"),
    countries: z.array(z.string()).default([]).describe("Optional ISO-2 target countries (e.g. ['DE', 'GB', 'US'])"),
    daysBack: z.number().int().min(1).max(365).default(60).describe("Lookback window in days"),
    minValue: z.number().min(0).default(0).describe("Optional minimum contract value"),
    maxResultsPerSource: z.number().int().min(1).max(25).default(5).describe("Max notices per portal & keyword"),
  },
  async (params) => {
    const data = await runApifyActor("eu-uk-us-public-tenders-mcp", params);
    return formatResult(data);
  }
);

// 3. Website AI-Readiness, GEO & Tech-Health Auditor
server.tool(
  "audit_ai_readiness",
  "Audit websites for AI Search Readiness (GEO): robots.txt governance for 12 AI crawlers (OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot), /llms.txt, Schema.org JSON-LD, security headers & SPF/DMARC. Returns 0-100 score + prioritized fixes.",
  {
    domains: z.array(z.string().min(3)).min(1).max(50).describe("Domains or URLs to audit (e.g. ['https://stripe.com'])"),
    checkDns: z.boolean().default(true).describe("Check MX, SPF and DMARC DNS records"),
    checkSitemap: z.boolean().default(true).describe("Validate sitemap.xml"),
  },
  async (params) => {
    const data = await runApifyActor("ai-readiness-geo-auditor", params);
    return formatResult(data);
  }
);

// 4. DACH Company & Impressum Enrichment + EU VIES VAT Check
server.tool(
  "enrich_dach_company",
  "Extract German (DE), Austrian (AT) & Swiss (CH) legal entity data from Impressum pages (HRB/HRA/FN/UID, legal form, VAT ID) + live EU VIES validation, tech stack & DNS. GDPR-conscious (natural persons filtered by default).",
  {
    domains: z.array(z.string().min(3)).min(1).max(50).describe("DACH company domains (e.g. ['https://www.heise.de'])"),
    validateVatVies: z.boolean().default(true).describe("Validate extracted EU VAT IDs live via EU VIES API"),
    checkDns: z.boolean().default(true).describe("Check MX, SPF and DMARC"),
    includeNaturalPersonNames: z.boolean().default(false).describe("Keep false for GDPR PII minimization"),
  },
  async (params) => {
    const data = await runApifyActor("dach-company-enrichment", params);
    return formatResult(data);
  }
);

// 5. Multi-ATS Company Jobs & Hiring Signals (Greenhouse, Lever & Ashby)
server.tool(
  "fetch_ats_company_jobs",
  "Extract live company job openings, remote roles, departments & published salary ranges from official Greenhouse, Ashby & Lever JSON APIs with automatic ATS detection.",
  {
    companies: z
      .array(z.string().min(2))
      .min(1)
      .max(25)
      .describe("Company slugs or URLs (e.g. ['ashby:linear', 'greenhouse:stripe', 'lever:palantir'])"),
    keywords: z.array(z.string()).default([]).describe("Optional title/department keywords"),
    locationFilter: z.string().default("").describe("Optional location substring (e.g. 'Europe', 'Remote')"),
    remoteOnly: z.boolean().default(false).describe("Only return remote roles"),
    maxJobsPerCompany: z.number().int().min(1).max(100).default(15).describe("Max jobs per company"),
  },
  async (params) => {
    const data = await runApifyActor("ats-company-jobs-mcp", params);
    return formatResult(data);
  }
);

// 6. SaaS & Plugin Opportunity Radar
server.tool(
  "scan_saas_opportunities",
  "Discover underserved micro-SaaS & plugin niches via official WordPress.org, Hacker News Algolia & GitHub APIs with 0-100 opportunityScore highlighting high-install/low-rated/stale incumbents (0 PII).",
  {
    keywords: z.array(z.string().min(2)).min(1).max(10).describe("Niche keywords (e.g. ['invoice', 'gdpr'])"),
    sources: z
      .array(z.enum(["wordpress", "hackernews", "github"]))
      .default(["wordpress", "hackernews", "github"])
      .describe("Ecosystems to query"),
    maxItemsPerSource: z.number().int().min(1).max(25).default(5).describe("Max scored items per source & keyword"),
    minActiveInstalls: z.number().int().min(0).default(1000).describe("Min WordPress active installs"),
  },
  async (params) => {
    const data = await runApifyActor("saas-opportunity-radar", params);
    return formatResult(data);
  }
);

// 7. EU Deals Monitor (Pepper Network)
server.tool(
  "monitor_eu_deals",
  "Monitor live European deals across 7 Pepper Network sites (MyDealz DE, Preisjaeger AT, Dealabs FR, HotUKDeals UK, Chollometro ES, Pepper PL & NL) via official XML feeds.",
  {
    sites: z
      .array(z.enum(["mydealz", "preisjaeger", "dealabs", "hotukdeals", "chollometro", "pepper_pl", "pepper_nl"]))
      .default(["mydealz"])
      .describe("Pepper sites to query"),
    feedType: z.enum(["hot", "new", "discussed"]).default("hot").describe("Feed type"),
    keywords: z.array(z.string()).default([]).describe("Optional keyword filters"),
    minTemperature: z.number().int().default(0).describe("Minimum community temperature (°)"),
    maxPrice: z.number().min(0).default(0).describe("Optional max numeric price (0 = disabled)"),
    maxDealsPerSite: z.number().int().min(1).max(50).default(10).describe("Max deals per site"),
  },
  async (params) => {
    const data = await runApifyActor("eu-pepper-deals-monitor", params);
    return formatResult(data);
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal error in b2b-intelligence-mcp:", err);
  process.exit(1);
});
