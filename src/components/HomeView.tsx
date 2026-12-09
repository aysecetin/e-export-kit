"use client";

import Link from "next/link";
import { CATALOG } from "@/data/catalog";
import { formatUsd } from "@/lib/i18n";
import { useT } from "@/lib/store";
import { Badge } from "./ui";

const MODULES = [
  { href: "/rfq", nav: "rfq", body: "m_rfq", step: "01", primary: true },
  { href: "/listing", nav: "listing", body: "m_listing", step: "02" },
  { href: "/dashboard", nav: "dashboard", body: "m_dashboard", step: "03" },
  { href: "/markets", nav: "markets", body: "m_markets", step: "04" },
  { href: "/export-plan", nav: "plan", body: "m_plan", step: "05" },
] as const;

export function HomeView() {
  const { t, lang } = useT();
  return (
    <div className="flex flex-col gap-10">
      <section className="max-w-3xl">
        <Badge tone="accent">{t.app.company} · {t.common.sampleData}</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{t.home.title}</h1>
        <div className="mt-4 space-y-3 text-[16px] leading-relaxed text-muted">
          <p className="text-ink">{t.home.p1}</p>
          <p>{t.home.p2}</p>
          <p>{t.home.p3}</p>
        </div>
      </section>

      <section aria-labelledby="modules">
        <h2 id="modules" className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
          {t.home.modulesTitle}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODULES.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="group relative flex flex-col gap-2 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/50 sm:last:col-span-2"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted tabular">{m.step}</span>
                <span className="font-semibold">{t.nav[m.nav]}</span>
                {"primary" in m && <Badge tone="accent">{t.home.startHere}</Badge>}
                <span className="ml-auto text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden>
                  →
                </span>
              </div>
              <p className="text-sm text-muted">{t.home[m.body]}</p>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="catalog">
        <h2 id="catalog" className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
          {t.home.catalogTitle}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-2 text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t.home.colProduct}</th>
                <th className="px-4 py-2.5 font-medium">{t.home.colSpec}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t.home.colMoq}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t.home.colExw}</th>
                <th className="px-4 py-2.5 font-medium">{t.home.colPack}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {CATALOG.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{lang === "tr" ? p.nameTr : p.nameEn}</div>
                    <div className="font-mono text-xs text-muted">{p.sku}</div>
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {lang === "tr" ? p.materialTr : p.materialEn} · {p.gsm} gsm · {p.sizeCm} cm
                  </td>
                  <td className="px-4 py-2.5 text-right tabular">
                    {p.moq} {lang === "tr" ? p.unitTr : p.unitEn}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium tabular">{formatUsd(p.exwUsd, lang)}</td>
                  <td className="px-4 py-2.5 text-muted tabular">
                    {p.unitsPerCarton}/{lang === "tr" ? "koli" : "ctn"} · {p.cartonCm.join("×")} cm · {p.cartonKg} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="border-t border-line pt-5 text-[13px] text-muted">{t.home.footer}</footer>
    </div>
  );
}
