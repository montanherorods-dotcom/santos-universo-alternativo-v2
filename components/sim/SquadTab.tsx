import { useState, type ReactNode } from "react";
import { ArrowRightLeft, ChevronDown, ClipboardPaste, Merge, Plus, Trash2, UserMinus, Users } from "lucide-react";
import { ExPlayersBank } from "./ExPlayersBank";
import { HistoricalSquad } from "./HistoricalSquad";
import { MergePlayersModal } from "./MergePlayersModal";
import { Button } from "@/components/ui/button";
import { CareerTable } from "./CareerTable";
import { OgolCareerPaste } from "./OgolCareerPaste";
import { COUNTRIES } from "@/sim/data";
import { CountryBadge, countryLabel } from "./CountryBadge";
import {
  COMP_NAMES,
  PLAYER_STATUS,
  SECTORS,
  playerDisciplineSummaries,
  playerStatusLabel,
  setPlayerStatus,
  sortCareerRows,
  careerYearsOverLimit,
  MAX_CLUBS_PER_YEAR,
  SEMESTER_META,
  currentSemester,
  getPlayerSemesterAssignment,
  isPlayerActiveAtSantos,
  playerAge,
  playerSemesterBadge,
  registerLoanOut,
  registerPermanentExit,
  historicalRoster,
  savePlayerProfile,
  deleteRosterPlayer,
  semesterRoster,
  type Player,
  type Sector,
  type Semester,
} from "@/sim/engine";
import { useSim } from "@/sim/store";
import { Modal } from "./Modal";
import { QuickStatusModal } from "./QuickStatusModal";
import { LoanDecisions } from "./LoanDecisions";
import { RosterCsvImport } from "./RosterCsvImport";

const ZONES = ["D", "DM", "M", "AM", "A"];
const SIDES = ["D", "E", "C"];
const SECTOR_NAMES: Record<Sector, string> = { G: "Goleiros", LD: "Laterais Direitos", Z: "Zagueiros", LE: "Laterais Esquerdos", V: "Volantes", MC: "Meio-Campistas", M: "Meias", A: "Atacantes" };

function parsePos(p: string) {
  if (p === "GK" || p === "PL C") return { mode: p, zones: [] as string[], sides: [] as string[] };
  const [z = "", sd = ""] = p.split(" ");
  return { mode: "CM", zones: z.split("/").filter(Boolean), sides: SIDES.filter((x) => sd.includes(x)) };
}
function buildPos(mode: string, zones: string[], sides: string[]) {
  if (mode !== "CM") return mode;
  const z = ZONES.filter((x) => zones.includes(x)).join("/");
  return z ? `${z} ${SIDES.filter((x) => sides.includes(x)).join("")}`.trim() : "";
}

