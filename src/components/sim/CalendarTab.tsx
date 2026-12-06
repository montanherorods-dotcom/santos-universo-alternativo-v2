import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SANTOS } from "@/sim/data";
import { COMP_NAMES, LAST_DATE, archivedSeasonAsState, confirmRound, dateSlots, fixturePositions, santosFixture, simulateRound, type Comp, type Fixture } from "@/sim/engine";
import { useSim } from "@/sim/store";
import { FixtureRow } from "./Score";
import { EditScoreDialog, ReadOnlySumulaDialog, SumulaDialog } from "./MatchDialogs";

const phase = (d: number) => (d <= 30 ? "1º Semestre" : d <= 56 ? "2º Semestre" : "Encerramento");

export function CalendarTab() {
  const { s, update } = useSim();
  const next = Math.min(s.revealed + 1, LAST_DATE);
  const [date, setDate] = useState(next);
  const [selectedSeason, setSelectedSeason] = useState<number>(s.season);
  const [open, setOpen] = useState<{ f: Fixture; kind: "sumula" | "edit" | "readonly" } | null>(null);

  const archived = selectedSeason !== s.season ? s.history.find((h) => h.season === selectedSeason) : undefined;
  const view = archived ? archivedSeasonAsState(archived) : s;
  const fx = view.fixtures.filter((f) => f.date === date);
  const sf = santosFixture(view, date);
  const slots = dateSlots(date, view.fixtures);
  const comps = [...new Set(slots.map((x) => x.comp))] as Comp[];
  const isNext = !archived && s.revealed < LAST_DATE && date === s.revealed + 1;
  const activeFx = fx.filter((f) => !f.skipped);
  const roundSimulated = isNext && activeFx.every((f) => f.played);
  const isHidden = (f: Fixture) => date > view.revealed && !f.played;
  const click = (f: Fixture) => {
    const santos = f.home === SANTOS || f.away === SANTOS;
    if (f.skipped) return undefined;
    if (archived) return santos && f.played ? () => setOpen({ f, kind: "readonly" }) : undefined;
    if (santos && (f.played || isNext)) return () => setOpen({ f, kind: "sumula" });
    if ((date <= s.revealed || (isNext && f.played)) && f.played) return () => setOpen({ f, kind: "edit" });
    return undefined;
  };

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <span className="font-semibold uppercase text-gold-deep">Temporada consultada</span>
        <select
          aria-label="Selecionar temporada no calendário"
          className="field w-auto"
          value={archived ? archived.season : s.season}
          onChange={(e) => {
            const yr = Number(e.target.value);
            setSelectedSeason(yr);
            setOpen(null);
            setDate(yr === s.season ? Math.min(s.revealed + 1, LAST_DATE) : 1);
          }}
        >
          <option value={s.season}>{s.season} (Atual)</option>
          {[...s.history].sort((a, b) => b.season - a.season).map((h) => (
            <option key={h.season} value={h.season}>{h.season} (Arquivada)</option>
          ))}
        </select>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2">
        {Array.from({ length: LAST_DATE }, (_, i) => i + 1).map((d) => {
          const sp = santosFixture(view, d);
          return (
            <button key={d} onClick={() => setDate(d)}
              className={`flex h-9 min-w-9 items-center justify-center rounded-md border text-xs font-semibold ${d === date ? "border-gold bg-primary text-primary-foreground" : d <= view.revealed ? "border-border bg-card" : "border-dashed border-border text-muted-foreground"} ${sp ? "ring-2 ring-gold ring-offset-1" : ""}`}>
              {d}
            </button>
          );
        })}
      </div>

      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
          <button onClick={() => setDate(Math.max(1, date - 1))} aria-label="Data anterior"><ChevronLeft /></button>
          <div className="text-center">
            <p className="text-xs uppercase text-gold">{phase(date)} · Temporada {view.season}{archived ? " (Arquivo)" : ""}</p>
            <h2 className="text-2xl uppercase">Data {date}</h2>
          </div>
          <button onClick={() => setDate(Math.min(LAST_DATE, date + 1))} aria-label="Próxima data"><ChevronRight /></button>
        </div>
        <div className="space-y-2 p-4">
          {sf ? (
            <div className="rounded-lg border-2 border-gold p-3">
              <p className="mb-1 text-xs font-semibold uppercase text-gold-deep">Jogo do Santos · {COMP_NAMES[sf.comp]}</p>
              <FixtureRow f={sf} hidden={isHidden(sf)} onClick={click(sf)} positions={fixturePositions(view, sf) ?? undefined} />
            </div>
          ) : <p className="text-sm text-muted-foreground">O Santos não joga nesta data.</p>}
          {isNext && !roundSimulated && (
            sf && !sf.played
              ? <button className="btn btn-gold w-full" onClick={() => setOpen({ f: sf, kind: "sumula" })}>Preencher súmula do Santos</button>
              : <button className="btn btn-gold w-full" onClick={() => update((d) => simulateRound(d, date))}>Simular Esta Rodada</button>
          )}
          {isNext && roundSimulated && (
            <div className="space-y-2 rounded-lg border border-gold bg-gold-soft p-3">
              <p className="text-xs font-semibold text-gold-deep">
                Rodada pronta para revisão: confira os placares (clique em qualquer partida para editar) e confirme para calcular as próximas fases e avançar o calendário.
              </p>
              <div className="flex flex-wrap gap-2">
                {sf && (
                  <button className="btn flex-1" onClick={() => setOpen({ f: sf, kind: "sumula" })}>
                    Revisar Súmula do Santos
                  </button>
                )}
                <button
                  className="btn btn-gold flex-1"
                  onClick={() => {
                    update((d) => confirmRound(d));
                    setDate(Math.min(date + 1, LAST_DATE));
                  }}
                >
                  Confirmar e Avançar Rodada
                </button>
              </div>
            </div>
          )}
          {!archived && date > s.revealed + 1 && <p className="text-xs text-muted-foreground">Rodada futura: libere a Data {s.revealed + 1} primeiro.</p>}
        </div>
      </div>

      {comps.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma competição nesta data.</p>}
      {comps.map((c) => {
        const list = fx.filter((f) => f.comp === c);
        return (
          <section key={c} className="panel p-3">
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="uppercase">{COMP_NAMES[c]}</h3>
              <span className="text-xs text-muted-foreground">{slots.filter((x) => x.comp === c).map((x) => x.label).join(" · ")}</span>
            </div>
            {list.length === 0 ? <p className="text-sm italic text-muted-foreground">Confrontos a definir</p> : (
              <div className="space-y-0.5">
                {list.map((f) => <div key={f.id}>{f.group && <span className="sr-only">Grupo {f.group}</span>}<FixtureRow f={f} hidden={isHidden(f)} onClick={click(f)} positions={fixturePositions(view, f) ?? undefined} /></div>)}
              </div>
            )}
          </section>
        );
      })}
      {open?.kind === "sumula" && <SumulaDialog f={open.f} onClose={() => setOpen(null)} />}
      {open?.kind === "edit" && <EditScoreDialog f={open.f} onClose={() => setOpen(null)} />}
      {open?.kind === "readonly" && archived && (
        <ReadOnlySumulaDialog
          f={open.f}
          sm={archived.sumulas[open.f.id]}
          players={archived.playerStats}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
