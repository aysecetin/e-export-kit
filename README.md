# Alibaba Export Kit

A small web demo of the daily work of an **e-export assistant on Alibaba.com**: write a listing, answer a buyer's RFQ with a correct Incoterm price and a PDF proforma invoice, report store KPIs, and pick a target market.

AI drafts the text (listing copy, buyer replies, market notes). The **numbers come from plain, tested functions**, so prices and KPIs are never guessed by the model.

All data is fictional: *Pamukkale Home Textiles* is an invented towel and bathrobe maker in Denizli. "Alibaba" is used only as the name of the platform.

![Overview](docs/screenshots/home.png)

## The four modules

| Module | What it does |
|---|---|
| **RFQ Responder + Proforma** | 3 sample buyer inquiries (German hotel supplier, Dubai wholesaler, US Amazon seller). Drafts a professional English reply; prices the order by Incoterm (EXW / FCA / FOB / CFR / CIF / DAP) with a who-pays table; builds a proforma invoice (parties, items, Incoterm + named place, payment terms, validity, packing, bank placeholder) and downloads it as **PDF**. |
| **Listing Optimizer** | Turns a Turkish product brief into an Alibaba-ready English listing: title (≤ 128 chars, main keyword first), 10 keywords, feature bullets, short description. A live ✓/✗ checklist re-checks the rules while you edit. |
| **Store Dashboard** | 12 weeks of store data: impressions, clicks, inquiries, orders, revenue, KWA ad spend. KPI tiles (CTR, inquiry rate, order rate, ROAS), weekly trend, per-product table, automatic comments on the strongest and weakest product, **Excel export** (.xlsx with live formulas). |
| **Market Snapshot** | Germany, USA, UAE and UK cards: demand note, typical buyer, suggested Incoterm and payment, what to watch out for. Clearly labelled as sample / estimated notes. "Which market for this product?" suggestion. |

![RFQ Responder](docs/screenshots/rfq.png)

<details>
<summary>More screenshots</summary>

![Listing Optimizer](docs/screenshots/listing.png)
![Store Dashboard](docs/screenshots/dashboard.png)
![Market Snapshot](docs/screenshots/markets.png)

</details>

## AI: live vs demo mode

The badge in the top-right corner shows which mode is on.

- **Demo mode (default).** No API key is needed. Every AI feature returns a prepared sample output, so the demo can be shown live at no cost. Sample replies still use the calculator's real numbers.
- **Live mode.** If `ANTHROPIC_API_KEY` is set on the server, the app calls the Claude API (`claude-opus-5-5`) from a Next.js route handler (`src/app/api/ai/route.ts`). The key is read only on the server and never reaches the browser. Requests use the API's server-side refusal fallback (`fallbacks: "default"`). If a live call fails, the app falls back to the sample output and marks it, so a demo never breaks.

Prices are always computed on the server by `calculateQuote()`; the model only receives the finished numbers and is told not to invent prices, certificates or test reports.

## How the price is built

`src/lib/pricing.ts` adds the cost layers each Incoterm puts on the seller:

| Term | Seller pays |
|---|---|
| EXW | goods |
| FCA | + export clearance + inland transport to the carrier |
| FOB | + origin port charges (THC) |
| CFR | + main freight |
| CIF | + insurance = (CFR value × 1.1) × rate |
| DAP | CFR + delivery to the named place (no insurance line; seller carries transit risk) |

Import clearance and duties stay with the buyer in every term shown here.

## Setup

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

Optional live AI:

```bash
cp .env.example .env.local   # then put your key in ANTHROPIC_API_KEY
```

Checks:

```bash
npm test             # Vitest: pricing per Incoterm, listing rules, dashboard ratios, proforma, API demo mode
npm run lint
npm run build
```

## Deploy (Vercel)

1. Push the repository to GitHub and import it in Vercel (framework: Next.js, no extra settings).
2. Optional: add `ANTHROPIC_API_KEY` under *Settings → Environment Variables* for live mode. Without it the deployed demo runs in demo mode.

## Project structure

```
src/
  app/                 routes: /, /rfq, /listing, /dashboard, /markets, /api/ai
  components/          UI (Shell, module views, shared ui.tsx)
  data/                fictional catalog, RFQs, sample listings, store data, market notes
  lib/
    pricing.ts         Incoterm price build-up (pure)
    listing.ts         listing rules (pure)
    metrics.ts         KPI maths (pure)
    proforma.ts        proforma model; proforma-pdf.ts renders it with jsPDF
    excel.ts           SheetJS export with Excel formulas
    i18n.ts            typed TR/EN dictionary
    store.ts           Zustand + localStorage (guarded with try/catch)
    ai/                demo-mode outputs and the client helper
  test/                Vitest tests
```

Tech: Next.js (App Router), React, TypeScript, Tailwind CSS, Zustand, Recharts, jsPDF, SheetJS, Vitest. No accounts and no database; your edits stay in your browser's localStorage.

## Why I built this (Neden yaptım)

**TR.** Digiloop'taki E-ihracat Uzman Yardımcısı pozisyonunun günlük işini (listeleme, RFQ yanıtı, Incoterm'e göre fiyat, proforma, mağaza raporu) somut olarak anladığımı göstermek istedim. Yapay zekayı metin taslağı için, rakamları ise test edilmiş hesaplarla kullanmak bence bu işin doğru dengesi: alıcıya hızlı yanıt, ama yanlış fiyat yok.

**EN.** I wanted to show that I understand the day-to-day work of an e-export assistant (listings, RFQ replies, Incoterm pricing, proforma invoices, store reports), not only the software. AI writes the drafts; tested functions own the numbers. That keeps replies fast without risking a wrong price.

<!-- Add your own measured time here once you have timed it, e.g. "Manual quote + proforma: ~X min → with the kit: ~Y min". Use only a number you measured. -->

---

Built by Ayşe Çetin · [aysecetin.github.io](https://aysecetin.github.io) · Fictional sample data.
