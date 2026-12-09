# E-Export Kit

<!-- Add the live link here after the Vercel deploy: **Live demo:** https://your-project.vercel.app -->

A small web demo of the daily work of an **e-export assistant on Alibaba.com**: build showroom listings in English and Arabic, rank incoming RFQs and answer them from templates with a correct Incoterm price and a PDF proforma, report the month, and prepare a 48-hour export plan for a new manufacturer.

AI drafts and personalises the text (listings, buyer replies, analyst notes). The **numbers come from plain, tested functions**, so prices, opportunity scores and KPIs are never guessed by the model.

All data is fictional: *Pamukkale Home Textiles* is an invented towel and bathrobe maker in Denizli. "Alibaba.com" is mentioned only as the name of the platform; this is an independent demo, not affiliated with or endorsed by Alibaba.com. The design is original (white surfaces, one turquoise accent).

![Overview](docs/screenshots/home.png)

## Try it in 2 minutes

No account and no API key needed.

1. **RFQ Desk**: the inbox is sorted by opportunity score. Open the top inquiry (Saudi hotel, 98/100) and the vague French boutique at the bottom (29/100) to see why they differ.
2. Change the Incoterm in the calculator: the price in the reply template follows. Then switch the reply to **Arabic** and press **Personalise with AI** (a personalised text is saved as written; *Back to template* re-links it to the calculator).
3. Scroll to the proforma and **download the PDF**.
4. **Showroom & Listing**: generate the Arabic listing, then break the title on purpose and watch the ✓/✗ checklist react.
5. **Store Dashboard**: download the **Excel** file (the ratios are live formulas) and the **monthly report PDF**.
6. **48h Export Plan**: change the product group or add a certificate, press *Update plan*, and watch the markets change.

Use the **TR / EN** switch (top right) to flip the interface language.

## The five modules

| Module | What it does |
|---|---|
| **RFQ Desk** | 5 sample inquiries (Saudi hotel pre-opening, German hotel supplier, Dubai wholesaler, US Amazon seller, a vague French boutique), **ranked by a 0–100 opportunity score** (quantity vs MOQ, market, buyer clarity, completeness, response time; the breakdown is shown in one line). **Reply template library**: first reply, sample offer, price negotiation, day-3 follow-up; `{buyer}`, `{product}`, `{moq}`, prices… fill in from the inquiry and the calculator; AI personalises the template for the buyer, in **English or Arabic (RTL)**. Incoterm price calculator (EXW / FCA / FOB / CFR / CIF / DAP) with a who-pays table, and a **PDF proforma invoice**. |
| **Showroom & Listing** | Turns a Turkish product brief into an Alibaba listing in **English or Arabic**: title (≤ 128 chars, main keyword first), 10 keywords, feature bullets, short description. A live ✓/✗ checklist re-checks the rules while you edit (works for Arabic too). |
| **Store Dashboard** | 12 weeks of store data: impressions, clicks, inquiries, orders, revenue, KWA ad spend. KPI tiles, weekly trend, per-product table, automatic comments, **Excel export** (.xlsx with live formulas) and a one-click **monthly report PDF** (KPIs, trend, strongest and weakest product, 3 recommendations for next month). |
| **Market Snapshot** | Germany, USA, UAE and UK cards: demand note, typical buyer, suggested Incoterm and payment, what to watch out for. Clearly labelled as sample / estimated notes. "Which market for this product?" suggestion. |
| **48h Export Plan** | A manufacturer form (product group, capacity, current export countries, certificates, goal) produces a one-page **export pre-analysis**: 3 target markets with reasons, the first 5 listings, an ad starting point and an 8-week roadmap, plus an AI analyst note. Downloadable as **PDF**. An automated version of a "free export plan in 48 hours" offer. |

![RFQ Desk](docs/screenshots/rfq.png)

<details>
<summary>More screenshots</summary>

![Showroom & Listing](docs/screenshots/listing.png)
![Store Dashboard](docs/screenshots/dashboard.png)
![48h Export Plan](docs/screenshots/export-plan.png)
![Market Snapshot](docs/screenshots/markets.png)

</details>

## How the scores and recommendations work

Nothing below is decided by the AI. It is plain code with unit tests.

**Opportunity score (0–100)**, `src/lib/opportunity.ts`:

| Part | Max | Rule |
|---|---|---|
| Quantity vs MOQ | 30 | Below MOQ: at most half the points. At MOQ: half. 8× MOQ or more: full. |
| Market | 20 | Sample weight per country for a Denizli towel maker (e.g. Germany, UAE, Saudi Arabia 20). |
| Buyer clarity | 15 | Company name, contact person, business type, website. |
| Completeness | 20 | Quantity, specs, destination, Incoterm, timeline, payment terms given. |
| Response time | 15 | 24 h or less: full. Fewer points the longer the inquiry waits. |

Ties go to the inquiry that has waited longer. The demo uses a fixed "now", so the scores do not drift.

