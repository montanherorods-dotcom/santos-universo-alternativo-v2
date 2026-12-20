import type React from "react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { NAME_MIGRATIONS } from "./data";
import { initialState, normalizeState, type State } from "./engine";

const KEY = "santos-sim-2000-v1";
interface Ctx { s: State; update: (fn: (d: State) => State | void) => void; replace: (s: State) => void }
const g = globalThis as unknown as { __simCtx?: React.Context<Ctx | null> };
const SimCtx = (g.__simCtx ??= createContext<Ctx | null>(null));

function cleanLegacyNames(data: unknown): unknown {
  let json = JSON.stringify(data);
  for (const [oldName, newName] of Object.entries(NAME_MIGRATIONS)) {
    json = json.split(`"${oldName}"`).join(`"${newName}"`);
  }
  return JSON.parse(json);
}

export function SimProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State | null>(null);
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); setS(raw ? normalizeState(cleanLegacyNames(JSON.parse(raw)) as State) : initialState()); }
    catch { setS(initialState()); }
  }, []);
  useEffect(() => { if (s) localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);
  if (!s) return <div className="p-10 text-center text-muted-foreground">Carregando…</div>;
  const update = (fn: (d: State) => State | void) => setS((prev) => { if (!prev) return prev; const d = structuredClone(prev); return fn(d) ?? d; });
  const replace = (next: State) => setS(normalizeState(cleanLegacyNames(next) as State));
  return <SimCtx.Provider value={{ s, update, replace }}>{children}</SimCtx.Provider>;
}
export function useSim() { const c = useContext(SimCtx); if (!c) throw new Error("SimProvider ausente"); return c; }
