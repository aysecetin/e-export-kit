"use client";

import { useMemo, useState } from "react";
import type { Rfq } from "@/data/rfqs";
import { formatUsd } from "@/lib/i18n";
import type { PaymentTerm } from "@/lib/payment";
import { buildProforma } from "@/lib/proforma";
import { useStore, useT } from "@/lib/store";
import { Button, Card, Download, ErrorNote, Field, NumberInput, Spinner, inputClass } from "../ui";
import { useQuote } from "./useQuote";

/** Fixed issue date so the demo is reproducible; in real use this would be today. */
const ISSUE_DATE = "2026-12-09";

export function ProformaPanel({ rfq }: { rfq: Rfq }) {
  const { t, lang } = useT();
  const payment = useStore((s) => s.payment);
  const setPayment = useStore((s) => s.setPayment);
  const validity = useStore((s) => s.validityDays);
  const setValidity = useStore((s) => s.setValidity);
  const { quote, product, namedPlace } = useQuote(rfq);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const pi = useMemo(
    () => buildProforma({ rfq, product, quote, namedPlace, payment, validityDays: validity, issueDate: ISSUE_DATE }),
    [rfq, product, quote, namedPlace, payment, validity],
  );

  const payLabels: Record<PaymentTerm, string> = { tt: t.rfq.pay_tt, lc: t.rfq.pay_lc, ta: t.rfq.pay_ta };

  async function download() {
    setBusy(true);
    setError(false);
    try {
      const { downloadProformaPdf } = await import("@/lib/proforma-pdf");
      await downloadProformaPdf(pi);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title={t.rfq.proformaTitle}
      hint={t.rfq.proformaHint}
      actions={
        <Button variant="primary" onClick={download} disabled={busy || quote.total <= 0}>
          {busy ? <Spinner /> : <Download />}
          {t.rfq.downloadPdf}
        </Button>
      }
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
        <Field label={t.rfq.paymentTerms} htmlFor={`pay-${rfq.id}`}>
          <select id={`pay-${rfq.id}`} className={inputClass} value={payment} onChange={(e) => setPayment(e.target.value as PaymentTerm)}>
            {(Object.keys(payLabels) as PaymentTerm[]).map((k) => (
              <option key={k} value={k}>
                {payLabels[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.rfq.validity} htmlFor={`val-${rfq.id}`}>
          <NumberInput id={`val-${rfq.id}`} value={validity} step={5} min={1} onChange={(n) => setValidity(Math.max(1, Math.round(n)))} />
        </Field>
      </div>
      {error && <div className="mb-3"><ErrorNote>{t.rfq.pdfError}</ErrorNote></div>}

      {/* Paper preview (always in English: it is a buyer-facing document) */}
      <div className="overflow-x-auto rounded-lg border border-line bg-white text-[#1d232b] shadow-sm dark:border-transparent">
        <div className="min-w-[560px] p-5 text-[12.5px]">
          <div className="-mx-5 -mt-5 mb-4 h-1 rounded-t-lg bg-[#0d7377]" />
          <div className="flex items-start justify-between">
            <div className="text-lg font-bold tracking-tight">PROFORMA INVOICE</div>
            <div className="text-right text-[11.5px] text-[#5b6472] tabular">
              <div>No: {pi.number}</div>
              <div>Date: {pi.date}</div>
              <div>Valid until: {pi.validUntil}</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-4">
            {[
              ["SELLER", pi.seller],
              ["BUYER", pi.buyer],
            ].map(([label, party]) => {
              const p = party as typeof pi.seller;
              return (
                <div key={label as string}>
                  <div className="text-[10.5px] font-bold text-[#0d7377]">{label as string}</div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-[#5b6472]">{p.address}</div>
                  <div className="text-[#5b6472]">{p.contact}</div>
                </div>
              );
            })}
          </div>
          <table className="mt-4 w-full border-collapse">
            <thead>
              <tr className="bg-[#0d7377] text-left text-white">
                <th className="px-2 py-1.5 font-semibold">#</th>
                <th className="px-2 py-1.5 font-semibold">Description</th>
                <th className="px-2 py-1.5 text-right font-semibold">Qty</th>
                <th className="px-2 py-1.5 text-right font-semibold">Unit price</th>
                <th className="px-2 py-1.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {pi.rows.map((r, i) => (
                <tr key={i} className="border-b border-[#e2e0d8]">
                  <td className="px-2 py-1.5 align-top">{i + 1}</td>
                  <td className="px-2 py-1.5">{r.description}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap tabular">{r.quantity}</td>
                  <td className="px-2 py-1.5 text-right tabular">{r.unitPrice === null ? "" : formatUsd(r.unitPrice, "en")}</td>
                  <td className="px-2 py-1.5 text-right tabular">{formatUsd(r.amount, "en")}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#f0efe9] font-bold">
                <td />
                <td className="px-2 py-1.5">TOTAL (USD)</td>
                <td />
                <td />
                <td className="px-2 py-1.5 text-right tabular">{formatUsd(pi.total, "en")}</td>
              </tr>
            </tfoot>
          </table>
          <dl className="mt-4 grid grid-cols-[140px_1fr] gap-x-3 gap-y-1">
            {(
              [
                ["Delivery term", pi.incotermLine],
                ["Payment", pi.payment],
                ["Port of loading", pi.portOfLoading],
                ["Packing", pi.packing],
                ["Lead time", pi.leadTime],
                ["Bank details", pi.bank],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-semibold text-[#5b6472]">{k}</dt>
                <dd className={k === "Bank details" ? "text-[#9a6200]" : undefined}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">{t.rfq.bankPlaceholder}</p>
      <p className="sr-only" aria-live="polite">
        {t.rfq.total}: {formatUsd(quote.total, lang)}
      </p>
    </Card>
  );
}
