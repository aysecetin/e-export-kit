import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { connection } from "next/server";
import { z } from "zod";
import { getProduct, productBriefTr } from "@/data/catalog";
import { MARKETS } from "@/data/markets";
import { getRfq } from "@/data/rfqs";
import { mockListing, mockMarketAdvice, mockRfqReply } from "@/lib/ai/mocks";
import { calculateQuote, INCOTERMS } from "@/lib/pricing";
import { PAYMENT_EN } from "@/lib/payment";

/**
 * One endpoint for the three AI tasks. The API key stays on the server.
 * No key → prepared sample output (mode "demo"). Live call fails → sample
 * output with `fallback: true`, so the demo never breaks in front of someone.
 */

const MODEL = "claude-opus-5-5";

const num = z.number().finite().min(0).max(10_000_000);
const QuoteBody = z.object({
  quantity: num,
  exwUnitPrice: num,
  incoterm: z.enum(INCOTERMS),
  exportClearance: num,
  inlandTransport: num,
  originPortCharges: num,
  freight: num,
  insuranceRate: z.number().min(0).max(0.2),
  destinationDelivery: num,
});

const Body = z.discriminatedUnion("task", [
  z.object({
    task: z.literal("rfq-reply"),
    rfqId: z.string().max(40),
    namedPlace: z.string().max(120),
    payment: z.enum(["tt", "lc", "ta"]),
    quote: QuoteBody,
  }),
  z.object({
    task: z.literal("listing"),
    productId: z.string().max(40),
    brief: z.string().max(3000),
  }),
  z.object({
    task: z.literal("market"),
    productId: z.string().max(40),
    lang: z.enum(["en", "tr"]),
  }),
]);

const ListingSchema = z.object({
  title: z.string(),
  keywords: z.array(z.string()),
  bullets: z.array(z.string()),
  description: z.string(),
});

function hasKey() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic();
  return client;
}

async function askText(system: string, user: string): Promise<string> {
  const res = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: user }],
  });
  if (res.stop_reason === "refusal") throw new Error("refused");
  const text = res.content
    .flatMap((b) => (b.type === "text" ? [b.text] : []))
    .join("")
    .trim();
  if (!text) throw new Error("empty response");
  return text;
}

async function askListing(brief: string, primaryKeyword: string) {
  const res = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low", format: betaZodOutputFormat(ListingSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      "You write Alibaba.com product listings for a Turkish B2B manufacturer.",
      "Rules: English only. Title at most 128 characters and starts with the main keyword.",
      "No word repeated in the title. Exactly 10 unique keywords: the main keyword first, then long-tail buyer search terms.",
      "5 to 6 short feature bullets; one bullet must state the MOQ with its unit (pcs or sets) and the EXW price.",
      "Description: 2-3 plain sentences for B2B buyers. Use only facts from the brief; do not invent certificates.",
    ].join("\n"),
    messages: [
      {
        role: "user",
        content: `Main keyword: ${primaryKeyword}\n\nTurkish product brief:\n${brief}`,
      },
    ],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("no listing");
  return res.parsed_output;
}

export async function GET() {
  await connection(); // read env at request time, not at build time
  return Response.json({ mode: hasKey() ? "live" : "demo" });
}

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const live = hasKey();

  try {
    if (body.task === "rfq-reply") {
      const rfq = getRfq(body.rfqId);
      const product = getProduct(rfq.productId);
      const quote = calculateQuote(body.quote);
      const paymentText = PAYMENT_EN[body.payment];
      const fallbackText = mockRfqReply(rfq, product, quote, body.namedPlace, paymentText);
      if (!live) return Response.json({ mode: "demo", text: fallbackText });
      try {
        const text = await askText(
          [
            "You are an export sales assistant at Pamukkale Home Textiles, a towel and bathrobe maker in Denizli, Turkey.",
            "Write a professional, warm English reply to a B2B buyer inquiry received on Alibaba.com. Plain text, no markdown.",
            "Structure: subject line; thank the buyer; match their need to our product; price, MOQ, production lead time; offer samples; 2-4 numbered clarifying questions; next step (proforma) and offer validity; sign as Export Department.",
            "Use exactly the numbers given in PRICING. Never invent prices, certificates or test reports. If the buyer asks for something not in the data, ask a clarifying question instead. Keep it under 230 words.",
          ].join("\n"),
          [
            `BUYER: ${rfq.buyerContact}, ${rfq.buyerCompany}, ${rfq.countryEn} (${rfq.buyerType.en})`,
            `SUBJECT: ${rfq.subject}`,
            `MESSAGE:\n${rfq.message}`,
            "",
            `PRODUCT: ${product.nameEn} ${product.sku}; ${product.materialEn}; ${product.gsm} GSM; ${product.sizeCm} cm; MOQ ${product.moq} ${product.unitEn}; lead time ${product.leadTimeDays} days; ${product.unitsPerCarton} ${product.unitEn}/carton.`,
            `PRICING: ${quote.quantity} ${product.unitEn}, ${quote.incoterm} ${body.namedPlace}, unit price USD ${quote.unitPrice.toFixed(2)}, total USD ${quote.total.toFixed(2)}.`,
            `PAYMENT: ${paymentText}. Offer validity: 30 days.`,
          ].join("\n"),
        );
        return Response.json({ mode: "live", text });
      } catch (e) {
        console.error("rfq-reply live call failed", e);
        return Response.json({ mode: "demo", text: fallbackText, fallback: true });
      }
    }

    if (body.task === "listing") {
      const product = getProduct(body.productId);
      const fallbackListing = mockListing(product.id);
      if (!live) return Response.json({ mode: "demo", listing: fallbackListing });
      try {
        const listing = await askListing(body.brief.trim() || productBriefTr(product), product.primaryKeyword);
        return Response.json({ mode: "live", listing });
      } catch (e) {
        console.error("listing live call failed", e);
        return Response.json({ mode: "demo", listing: fallbackListing, fallback: true });
      }
    }

    // market
    const product = getProduct(body.productId);
    const fallbackText = mockMarketAdvice(product, body.lang);
    if (!live) return Response.json({ mode: "demo", text: fallbackText });
    try {
      const notes = MARKETS.map(
        (m) =>
          `${m.name.en}: demand: ${m.demand.en} Buyers: ${m.buyer.en} Usual term: ${m.incoterm}. Payment: ${m.payment.en}. Watch out: ${m.watchOut.en}`,
      ).join("\n");
      const text = await askText(
        [
          "You advise a Turkish towel manufacturer on which export market to target on Alibaba.com.",
          `Answer in ${body.lang === "tr" ? "Turkish" : "English"}, plain text, no markdown headings, under 160 words.`,
          "Give: the first market to target and why, the Incoterm and payment term to offer, one risk to watch, and a second option.",
          "The market notes are sample estimates, not statistics: do not invent figures or percentages. End with one line saying the advice is based on sample notes.",
        ].join("\n"),
        `PRODUCT: ${product.nameEn}; ${product.materialEn}; ${product.gsm} GSM; ${product.sizeCm} cm; MOQ ${product.moq} ${product.unitEn}; EXW USD ${product.exwUsd.toFixed(2)}.\n\nMARKET NOTES (sample):\n${notes}`,
      );
      return Response.json({ mode: "live", text });
    } catch (e) {
      console.error("market live call failed", e);
      return Response.json({ mode: "demo", text: fallbackText, fallback: true });
    }
  } catch {
    return Response.json({ error: "Unknown product or RFQ" }, { status: 404 });
  }
}
