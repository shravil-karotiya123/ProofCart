# ProofCart — AI-Powered Product Truth Checker

n8n orchestration pipeline for consumer protection against misleading, conflicting, or incomplete product information.

## Pipeline Stages (47 nodes)
1. **Input & Validation** — `POST /check-product` accepts a single product (`product`, `url`, or `barcode`) or `products` (1–3 items for comparison), plus optional `category` (`auto` | `electronics` | `cosmetics` | `packaged_food`) and `language` (`en` | `hi` | `gu`).
2. **Input Resolution** — Routes URLs (Firecrawl v2 scrape), barcodes (Open Food Facts v2 API), and text into Gemini (`models/gemini-3.1-flash-lite`) to normalize brand, model, variant, category, and search queries.
3. **Multi-Source Collection** — Parallel HTTP branches for Marketplace Search (SerpAPI `gl=in`), Open Food Facts, Open Beauty Facts, Manufacturer/Regulatory Search (SerpAPI), and Community Reviews (SerpAPI), plus canonical page scraping via Firecrawl v2 (`https://api.firecrawl.dev/v2/scrape`).
4. **Structured Extraction & Normalization** — Strict JSON Schema extraction with `autoFix: true` and per-field `source_url` tagging; unit normalization (`mAh`, `ml`, `g`, `GB`, `hours`, `minutes`, `INR`).
5. **Gap, Conflict & Freshness Detection** — Category checklists, safety watchlist checks, numeric conflict detection (>5% spread across sources), price variance (>15%), semantic contradiction detection via Gemini, and outdated-listing flags.
6. **Batched Claim Verification** — Audits up to 10 prioritized claims per product in a single batched LLM call as `Supported` / `Unsupported` / `Contradicted` / `Vague`, labeling gaps explicitly as `"could not verify"`.
7. **Plain-Language Layer** — Explains jargon in 1–2 lines and summarizes safety/consumer impact in English, Hindi (`hi`), or Gujarati (`gu`).
8. **Fair Comparison & Transparent Scoring** — Builds an evidence-only comparison matrix for 2–3 products using:
   `clamp(0, 100, round(0.35*completeness + 0.30*claim_support + 0.20*source_agreement + 0.15*freshness - safety_penalty))`

## Files
- `product_truth_checker.json` — Importable n8n workflow JSON (pretty-printed, placeholder credentials only).
- `product_truth_checker.min.json` — Minified copy of the same workflow.
- `build_workflow.js` — Rebuilds both workflow JSON files cleanly.
- `validate_workflow_json.js` — Structural, UUID v4, expression, Merge-index, `onError`, and reachability validator.
- `simulate_workflow.js` — Mock end-to-end simulation of the Code nodes, validator, and scoring formula.
- `validate_payload.json` — Generated node-config schema validation payload.
- `ui/index.html` — Zero-build webhook test console (supports single product, 2–3 product comparison, Test vs Production URL, English/Hindi/Gujarati, Trust Score breakdown, red flags, claim audits, plain-language jargon, comparison matrix, cURL copy, and raw JSON view).
- `ui/server.js` & `ui/start_ui.bat` — Zero-dependency local Node.js server/proxy (`http://127.0.0.1:8787`) that avoids browser CORS/`OPTIONS` preflight errors when calling n8n Cloud webhooks.

## Running the Test UI (CORS-free)
Double-click `ui/start_ui.bat` or run:
```bash
node ui/server.js
```
Then open `http://127.0.0.1:8787` in your browser. *(On Test URL, click **Execute workflow** in n8n right before clicking **Run Truth Check**; on Production URL, publish the workflow first.)*

## Required Credentials (configure inside n8n UI — never commit keys)
1. **Google Gemini** (`googlePalmApi`, or n8n Cloud Gateway credits) — `Gemini Model (Deterministic)` and `Gemini Model (Narrative)`
2. **SerpAPI Key** (`httpQueryAuth`, Name: `api_key`) — all 3 SerpAPI search nodes
3. **Firecrawl Bearer Auth** (`httpBearerAuth`) — `Scrape Submitted URL` and `Scrape Canonical Page (Firecrawl)`

Open Food Facts and Open Beauty Facts require no credentials.

## Local Validation
```bash
node build_workflow.js
node validate_workflow_json.js
node simulate_workflow.js
```

## Example Request
```json
{
  "products": [
    { "product": "Boat Airdopes 141", "category": "electronics" },
    { "product": "Noise Buds VS104", "category": "electronics" }
  ],
  "language": "en"
}
```
