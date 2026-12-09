"use client";

import { useEffect, useState } from "react";

export type AiMode = "live" | "demo" | "unknown";

let cached: Promise<AiMode> | null = null;

function fetchMode(): Promise<AiMode> {
  cached ??= fetch("/api/ai")
    .then((r) => (r.ok ? r.json() : { mode: "demo" }))
    .then((j: { mode?: string }) => (j.mode === "live" ? "live" : "demo") as AiMode)
    .catch(() => "demo" as AiMode);
  return cached;
}

export function useAiMode(): AiMode {
  const [mode, setMode] = useState<AiMode>("unknown");
  useEffect(() => {
    let alive = true;
    fetchMode().then((m) => alive && setMode(m));
    return () => {
      alive = false;
    };
  }, []);
  return mode;
}

export interface AiResult<T> {
  data: T;
  source: "live" | "demo";
  /** True when a live call failed and the sample output was used instead. */
  fallback: boolean;
}

export async function callAi<T>(body: object, pick: (json: Record<string, unknown>) => T): Promise<AiResult<T>> {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
  const json = (await res.json()) as Record<string, unknown>;
  return {
    data: pick(json),
    source: json.mode === "live" ? "live" : "demo",
    fallback: json.fallback === true,
  };
}
