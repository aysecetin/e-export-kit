"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAiMode } from "@/lib/ai/client";
import { useStore, useT } from "@/lib/store";
import { cx } from "./ui";

const NAV = [
  { href: "/", key: "home", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/rfq", key: "rfq", icon: "M4 4h16v12H7l-3 3zM8 9h8M8 12h5" },
  { href: "/listing", key: "listing", icon: "M4 6h16M4 12h10M4 18h7M17 15l2 2 3-4" },
  { href: "/dashboard", key: "dashboard", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/markets", key: "markets", icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" },
  { href: "/export-plan", key: "plan", icon: "M9 4H5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-4M9 4a3 3 0 0 0 6 0M9 4a3 3 0 0 1 6 0M8 12h8M8 16h5" },
] as const;

function NavIcon({ d }: { d: string }) {
  return (
    <svg className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function Logo() {
  return (
    <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-ink" aria-hidden>
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M3 8c3 0 3 2 6 2s3-2 6-2 3 2 6 2M3 14c3 0 3 2 6 2s3-2 6-2 3 2 6 2" />
      </svg>
    </span>
  );
}

function AiBadge() {
  const { t } = useT();
  const mode = useAiMode();
  const live = mode === "live";
  return (
    <span
      title={mode === "unknown" ? "" : live ? t.common.aiLiveHint : t.common.aiDemoHint}
      className={cx(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap",
        live ? "border-accent/40 bg-accent-soft text-accent" : "border-line bg-surface text-muted",
        mode === "unknown" && "opacity-0",
      )}
    >
      <span className={cx("size-1.5 rounded-full", live ? "bg-accent" : "bg-muted")} />
      {live ? t.common.aiLive : t.common.aiDemo}
    </span>
  );
}

function LangToggle() {
  const { t, lang } = useT();
  const setLang = useStore((s) => s.setLang);
  return (
    <div role="group" aria-label={t.common.language} className="flex h-8 rounded-full border border-line bg-surface p-0.5 text-xs font-semibold">
      {(["tr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={cx("rounded-full px-2.5 uppercase transition-colors", lang === l ? "bg-ink text-bg" : "text-muted hover:text-ink")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function ThemeToggle() {
  const { t } = useT();
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  return (
    <button
      type="button"
      aria-label={t.common.theme}
      title={t.common.theme}
      onClick={() => {
        const isDark = document.documentElement.classList.contains("dark");
        setTheme(isDark ? "light" : "dark");
      }}
      className="grid size-8 place-items-center rounded-full border border-line bg-surface text-muted hover:text-ink"
      data-theme={theme}
    >
      <svg className="size-4 dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg className="hidden size-4 dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { t, lang } = useT();
  const theme = useStore((s) => s.theme);
  const pathname = usePathname();

  useEffect(() => {
    useStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && mq.matches));
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        {t.app.skip}
      </a>

      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-5 pt-5 pb-6">
          <Logo />
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold">{t.app.name}</span>
            <span className="block text-xs text-muted">{t.app.tagline}</span>
          </span>
        </Link>
        <nav aria-label={t.nav.menu} className="flex flex-col gap-0.5 px-3">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={cx(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive(n.href) ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <NavIcon d={n.icon} />
              {t.nav[n.key]}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-line px-5 py-4 text-xs text-muted">
          <p className="font-medium text-ink">{t.app.company}</p>
          <p>{t.app.companyNote}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <Logo />
              <span className="hidden text-[15px] font-semibold sm:inline">{t.app.name}</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <AiBadge />
              <LangToggle />
              <ThemeToggle />
            </div>
          </div>
          {/* Tabs (mobile / tablet) */}
          <nav aria-label={t.nav.menu} className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(n.href) ? "page" : undefined}
                className={cx(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium",
                  isActive(n.href) ? "bg-accent-soft text-accent" : "text-muted hover:text-ink",
                )}
              >
                {t.nav[n.key]}
              </Link>
            ))}
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
