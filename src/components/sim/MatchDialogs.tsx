import { useState } from "react";
import { SANTOS } from "@/sim/data";
import {
  COMP_NAMES,
  PLAYER_STATUS,
  REPORT_GROUPS,
  STAGE_NAMES,
  getPlayerDiscipline,
  isPlayerSuspended,
  isPlayerUnavailable,
  needsPens,
  normalizeSumula,
  playerStatusLabel,
  playersForFixture,
  removePlayerFromSumula,
  reportGroup,
  returnedFromInjury,
  setPlayerStatus,
  setScore,
  simulateRound,
  sortedReportPlayers,
  suggestedOpponentScore,
  syncDiscipline,
  toggleReportPlayer,
  validSumula,
  belongsToOpponent,
  type ArchivedPlayerStat,
  type Fixture,
  type Player,
  type Sumula,
  type TimedStatus,
} from "@/sim/engine";
import { useSim } from "@/sim/store";
import { Modal } from "./Modal";
import { QuickStatusModal } from "./QuickStatusModal";
import { CountryBadge } from "./CountryBadge";
import { Button } from "@/components/ui/button";
import { ArrowRightLeft, Save } from "lucide-react";

function PensInputs({ ph, pa, set }: { ph: string; pa: string; set: (a: string, b: string) => void }) {
  return (
    <div className="mt-3 rounded-md bg-gold-soft p-3 text-sm">
      <p className="mb-2 font-semibold">Disputa de pênaltis</p>
      <div className="flex items-center gap-2">
        <input className="field w-16 text-center" inputMode="numeric" value={ph} onChange={(e) => set(e.target.value, pa)} />
        <span>x</span>
        <input className="field w-16 text-center" inputMode="numeric" value={pa} onChange={(e) => set(ph, e.target.value)} />
      </div>
    </div>
  );
}

export function EditScoreDialog({ f, onClose }: { f: Fixture; onClose: () => void }) {
  const { s, update } = useSim();
  const [hg, setHg] = useState(String(f.hg ?? 0));
  const [ag, setAg] = useState(String(f.ag ?? 0));
  const [ph, setPh] = useState(String(f.ph ?? ""));
  const [pa, setPa] = useState(String(f.pa ?? ""));
  const pens = needsPens(s, f, Number(hg), Number(ag));
  return (
    <Modal title="Editar placar" onClose={onClose}>
      <p className="mb-3 text-xs uppercase text-muted-foreground">{COMP_NAMES[f.comp]} · {STAGE_NAMES[f.stage]} · Data {f.date}</p>
      <div className="grid grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-2">
        <span className="text-right text-sm font-semibold">{f.home}</span>
        <input className="field w-14 text-center" inputMode="numeric" value={hg} onChange={(e) => setHg(e.target.value)} />
        <span>x</span>
        <input className="field w-14 text-center" inputMode="numeric" value={ag} onChange={(e) => setAg(e.target.value)} />
        <span className="text-sm font-semibold">{f.away}</span>
      </div>
      {pens && <PensInputs ph={ph} pa={pa} set={(a, b) => { setPh(a); setPa(b); }} />}
      <button
        className="btn btn-gold mt-4 w-full"
        disabled={pens && (ph === "" || pa === "" || ph === pa)}
        onClick={() => {
          update((d) => setScore(
            d,
            f.id,
            Number(hg) || 0,
            Number(ag) || 0,
            pens ? Number(ph) : undefined,
            pens ? Number(pa) : undefined,
            { skipAdvance: f.date > d.revealed },
          ));
          onClose();
        }}
      >Salvar{f.date > s.revealed ? " placar" : " e recalcular"}</button>
    </Modal>
  );
}

