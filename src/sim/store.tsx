import type React from "react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { NAME_MIGRATIONS } from "./data";
import { advance, initialState, normalizeState, simulateRound, type State } from "./engine";
import { ensureHistoricalGoals } from "./historicalGoals";
import { ensureWorldDb } from "./worldDb";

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

function safeSync(raw: unknown): State {
  const st = normalizeState(cleanLegacyNames(raw) as State);
  ensureWorldDb(st);
  ensureHistoricalGoals(st);
  try {
    if (st.started) {
      advance(st);
      if (st.revealed < 54) simulateRound(st, st.revealed + 1);
    }
  } catch (err) {
    console.error("Aviso ao sincronizar rodada:", err);
  }
  return st;
}

export function SimProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) { setS(initialState()); return; }
      setS(safeSync(JSON.parse(raw)));
    } catch (err) {
      console.error("Erro ao ler save:", err);
      setS(initialState());
    }
  }, []);
  useEffect(() => {
    if (!s) return;
    const timer = setTimeout(() => {
      try {
        const slim = { ...s } as Record<string, unknown>;
        delete slim.worldDb;
        delete slim.histGoalsDb;
        localStorage.setItem(KEY, JSON.stringify(slim));
      } catch (err) {
        console.warn("Aviso ao salvar estado no localStorage:", err);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [s]);
  if (!s) return <div className="p-10 text-center text-muted-foreground">Carregando…</div>;
  const update = (fn: (d: State) => State | void) => setS((prev) => {
    if (!prev) return prev;
    const d = { ...prev } as State;
    return fn(d) ?? d;
  });
  const replace = (next: State) => setS(safeSync(next));
  return <SimCtx.Provider value={{ s, update, replace }}>{children}</SimCtx.Provider>;
}
export function useSim() { const c = useContext(SimCtx); if (!c) throw new Error("SimProvider ausente"); return c; }