**Monthly report**, `src/lib/monthly-report.ts`: the last 4 weeks against the 4 weeks before. All ratios are recomputed from summed counts, never averaged. The 3 recommendations come from the data:
1. fix the weakest product at its weakest funnel step (CTR, inquiry rate or order rate, compared with the store average);
2. move part of the ad budget from the lowest-ROAS product to the highest;
3. react to the store-wide funnel rate that fell most, or grow the best category if none fell.

**48h Export Plan**, `src/lib/export-plan.ts`: each candidate market is scored from product-group fit, certificates (e.g. OEKO-TEX for EU buyers), the stated goal and capacity. The 3 best markets the manufacturer is not already in are picked. The market weights are **sample estimates for practice, not statistics**, and every screen and PDF says so.

## AI: live vs demo mode

The badge in the top-right corner shows which mode is on.

- **Demo mode (default).** No API key is needed. Every AI feature returns a prepared sample output, so the demo can be shown live at no cost. Sample replies still use the calculator's real numbers.
- **Live mode.** If `ANTHROPIC_API_KEY` is set on the server, the app calls the Claude API (`claude-opus-5-5`) from a Next.js route handler (`src/app/api/ai/route.ts`). The key is read only on the server and never reaches the browser. Requests use the API's server-side refusal fallback (`fallbacks: "default"`). If a live call fails, the app falls back to the sample output and marks it, so a demo never breaks.

Prices are always computed on the server by `calculateQuote()`; templates are filled from those numbers before the model sees them, and it is told to keep every number as written and not to invent prices, certificates or test reports. Arabic texts in this demo (templates, sample listings) should be checked by a native speaker before real use.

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
npm test             # 122 Vitest tests
npm run lint
npm run build
```

What the tests cover: the price for every Incoterm, the listing rules (English and Arabic), dashboard ratios and data consistency, the opportunity score, the reply templates (every inquiry × template × language fills completely), the monthly report, the export plan, the proforma and the API in demo mode.

## Deploy (Vercel)

1. In Vercel choose *Add New → Project* and import this repository (framework: Next.js, no extra settings).
2. Optional: add `ANTHROPIC_API_KEY` under *Settings → Environment Variables* for live mode. Without it the deployed demo runs in demo mode.

## Project structure

```
src/
  app/                 routes: /, /rfq, /listing, /dashboard, /markets, /export-plan, /api/ai
  components/          UI (Shell, module views, shared ui.tsx)
  data/                fictional catalog, RFQs, sample listings, store data, market notes
  lib/
    pricing.ts         Incoterm price build-up (pure)
    opportunity.ts     RFQ opportunity score 0–100 (pure)
    templates.ts       reply template library, EN/AR, variable filling (pure)
    listing.ts         listing rules, EN/AR (pure)
    metrics.ts         KPI maths (pure)
    monthly-report.ts  monthly report + 3 recommendations (pure); report-pdf.ts renders it
    export-plan.ts     48h export plan (pure); plan-pdf.ts renders it
    pdf-font.ts        embeds Geist (OFL) so PDFs can show Turkish letters
    proforma.ts        proforma model; proforma-pdf.ts renders it with jsPDF
    excel.ts           SheetJS export with Excel formulas
    i18n.ts            typed TR/EN dictionary
    store.ts           Zustand + localStorage (guarded with try/catch)
    ai/                demo-mode outputs and the client helper
  test/                Vitest tests
```

Tech: Next.js (App Router), React, TypeScript, Tailwind CSS, Zustand, Recharts, jsPDF, SheetJS, Vitest. No accounts and no database; your edits stay in your browser's localStorage.

## Why I built this (Neden yaptım)

**TR.** Bir e-ihracat uzman yardımcısının günlük işini (vitrin listelemesi, RFQ önceliklendirme ve yanıt, Incoterm'e göre fiyat, proforma, aylık rapor, yeni üreticiye ihracat planı) yazılım olarak değil, iş olarak anladığımı göstermek istedim. Yapay zekayı metin taslağı ve kişiselleştirme için, rakamları ve puanları ise test edilmiş hesaplarla kullanmak bence bu işin doğru dengesi: alıcıya hızlı ve kişiye özel yanıt, ama yanlış fiyat yok. Arapça çıktı da Körfez alıcılarına ulaşırken en çok işe yarayan şeylerden biri olduğu için ekledim.

**EN.** I wanted to show that I understand the day-to-day work of an e-export assistant (showroom listings, RFQ prioritisation and replies, Incoterm pricing, proforma invoices, monthly reports, export plans for new manufacturers), not only the software. AI writes and personalises the drafts; tested functions own the numbers and the scores. That keeps replies fast and personal without risking a wrong price. Arabic output is there because it matters most when reaching Gulf buyers.

<!-- Add your own measured time here once you have timed it, e.g. "Manual quote + proforma: ~X min → with the kit: ~Y min". Use only a number you measured. -->

---

Built by Ayşe Çetin · [aysecetin.github.io](https://aysecetin.github.io) · Fictional sample data.