export function SumulaDialog({ f, onClose }: { f: Fixture; onClose: () => void }) {
  const { s, update } = useSim();
  const santosHome = f.home === SANTOS;
  const [opponent] = useState(() => suggestedOpponentScore(s, f));
  const [hg, setHg] = useState(String(f.hg ?? (santosHome ? "" : opponent)));
  const [ag, setAg] = useState(String(f.ag ?? (santosHome ? opponent : "")));
  const [ph, setPh] = useState(String(f.ph ?? ""));
  const [pa, setPa] = useState(String(f.pa ?? ""));
  const [sm, setSm] = useState<Sumula>(() => {
    let report = normalizeSumula(s.sumulas[f.id] ?? { starters: [], bank: [], subs: [], goals: {}, yellows: [], reds: [] });
    for (const p of playersForFixture(s, f)) if (belongsToOpponent(p, f)) report = removePlayerFromSumula(report, p.id);
    return report;
  });
  const [autoGoals, setAutoGoals] = useState(false);
  const [absences, setAbsences] = useState<Record<string, { status: TimedStatus; dates: string }>>(() => {
    if (f.date !== s.revealed + 1 || !s.pendingAbsences) return {};
    return Object.fromEntries(
      Object.entries(s.pendingAbsences).map(([id, a]) => [id, { status: a.status, dates: String(a.dates) }]),
    );
  });
  const [quickEdit, setQuickEdit] = useState<{ player: Player; kind: "stored" | "draft" } | null>(null);

  const validAbsences = Object.values(absences).every(
    (a) => a.dates.trim() !== "" && Number.isInteger(Number(a.dates)) && Number(a.dates) >= 0,
  );
  const goalSum = Object.values(sm.goals).reduce((a, b) => a + b, 0);
  const homeGoals = autoGoals && santosHome ? String(goalSum) : hg;
  const awayGoals = autoGoals && !santosHome ? String(goalSum) : ag;
  const santosGoals = Number(santosHome ? homeGoals : awayGoals) || 0;
  const pens = homeGoals !== "" && awayGoals !== "" && needsPens(s, f, Number(homeGoals), Number(awayGoals));
  const validPens = !pens || (ph !== "" && pa !== "" && Number.isInteger(Number(ph)) && Number(ph) >= 0 && Number.isInteger(Number(pa)) && Number(pa) >= 0 && Number(ph) !== Number(pa));
  const valid = homeGoals !== "" && awayGoals !== "" && validSumula(sm, Number(homeGoals), Number(awayGoals)) && validPens && goalSum <= santosGoals && validAbsences;

  const fixturePlayers = playersForFixture(s, f);
  const players = sortedReportPlayers(fixturePlayers, sm, f.comp);
  const returnedIds = new Set(players.filter((p) => returnedFromInjury(s, f, p.id)).map((p) => p.id));
  const participants = players.filter((p) => sm.starters.includes(p.id) || sm.subs.includes(p.id));
  const toggle = (key: "starters" | "bank" | "subs", id: string) => {
    if (absences[id]) return;
    setSm((x) => toggleReportPlayer(x, fixturePlayers, key, id, f.comp, f));
  };
  const toggleCard = (key: "yellows" | "reds", id: string) => setSm((x) => normalizeSumula({ ...x, [key]: x[key].includes(id) ? x[key].filter((i) => i !== id) : [...x[key], id] }));

  const save = () => {
    update((d) => {
      const freshPlayers = playersForFixture(d, f);
      const injuredIds = freshPlayers
        .filter((p) => p.status === "injured" || absences[p.id]?.status === "injured")
        .map((p) => p.id);
      let nextSm = normalizeSumula({ ...sm, injured: injuredIds });
      for (const p of freshPlayers) if (belongsToOpponent(p, f)) nextSm = removePlayerFromSumula(nextSm, p.id);
      for (const id of Object.keys(absences)) nextSm = removePlayerFromSumula(nextSm, id);
      nextSm = normalizeSumula({ ...nextSm, injured: injuredIds });
      d.sumulas[f.id] = nextSm;
      const isPendingRound = f.date > d.revealed;
      setScore(d, f.id, Number(homeGoals), Number(awayGoals), pens ? Number(ph) : undefined, pens ? Number(pa) : undefined, {
        skipAdvance: isPendingRound,
      });
      if (isPendingRound && f.date === d.revealed + 1) {
        simulateRound(d, f.date);
        const entries = Object.entries(absences).map(([id, a]) => [id, { status: a.status, dates: Number(a.dates) }] as const);
        if (entries.length > 0) d.pendingAbsences = Object.fromEntries(entries);
        else delete d.pendingAbsences;
      } else {
        for (const [id, a] of Object.entries(absences)) {
          const p = d.players.find((x) => x.id === id);
          if (p) setPlayerStatus(p, a.status, Number(a.dates));
        }
      }
      syncDiscipline(d);
    });
    onClose();
  };

  const renderTimedStatusText = (p: Player) => {
    if (p.status !== "injured" && p.status !== "unavailable") return null;
    const base = PLAYER_STATUS[p.status];
    return p.statusDates ? `${base} - ${p.statusDates} ${p.statusDates === 1 ? "data" : "datas"}` : base;
  };

  return (
    <Modal title="Súmula do Santos" onClose={onClose} wide>
      <p className="mb-3 text-xs uppercase text-muted-foreground">{COMP_NAMES[f.comp]} · {STAGE_NAMES[f.stage]}{f.round ? ` ${f.round}` : ""} · Data {f.date}</p>
      <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_auto_3.5rem_minmax(0,1fr)] items-center gap-2">
        <span className="break-words text-right font-display text-lg uppercase">{f.home}</span>
        <input aria-label={`Placar ${f.home}`} className="field text-center text-lg" type="number" min={0} step={1} value={homeGoals} disabled={autoGoals && santosHome} onChange={(e) => setHg(e.target.value)} />
        <span>x</span>
        <input aria-label={`Placar ${f.away}`} className="field text-center text-lg" type="number" min={0} step={1} value={awayGoals} disabled={autoGoals && !santosHome} onChange={(e) => setAg(e.target.value)} />
        <span className="break-words font-display text-lg uppercase">{f.away}</span>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={autoGoals} onChange={(e) => { if (!e.target.checked) { if (santosHome) setHg(String(goalSum)); else setAg(String(goalSum)); } setAutoGoals(e.target.checked); }} />Calcular placar do Santos pelos gols atribuídos</label>
      {pens && <PensInputs ph={ph} pa={pa} set={(a, b) => { setPh(a); setPa(b); }} />}
      <div className="sticky top-14 z-10 mt-4 flex flex-wrap gap-x-4 gap-y-1 border-y border-border bg-card py-3 text-sm font-semibold">
        <span className={sm.starters.length === 11 ? "text-success" : "text-destructive"}>Titulares: {sm.starters.length}/11</span>
        <span>Banco: {sm.bank?.length ?? 0}/7</span>
        <span>Entraram: {sm.subs.length}/3</span>
        <span className={goalSum > santosGoals ? "text-destructive" : ""}>Gols: {goalSum}/{santosGoals}</span>
      </div>
      {players.length === 0 && <p className="mt-4 bg-muted p-3 text-sm">Cadastre jogadores na aba Elenco Santos para preencher a súmula.</p>}
      {REPORT_GROUPS.map((label, group) => {
        const list = players.filter((p) => reportGroup(p, sm, f.comp) === group);
        if (!list.length) return null;
        return <section key={label} className="mt-4">
          <h4 className="mb-1 border-b border-gold pb-1 font-display text-sm uppercase text-gold-deep">{label} · {list.length}</h4>
          {list.map((p) => {
            const starter = sm.starters.includes(p.id), bank = sm.bank?.includes(p.id) ?? false, entered = sm.subs.includes(p.id);
            const suspended = isPlayerSuspended(p, f.comp);
            const storedTimed = p.status === "injured" || p.status === "unavailable";
            const opponentOwned = belongsToOpponent(p, f);
            const unavailable = isPlayerUnavailable(p, f.comp) || opponentOwned;
            const absence = absences[p.id];
            const disc = getPlayerDiscipline(p, f.comp);
            const suspLabel = suspended ? playerStatusLabel(p, f.comp) : null;
            const timedLabel = storedTimed ? renderTimedStatusText(p) : null;
            const draftDatesNum = absence ? Number(absence.dates) : 0;

            return <div key={p.id} className={`flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 text-sm ${absence ? "rounded bg-destructive/5 px-2" : ""}`}>
              <div className="flex min-w-0 flex-wrap items-center gap-2 break-words font-semibold">
                {storedTimed || absence ? (
                  <button
                    type="button"
                    onClick={() => setQuickEdit({ player: p, kind: absence ? "draft" : "stored" })}
                    className="flex min-w-0 flex-wrap items-center gap-2 text-left underline decoration-dotted underline-offset-2 hover:text-gold-deep"
                  >
                    <span className="text-gold-deep">{p.sector} · {p.number}</span>
                    <span>{p.name.toUpperCase()}</span>
                  </button>
                ) : (
                  <>
                    <span className="text-gold-deep">{p.sector} · {p.number}</span>
                    <span>{p.name.toUpperCase()}</span>
                  </>
                )}
                <CountryBadge country={p.country} />
                {opponentOwned && <span className="text-xs font-semibold text-destructive">Indisponível (pertence ao adversário)</span>}
                {returnedIds.has(p.id) && !storedTimed && !absence && (
                  <span className="rounded bg-gold-soft px-1.5 py-0.5 text-xs font-semibold text-gold-deep">Voltou de lesão</span>
                )}
                {!unavailable && !absence && disc.yellows > 0 && (
                  <span className={`rounded px-1.5 py-0.5 text-xs ${disc.yellows >= 2 ? "bg-gold-soft font-bold text-gold-deep" : "bg-muted text-muted-foreground"}`}>
                    {disc.yellows} 🟨{disc.yellows >= 2 ? " (pendurado)" : ""}
                  </span>
                )}
                {suspLabel && <span className="text-xs font-semibold text-destructive">{suspLabel}</span>}
                {timedLabel && <span className="text-xs font-semibold text-destructive">{suspLabel ? `(${timedLabel})` : timedLabel}</span>}
                {absence && (
                  <span className="text-xs font-semibold text-destructive">
                    {PLAYER_STATUS[absence.status]} · {draftDatesNum > 0 ? `fora deste jogo + ${draftDatesNum} ${draftDatesNum === 1 ? "data" : "datas"}` : "apenas este jogo"}
                  </span>
                )}
              </div>

              {storedTimed && (
                <button
                  type="button"
                  className="btn py-1 text-xs"
                  onClick={() => setQuickEdit({ player: p, kind: "stored" })}
                >
                  Liberar / Editar
                </button>
              )}

              {!unavailable && !absence && <div className="flex shrink-0 flex-wrap items-center gap-3">
                <label className="flex items-center gap-1"><input aria-label={`Titular ${p.name}`} type="checkbox" checked={starter} disabled={!starter && sm.starters.length >= 11} onChange={() => toggle("starters", p.id)} />Titular</label>
                <label className="flex items-center gap-1"><input aria-label={`Banco ${p.name}`} type="checkbox" checked={bank} disabled={!bank && (sm.bank?.length ?? 0) >= 7} onChange={() => toggle("bank", p.id)} />Banco</label>
                {bank && <Button size="sm" variant={entered ? "default" : "outline"} aria-label={`Entrou em campo ${p.name}`} aria-pressed={entered} disabled={!entered && sm.subs.length >= 3} onClick={() => toggle("subs", p.id)}><ArrowRightLeft />{entered ? "Entrou em campo" : "Entrar em campo"}</Button>}
                <select
                  aria-label={`Registrar lesão ou afastamento de ${p.name}`}
                  className="field w-auto py-1"
                  value=""
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    setSm((cur) => removePlayerFromSumula(cur, p.id));
                    setAbsences((x) => ({ ...x, [p.id]: { status: val as TimedStatus, dates: x[p.id]?.dates ?? "0" } }));
                  }}
                >
                  <option value="">Sem ocorrência</option>
                  <option value="injured">Lesionado</option>
                  <option value="unavailable">Afastado</option>
                </select>
              </div>}

              {!unavailable && absence && <div className="flex shrink-0 flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs font-medium">
                  <span>Datas futuras fora (além deste jogo)</span>
                  <input
                    aria-label={`Datas futuras fora (além deste jogo) de ${p.name}`}
                    className="field w-16 px-1.5 py-0.5 text-center"
                    type="number"
                    min={0}
                    step={1}
                    value={absence.dates}
                    onChange={(e) => setAbsences((x) => ({ ...x, [p.id]: { ...absence, dates: e.target.value } }))}
                  />
                </label>
                <button
                  type="button"
                  className="btn py-1 text-xs"
                  onClick={() => setQuickEdit({ player: p, kind: "draft" })}
                >
                  Liberar / Editar
                </button>
              </div>}
            </div>;
          })}
        </section>;
      })}
      {participants.length > 0 && <section className="mt-5">
        <h4 className="border-b border-gold pb-1 font-display text-sm uppercase text-gold-deep">Gols e cartões</h4>
        {participants.map((p) => <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 text-sm">
          <span className="flex min-w-0 flex-wrap items-center gap-2 break-words font-semibold">{p.number} {p.name.toUpperCase()}<CountryBadge country={p.country} /></span>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1">⚽<input aria-label={`Gols ${p.name}`} className="field w-14 px-1 py-0.5 text-center" type="number" min={0} step={1} value={sm.goals[p.id] ?? ""} onChange={(e) => setSm((x) => { const goals = { ...x.goals }; const n = Number(e.target.value); if (Number.isInteger(n) && n > 0) goals[p.id] = n; else delete goals[p.id]; return { ...x, goals }; })} /></label>
            <label className="flex items-center gap-1"><input aria-label={`Amarelo ${p.name}`} type="checkbox" checked={sm.yellows.includes(p.id)} onChange={() => toggleCard("yellows", p.id)} />🟨</label>
            <label className="flex items-center gap-1"><input aria-label={`Vermelho ${p.name}`} type="checkbox" checked={sm.reds.includes(p.id)} onChange={() => toggleCard("reds", p.id)} />🟥</label>
          </div>
        </div>)}
      </section>}
      <div className="sticky bottom-0 mt-4 border-t border-border bg-card py-3">
        <Button className="btn-gold w-full whitespace-normal" disabled={!valid} onClick={save}><Save />Salvar súmula</Button>
      </div>
      {quickEdit && quickEdit.kind === "stored" && (
        <QuickStatusModal
          player={quickEdit.player}
          initialStatus={quickEdit.player.status === "unavailable" ? "unavailable" : "injured"}
          initialDates={quickEdit.player.statusDates}
          dateLabel="Datas bloqueadas restantes"
          helperText="Altere a quantidade de datas ou clique em Liberar imediatamente para escalar o atleta já nesta partida."
          onSave={(status, dates) => update((d) => {
            const target = d.players.find((x) => x.id === quickEdit.player.id);
            if (target) setPlayerStatus(target, status, dates);
          })}
          onRelease={() => update((d) => {
            const target = d.players.find((x) => x.id === quickEdit.player.id);
            if (target) setPlayerStatus(target, "available");
          })}
          onClose={() => setQuickEdit(null)}
        />
      )}
      {quickEdit && quickEdit.kind === "draft" && (
        <QuickStatusModal
          player={quickEdit.player}
          initialStatus={absences[quickEdit.player.id]?.status ?? "injured"}
          initialDates={Number(absences[quickEdit.player.id]?.dates ?? 0)}
          dateLabel="Datas futuras fora (além deste jogo)"
          helperText="0 = fora apenas deste jogo (liberado na próxima data). 1+ = bloqueado pelas próximas X datas."
          allowZeroSave
          onSave={(status, dates) => setAbsences((x) => ({ ...x, [quickEdit.player.id]: { status, dates: String(dates) } }))}
          onRelease={() => setAbsences((x) => { const n = { ...x }; delete n[quickEdit.player.id]; return n; })}
          onClose={() => setQuickEdit(null)}
        />
      )}
    </Modal>
  );
}

