"use client";

import { useState } from "react";
import type { Rfq } from "@/data/rfqs";
import { callAi } from "@/lib/ai/client";
import { useStore, useT } from "@/lib/store";
import { Button, Card, CopyButton, EmptyState, ErrorNote, SkeletonLines, SourceBadge, Sparkle, Spinner } from "../ui";
import { useQuote } from "./useQuote";

export function ReplyDraft({ rfq }: { rfq: Rfq }) {
  const { t } = useT();
  const reply = useStore((s) => s.replies[rfq.id]);
  const setReply = useStore((s) => s.setReply);
  const payment = useStore((s) => s.payment);
  const { input, namedPlace } = useQuote(rfq);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [fallback, setFallback] = useState(false);

  const busy = loading === rfq.id;

  async function generate() {
    const id = rfq.id;
    setLoading(id);
    setError(false);
    try {
      const r = await callAi({ task: "rfq-reply", rfqId: id, namedPlace, payment, quote: input }, (j) => String(j.text ?? ""));
      setReply(id, { text: r.data, source: r.source });
      setFallback(r.fallback);
    } catch {
      setError(true);
    } finally {
      setLoading((cur) => (cur === id ? null : cur));
    }
  }

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          {t.rfq.replyTitle}
          {reply && !busy && <SourceBadge source={reply.source} fallback={fallback} />}
        </span>
      }
      hint={t.rfq.replyHint}
      actions={
        <>
          {reply && <CopyButton text={reply.text} />}
          <Button variant="primary" onClick={generate} disabled={busy}>
            {busy ? <Spinner /> : <Sparkle />}
            {busy ? t.common.generating : reply ? t.common.regenerate : t.common.generate}
          </Button>
        </>
      }
    >
      {error && <div className="mb-3"><ErrorNote>{t.common.error}</ErrorNote></div>}
      {busy ? (
        <SkeletonLines lines={9} />
      ) : reply ? (
        <textarea
          aria-label={t.rfq.replyTitle}
          value={reply.text}
          onChange={(e) => setReply(rfq.id, { ...reply, text: e.target.value })}
          rows={Math.min(26, reply.text.split("\n").length + 2)}
          className="w-full resize-y rounded-lg border border-line bg-surface-2/50 p-3 font-mono text-[13px] leading-relaxed text-ink focus:border-accent focus:outline-none"
        />
      ) : (
        <EmptyState
          action={
            <Button variant="primary" onClick={generate}>
              <Sparkle />
              {t.common.generate}
            </Button>
          }
        >
          {t.rfq.replyEmpty}
        </EmptyState>
      )}
    </Card>
  );
}
