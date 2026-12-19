# ProofCart — Product Truth Checker UI

Evidence-led consumer product checker UI built with React 19, Vite, TypeScript, Tailwind CSS, and Framer Motion, following the `Product Truth Checker` `DESIGN.md` monochrome palette (`#1E1E1E`, `#F5F5F5`, `#FFFFFF`, `#D2D2D2`, `#565656`) and semantic status colors (`#17633D`, `#805000`, `#A52222`, `#2458C6` focus).

## Features

- **Universal Check Bar**: Tabs for Product name, Link, and Barcode (6–14 digits) with category checklist override (`auto`, `electronics`, `cosmetics`, `packaged_food`) and inline validation.
- **Disambiguation & Fair Comparison Pickers**: 2-column selectable modal layouts for narrowing ambiguous variants (brand, model, variant) and comparing 2–3 products strictly on evidence coverage, conflicts, and safety flags.
- **5-Stage Analysis Progress**: Identify product → Collect sources → Extract facts → Check claims → Prepare report, with indeterminate mode for live synchronous webhooks, `aria-live="polite"` updates, and retry with preserved input.
- **Evidence-First Product Report**: Sticky summary rail with transparent Trust Score formula, Safety & Regulatory flags sorted first, side-by-side conflicting values, filterable claim verification (`Supported`, `Unsupported`, `Contradicted`, `Vague`), normalized fact sheet (`Not found` labeled explicitly), expandable plain-language glossary (`en` / `hi` / `gu`), and source catalog with stable IDs (`[S1]`, `[S2]`, ...).
- **Live n8n Integration (`POST /check-product`)**: Configure your active n8n webhook URL inside **Pipeline connection** settings or via `.env` (`VITE_N8N_WEBHOOK_URL`). Sample report mode runs cleanly offline and explicitly labels built-in sample data.
- **Local History**: Saved in `localStorage` with instant reopen and deletion controls.

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Build check:

```bash
npm run build
```