export function ReadOnlySumulaDialog({
  f,
  sm,
  players,
  onClose,
}: {
  f: Fixture;
  sm: Sumula | undefined;
  players: ArchivedPlayerStat[];
  onClose: () => void;
}) {
  const byId = new Map(players.map((p) => [p.id, p]));
  const norm = sm ? normalizeSumula(sm) : null;
  const label = (id: string) => {
    const p = byId.get(id);
    return p ? `#${p.number} ${p.name.toUpperCase()}` : id;
  };
  const group = (title: string, ids: string[]) =>
    ids.length ? (
      <section className="mt-3">
        <h4 className="mb-1 border-b border-gold pb-1 font-display text-sm uppercase text-gold-deep">{title} · {ids.length}</h4>
        <ul className="space-y-1 text-sm">
          {ids.map((id) => {
            const g = norm?.goals[id] ?? 0;
            const y = norm?.yellows.includes(id);
            const r = norm?.reds.includes(id);
            return (
              <li key={id} className="flex items-center justify-between border-b border-border py-1">
                <span className="font-semibold">{label(id)}</span>
                <span className="flex items-center gap-2 text-xs">
                  {g > 0 && <span>⚽ {g}</span>}
                  {y && <span>🟨</span>}
                  {r && <span>🟥</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    ) : null;

  return (
    <Modal title="Súmula arquivada" onClose={onClose} wide>
      <p className="mb-3 text-xs uppercase text-muted-foreground">{COMP_NAMES[f.comp]} · {STAGE_NAMES[f.stage]}{f.round ? ` ${f.round}` : ""} · Data {f.date}</p>
      <div className="mb-4 flex items-center justify-center gap-3 rounded-md bg-muted p-3 font-display text-lg uppercase">
        <span>{f.home}</span>
        <span className="rounded bg-primary px-3 py-1 text-primary-foreground">
          {f.hg ?? 0} x {f.ag ?? 0}{f.ph != null ? ` (${f.ph}-${f.pa} p)` : ""}
        </span>
        <span>{f.away}</span>
      </div>
      {!norm ? (
        <p className="text-sm text-muted-foreground">Súmula não registrada para esta partida.</p>
      ) : (
        <>
          {group("Titulares", norm.starters)}
          {group("Reservas que entraram", norm.subs)}
          {group("Banco não utilizado", (norm.bank ?? []).filter((id) => !norm.subs.includes(id)))}
        </>
      )}
    </Modal>
  );
}