export function PlayerModal({ p, onClose, onSave, extra, title, saveLabel = "Salvar", semester }: {
  p: Player;
  onClose: () => void;
  onSave?: ((player: Player) => string | null) | undefined;
  extra?: ReactNode;
  title?: string;
  saveLabel?: string;
  semester?: Semester;
}) {
  const { s, update } = useSim();
  const [d, setD] = useState<Player>(() => ({ ...p, career: sortCareerRows(p.career) }));
  const [pasteOpen, setPasteOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const pos = parsePos(d.cmPos);
  const setPos = (mode: string, zones: string[], sides: string[]) => setD({ ...d, cmPos: buildPos(mode, zones, sides) });
  const exists = s.players.some((x) => x.id === p.id) || (s.exPlayers ?? []).some((x) => x.id === p.id && x.leftSeason === s.season);
  const tog = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const timed = d.status === "injured" || d.status === "unavailable";
  const careerOver = careerYearsOverLimit(d.career);
  const validStatus = !timed || (d.statusDates ?? 0) >= 1;
  const ageSemester = semester ?? currentSemester(s);
  const save = () => {
    const saved = { ...d, career: sortCareerRows(d.career) };
    setPlayerStatus(saved, saved.status ?? "available", saved.statusDates);
    if (onSave) {
      const error = onSave(saved);
      if (error) { setSaveError(error); return; }
    } else {
      update((x) => { if (exists) savePlayerProfile(x, saved); else x.players.push(saved); });
    }
    onClose();
  };
  return (
    <Modal title={title ?? (exists ? d.name || "Jogador" : "Novo jogador")} onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Nome do Atleta<input className="field" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></label>
        <label className="text-sm">Nome do Paralelo<input className="field" value={d.paralelo} onChange={(e) => setD({ ...d, paralelo: e.target.value })} /></label>
        <label className="text-sm">Numeração<input className="field" inputMode="numeric" value={d.number} onChange={(e) => setD({ ...d, number: Number(e.target.value) || 0 })} /></label>
        <label className="text-sm">Ano de Nascimento (idade no {ageSemester}º semestre: {playerAge(d.birthYear, s.season, ageSemester)})<input className="field" inputMode="numeric" value={d.birthYear} onChange={(e) => setD({ ...d, birthYear: Number(e.target.value) || 0 })} /></label>
        <label className="text-sm">País<select className="field" value={d.country} onChange={(e) => setD({ ...d, country: e.target.value })}>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{countryLabel(c.code)} · {c.name}</option>)}</select></label>
        <label className="text-sm">Setor no elenco<select className="field" value={d.sector} onChange={(e) => setD({ ...d, sector: e.target.value as Sector })}>{SECTORS.map((x) => <option key={x} value={x}>{x} – {SECTOR_NAMES[x]}</option>)}</select></label>
        <label className="text-sm">Disponibilidade<select className="field" value={d.status ?? "available"} onChange={(e) => { const status = e.target.value as NonNullable<Player["status"]>; setD({ ...d, status, statusDates: status === "injured" || status === "unavailable" ? d.statusDates ?? 1 : undefined }); }}>{Object.entries(PLAYER_STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        {timed && (
          <div className="flex items-end gap-2">
            <label className="flex-1 text-sm">Duração (datas do calendário)<input className="field" type="number" min={1} step={1} value={d.statusDates ?? ""} onChange={(e) => setD({ ...d, statusDates: e.target.value === "" ? undefined : Math.max(0, Math.floor(Number(e.target.value))) })} /></label>
            <button type="button" className="btn border-destructive text-destructive" onClick={() => setD({ ...d, status: "available", statusDates: undefined })}>Liberar</button>
          </div>
        )}
      </div>
      <div className="mt-4 rounded-md border border-border p-3">
        <p className="mb-2 text-sm font-semibold">Posição detalhada (estilo CM): <span className="font-display text-gold-deep">{d.cmPos || "—"}</span></p>
        <div className="flex flex-wrap gap-2 text-sm">
          {["GK", "CM", "PL C"].map((m) => <button key={m} className={`btn ${pos.mode === m ? "btn-dark" : ""}`} onClick={() => setPos(m, m === "CM" ? pos.zones : [], m === "CM" ? pos.sides : [])}>{m === "CM" ? "Linha" : m}</button>)}
        </div>
        {pos.mode === "CM" && (
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex flex-wrap gap-2">Setores: {ZONES.map((z) => <label key={z} className="flex items-center gap-1"><input type="checkbox" checked={pos.zones.includes(z)} onChange={() => setPos("CM", tog(pos.zones, z), pos.sides)} />{z}</label>)}</div>
            <div className="flex flex-wrap gap-2">Lados: {SIDES.map((z) => <label key={z} className="flex items-center gap-1"><input type="checkbox" checked={pos.sides.includes(z)} onChange={() => setPos("CM", pos.zones, tog(pos.sides, z))} />{z}</label>)}</div>
          </div>
        )}
      </div>
      <div className="mt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Tabela de Carreira</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setPasteOpen(!pasteOpen)}><ClipboardPaste />Colar Histórico do Ogol</Button>
            <Button type="button" variant="outline" onClick={() => setD((prev) => ({ ...prev, career: sortCareerRows([...prev.career, { year: s.season - 1, club: "", j: 0, g: 0 }]) }))}><Plus />Linha</Button>
          </div>
        </div>
        {pasteOpen && <OgolCareerPaste existing={d.career} onCancel={() => setPasteOpen(false)} onConfirm={(career) => { setD((prev) => ({ ...prev, career })); setPasteOpen(false); }} />}
        <CareerTable rows={d.career} onChange={(career) => setD((prev) => ({ ...prev, career }))} />
        {careerOver.length > 0 && <p className="mt-2 text-sm font-semibold text-destructive">Máximo de {MAX_CLUBS_PER_YEAR} clubes por ano. Ajuste: {careerOver.join(", ")}.</p>}
      </div>
      {extra}
      {saveError && <p role="alert" className="mt-3 rounded-md border border-destructive bg-destructive/10 p-3 text-sm font-semibold text-destructive">{saveError}</p>}
      <div className="mt-4 flex gap-2">
        {exists && !onSave && <Button variant="outline" className="text-destructive" onClick={() => { if (confirm("Remover jogador e suas transferências desta temporada? O histórico será preservado.")) { update((x) => deleteRosterPlayer(x, p.id)); onClose(); } }}><Trash2 className="h-4 w-4" />Remover</Button>}
        <button className="btn btn-gold flex-1" disabled={!d.name.trim() || !validStatus || careerOver.length > 0} onClick={save}>{saveLabel}</button>
      </div>
    </Modal>
  );
}

function ExitModal({ player, semester, onClose }: { player: Player; semester: Semester; onClose: () => void }) {
  const { s, replace } = useSim();
  const [kind, setKind] = useState<"loan" | "permanent">("loan");
  const [exitSemester, setExitSemester] = useState<Semester>(semester);
  const [club, setClub] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const draft = structuredClone(s);
    const result = kind === "loan"
      ? registerLoanOut(draft, { playerId: player.id, semester: exitSemester, targetClub: club, retroactive: true })
      : registerPermanentExit(draft, { playerId: player.id, semester: exitSemester, targetClub: club, retroactive: true });
    if (!result.ok) { setError(result.error); return; }
    replace(draft);
    onClose();
  };
  return (
    <Modal title={`Movimentar ${player.name}`} onClose={onClose}>
      <div className="space-y-3">
        <label className="block text-sm font-semibold">Semestre da Saída<select aria-label="Semestre da Saída" className="field mt-1" value={exitSemester} onChange={(e) => setExitSemester(Number(e.target.value) as Semester)}><option value="1">1º Semestre</option><option value="2">2º Semestre</option></select></label>
        <label className="text-sm font-semibold">Tipo de saída
          <select className="field mt-1" value={kind} onChange={(e) => setKind(e.target.value as "loan" | "permanent")}>
            <option value="loan">Empréstimo por 6 meses</option>
            <option value="permanent">Saída definitiva</option>
          </select>
        </label>
        <label className="text-sm font-semibold">Clube de destino
          <input aria-label="Clube de destino" className="field mt-1" value={club} onChange={(e) => setClub(e.target.value)} placeholder={kind === "loan" ? "Clube que receberá o atleta" : "Clube ou Sem clube"} />
        </label>
        {error && <p role="alert" className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <button className="btn btn-gold w-full" disabled={!club.trim()} onClick={submit}>{kind === "loan" ? <ArrowRightLeft className="h-4 w-4" /> : <UserMinus className="h-4 w-4" />}{kind === "loan" ? "Confirmar Empréstimo" : "Confirmar Saída Definitiva"}</button>
      </div>
    </Modal>
  );
}

export function SquadTab() {
  const { s, update } = useSim();
  const [semester, setSemester] = useState<Semester>(() => currentSemester(s));
  const [edit, setEdit] = useState<Player | null>(null);
  const [quickEdit, setQuickEdit] = useState<Player | null>(null);
  const [exit, setExit] = useState<Player | null>(null);
  const [viewSeason, setViewSeason] = useState(s.season);
  const [merging, setMerging] = useState(false);
  const [linksOpen, setLinksOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const isCurrent = viewSeason === s.season;
  const pastSeasons = s.history.map((h) => h.season).filter((y) => y !== s.season).sort((a, b) => b - a);
  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-2xl uppercase">Elenco Santos {viewSeason}</h2><p className="text-sm text-muted-foreground">Um clube por semestre e no máximo dois clubes no ano.</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Temporada do elenco" className="field w-28" value={viewSeason} onChange={(e) => setViewSeason(Number(e.target.value))}>
          {[s.season, ...pastSeasons].map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <button className="btn" onClick={() => setBankOpen(true)}><Users className="h-4 w-4" />Banco de Ex-Atletas</button>
        <button className="btn" onClick={() => setMerging(true)}><Merge className="h-4 w-4" />Unificar Atletas Duplicados</button>
        {viewSeason === s.season && <button className="btn btn-gold" onClick={() => setEdit(blank())}><Plus className="h-4 w-4" />Cadastrar Jogador</button>}
      </div>
    </div>
  );
  const blank = (): Player => ({ id: crypto.randomUUID(), name: "", paralelo: "", number: 0, birthYear: s.season - 22, country: "BRA", sector: "MC", cmPos: "", career: [] });
  const activeCountFn = () => roster.filter((p) => isPlayerActiveAtSantos(p, semester)).length;
  const loanedCountFn = () => roster.filter((p) => getPlayerSemesterAssignment(p, semester)?.kind === "loan_out").length;
  const roster = semesterRoster(s, viewSeason, semester);
  return (
    <div className="space-y-4">
      {header}
      <RosterCsvImport season={viewSeason} />
      {merging && <MergePlayersModal onClose={() => setMerging(false)} />}

      {bankOpen && <Modal title="Banco de Ex-Atletas" onClose={() => setBankOpen(false)} wide><ExPlayersBank /></Modal>}
      {isCurrent && <LoanDecisions />}

      <div className="grid gap-2 sm:grid-cols-2" aria-label="Selecionar elenco do semestre">
        {([1, 2] as Semester[]).map((sem) => (
          <button key={sem} aria-pressed={semester === sem} className={`panel p-3 text-left transition hover:border-gold ${semester === sem ? "border-gold bg-gold-soft" : ""}`} onClick={() => setSemester(sem)}>
            <span className="font-display text-lg uppercase text-gold-deep">{SEMESTER_META[sem].label}</span>
            <span className="mt-1 block text-sm font-semibold">{SEMESTER_META[sem].description}</span>
            <span className="mt-1 block text-xs text-muted-foreground">Idade: Ano Atual − Nascimento{sem === 1 ? " − 1" : ""}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground"><strong className="text-foreground">{activeCountFn()}</strong> ativos no Santos · <strong className="text-foreground">{loanedCountFn()}</strong> emprestados pelo Santos neste semestre.</p>
      <div className="panel p-3">
        <button className="flex w-full items-center justify-between gap-2 text-left font-semibold" aria-expanded={linksOpen} onClick={() => setLinksOpen(!linksOpen)}>
          <span>Editar Vínculos Semestrais do Ano ({viewSeason})</span>
          <ChevronDown className={`h-4 w-4 shrink-0 transition ${linksOpen ? "rotate-180" : ""}`} />
        </button>
        {linksOpen && <div className="mt-3"><HistoricalSquad key={viewSeason} season={viewSeason} /></div>}
      </div>

      {roster.length === 0 && <p className="panel p-4 text-sm text-muted-foreground">Nenhum jogador cadastrado ainda.</p>}
      {SECTORS.map((sec) => {
        const ps = roster.filter((p) => p.sector === sec).sort((a, b) => a.number - b.number);
        if (!ps.length) return null;
        return (
          <section key={sec}>
            <h3 className="mb-2 border-b-2 border-gold pb-1 text-sm uppercase">{sec} · {SECTOR_NAMES[sec]}</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ps.map((p) => {
                const isTimed = p.status === "injured" || p.status === "unavailable";
                const disc = playerDisciplineSummaries(p);
                const bans = disc.filter((d) => d.banGames > 0);
                const yellows = disc.filter((d) => d.banGames === 0 && d.yellows > 0);
                const badge = playerSemesterBadge(p, semester);
                const active = isPlayerActiveAtSantos(p, semester);
                const assignment = getPlayerSemesterAssignment(p, semester);
                return (
                  <article key={p.id} className={`panel p-3 transition hover:border-gold ${!active ? "bg-muted/50" : ""}`}>
                    <button className="w-full text-left" onClick={() => (isTimed && isCurrent ? setQuickEdit(p) : setEdit(p))}>
                      <p className="flex items-center gap-2 font-display text-lg leading-tight"><span className="text-gold-deep">{p.number}</span><span className="min-w-0 break-words">{p.name.toUpperCase()}</span><CountryBadge country={p.country} /></p>
                      <p className="text-sm">{playerAge(p.birthYear, viewSeason, semester)} anos · <span className="font-semibold">{p.cmPos || "—"}</span></p>
                      <p className="text-xs text-muted-foreground">{p.paralelo}</p>
                      {badge && <p className={`mt-2 inline-flex rounded px-2 py-1 text-xs font-semibold ${assignment?.kind === "loan_out" ? "bg-gold-soft text-gold-deep" : "bg-muted text-muted-foreground"}`}>{badge}</p>}
                      {!assignment && <p className="mt-2 text-xs font-semibold text-muted-foreground">Sem vínculo definido neste semestre.</p>}
                      {playerStatusLabel(p) && (
                        <span className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-destructive">
                          <span>{playerStatusLabel(p)}</span>
                          {isTimed && isCurrent && <span className="rounded border border-border bg-card px-1.5 py-0.5 text-[11px] text-foreground">Liberar / Editar</span>}
                        </span>
                      )}
                      {bans.map((b) => <span key={b.comp} className="block text-xs font-semibold text-destructive">Suspenso ({COMP_NAMES[b.comp]} - {b.banGames} {b.banGames === 1 ? "jogo" : "jogos"})</span>)}
                      {yellows.length > 0 && <span className="block text-xs text-muted-foreground">CA: {yellows.map((y) => `${COMP_NAMES[y.comp]} (${y.yellows}/3)`).join(" · ")}</span>}
                    </button>
                    {isCurrent && active && assignment?.kind === "owned" && (
                      <button className="btn mt-3 w-full py-1 text-xs" onClick={() => setExit(p)}><ArrowRightLeft className="h-3.5 w-3.5" />Empréstimo / Saída</button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
      {quickEdit && (
        <QuickStatusModal
          player={quickEdit}
          initialStatus={quickEdit.status === "unavailable" ? "unavailable" : "injured"}
          initialDates={quickEdit.statusDates}
          dateLabel="Datas bloqueadas no calendário"
          helperText="Altere o número de datas ou clique em Liberar imediatamente."
          onSave={(status, dates) => update((d) => {
            const target = d.players.find((x) => x.id === quickEdit.id);
            if (target) setPlayerStatus(target, status, dates);
          })}
          onRelease={() => update((d) => {
            const target = d.players.find((x) => x.id === quickEdit.id);
            if (target) setPlayerStatus(target, "available");
          })}
          onOpenFullEdit={() => setEdit(quickEdit)}
          onClose={() => setQuickEdit(null)}
        />
      )}
      {edit && (isCurrent
        ? <PlayerModal p={edit} semester={semester} onClose={() => setEdit(null)} />
        : <PlayerModal p={[...s.players, ...(s.exPlayers ?? [])].find((x) => x.id === edit.id) ?? edit} semester={semester} title={`Ficha de ${edit.name} (${viewSeason})`} onClose={() => setEdit(null)} onSave={(saved) => { update((d) => savePlayerProfile(d, saved)); return null; }} />)}
      {exit && <ExitModal player={exit} semester={semester} onClose={() => setExit(null)} />}
    </div>
  );
}
