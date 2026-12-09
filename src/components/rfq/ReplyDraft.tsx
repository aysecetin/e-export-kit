"use client";

import { useState } from "react";
import { getProduct } from "@/data/catalog";
import type { Rfq } from "@/data/rfqs";
import { callAi } from "@/lib/ai/client";
import { fmt } from "@/lib/i18n";
import { calculateQuote } from "@/lib/pricing";
import { replyKey, useStore, useT } from "@/lib/store";
import { OUT_LANGS, TEMPLATE_IDS, renderTemplate, unfilledVars, type OutLang, type TemplateId } from "@/lib/templates";
import { Badge, Button, Card, CopyButton, ErrorNote, SkeletonLines, SourceBadge, Sparkle, Spinner, cx } from "../ui";
import { useQuote } from "./useQuote";

const TEMPLATE_LABEL = {
  "first-reply": "tpl_first",
  "sample-offer": "tpl_sample",
  "price-negotiation": "tpl_price",
  "follow-up": "tpl_followup",
} as const satisfies Record<TemplateId, string>;

const OUT_LABEL = { en: "outEn", ar: "outAr" } as const satisfies Record<OutLang, string>;

/** Segmented control used for the template and output-language pickers. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  labelOf,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  labelOf: (v: T) => string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="no-scrollbar flex gap-1 overflow-x-auto rounded-lg bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={o === value}
          onClick={() => onChange(o)}
          className={cx(
            "shrink-0 rounded-md px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors",
            o === value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {labelOf(o)}
        </button>
      ))}
    </div>
  );
}

export function ReplyDraft({ rfq }: { rfq: Rfq }) {
  const { t } = useT();
  const template = useStore((s) => s.replyTemplate);
  const setTemplate = useStore((s) => s.setReplyTemplate);
  const outLang = useStore((s) => s.replyLang);
  const setOutLang = useStore((s) => s.setReplyLang);
  const payment = useStore((s) => s.payment);
  const validityDays = useStore((s) => s.validityDays);
  const key = replyKey(rfq.id, template, outLang);
  const saved = useStore((s) => s.replies[key]);
  const setReply = useStore((s) => s.setReply);
  const { input, namedPlace } = useQuote(rfq);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const busy = loading === key;
  // The unedited template is always derived, so it follows the calculator live.
  const filled = renderTemplate(template, {
    rfq,
    product: getProduct(rfq.productId),
    quote: calculateQuote(input),
    namedPlace,
    payment,
    validityDays,
    lang: outLang,
  });
  const text = saved?.text ?? filled;
  const left = unfilledVars(text);

  async function personalise() {
    const k = key;
    setLoading(k);
    setError(false);
    try {
      const r = await callAi(
        { task: "rfq-reply", rfqId: rfq.id, namedPlace, payment, quote: input, templateId: template, outLang, validityDays },
        (j) => String(j.text ?? ""),
      );
      setReply(k, { text: r.data, source: r.source, fallback: r.fallback });
    } catch {
      setError(true);
    } finally {
      setLoading((cur) => (cur === k ? null : cur));
    }
  }

  const badge = !saved ? (
    <Badge>{t.rfq.sourceTemplate}</Badge>
  ) : saved.source === "template" ? (
    <Badge>{t.rfq.sourceEdited}</Badge>
  ) : (
    <SourceBadge source={saved.source} fallback={saved.fallback} />
  );

  return (
    <Card
      title={
        <span className="flex flex-wrap items-center gap-2">
          {t.rfq.replyTitle}
          {!busy && badge}
        </span>
      }
      hint={t.rfq.replyHint}
      actions={
        <>
          <CopyButton text={text} />
          <Button variant="primary" onClick={personalise} disabled={busy}>
            {busy ? <Spinner /> : <Sparkle />}
            {busy ? t.common.generating : t.rfq.personalize}
          </Button>
        </>
      }
    >
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          label={t.rfq.templates}
          value={template}
          options={TEMPLATE_IDS}
          onChange={setTemplate}
          labelOf={(id) => t.rfq[TEMPLATE_LABEL[id]]}
        />
        <Segmented
          label={t.common.outputLang}
          value={outLang}
          options={OUT_LANGS}
          onChange={setOutLang}
          labelOf={(l) => t.common[OUT_LABEL[l]]}
        />
      </div>

      {error && (
        <div className="mb-3">
          <ErrorNote>{t.common.error}</ErrorNote>
        </div>
      )}
      {busy ? (
        <SkeletonLines lines={9} />
      ) : (
        <textarea
          aria-label={t.rfq.replyTitle}
          dir={outLang === "ar" ? "rtl" : "ltr"}
          lang={outLang}
          value={text}
          onChange={(e) => setReply(key, { text: e.target.value, source: "template" })}
          rows={Math.min(26, text.split("\n").length + 2)}
          className={cx(
            "w-full resize-y rounded-lg border border-line bg-surface-2/50 p-3 text-[13px] leading-relaxed text-ink focus:border-accent focus:outline-none",
            outLang === "ar" ? "text-right font-sans text-[15px]" : "font-mono",
          )}
        />
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {left.length > 0 ? (
          <p className="text-[13px] text-warn">{fmt(t.rfq.varsLeft, { vars: left.map((v) => `{${v}}`).join(", ") })}</p>
        ) : (
          <span />
        )}
        {saved && (
          <Button onClick={() => setReply(key, null)} disabled={busy}>
            {t.rfq.backToTemplate}
          </Button>
        )}
      </div>
    </Card>
  );
}
