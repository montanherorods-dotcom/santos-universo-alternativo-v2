import { Eraser } from "lucide-react";
import { CountryBadge } from "./CountryBadge";
import {
  PLAYER_STATUS,
  SEASON_PRESENCE_LABELS,
  SECTORS,
  clearArchivedAbsence,
  historicalRoster,
  seasonPresenceOf,
  setArchivedSeasonPresence,
  setCurrentSeasonPresence,
  type SeasonPresence,
} from "@/sim/engine";
import { useSim } from "@/sim/store";

export function HistoricalSquad({ season }: { season: number }) {
  const { s, update } = useSim();
  const current = season === s.season;
  const roster = (current ? [...s.players] : historicalRoster(s, season)).sort((a, b) => SECTORS.indexOf(a.sector) - SECTORS.indexOf(b.sector) || a.number - b.number || a.name.localeCompare(b.name));
  const marked = current ? [] : roster.filter((p) => p.status && p.status !== "available");
  return (
    <div className="space-y-3">
      <div className="panel p-3 text-sm">
        <p className="font-semibold">{current ? `Vínculos semestrais de ${season}` : `Correção retroativa do elenco de ${season}`}</p>
        <p className="text-muted-foreground">Ajuste em qual semestre cada atleta esteve no Santos. A ficha do atleta não é apagada. Súmulas, jogos, gols e cartões já gravados não mudam.</p>
        {marked.length > 0 && (
          <button className="btn mt-2" onClick={() => update((d) => { for (const p of marked) clearArchivedAbsence(d, season, p.id); })}><Eraser className="h-4 w-4" />Limpar todas as marcações de afastamento ({marked.length})</button>
        )}
      </div>
      {roster.length === 0 && <p className="panel p-4 text-sm text-muted-foreground">Nenhum atleta registrado nesta temporada.</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {roster.map((p) => (
          <article key={p.id} className="panel grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-display leading-tight"><span className="text-gold-deep">{p.number}</span><span className="truncate">{p.name.toUpperCase()}</span><CountryBadge country={p.country} /></p>
              <p className="text-xs text-muted-foreground">{p.sector} · {p.cmPos || "—"}</p>
              {!current && p.status && p.status !== "available" && (
                <button className="mt-1 text-xs font-semibold text-destructive underline" onClick={() => update((d) => { clearArchivedAbsence(d, season, p.id); })}>Limpar marcação: {PLAYER_STATUS[p.status]}</button>
              )}
            </div>
            <select aria-label={`Período de ${p.name} em ${season}`} className="field w-44 shrink-0" value={seasonPresenceOf(p)} onChange={(e) => { const v = e.target.value as SeasonPresence; update((d) => { if (current) setCurrentSeasonPresence(d, p.id, v); else setArchivedSeasonPresence(d, season, p.id, v); }); }}>
              {(Object.keys(SEASON_PRESENCE_LABELS) as SeasonPresence[]).map((k) => <option key={k} value={k}>{SEASON_PRESENCE_LABELS[k]}</option>)}
            </select>
          </article>
        ))}
      </div>
    </div>
  );
}
