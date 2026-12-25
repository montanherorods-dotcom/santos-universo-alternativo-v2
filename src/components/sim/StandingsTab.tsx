import { useState } from "react";
import { SANTOS, STATE_NAMES, STATE_RELEGATION_SPOTS } from "@/sim/data";
import { COMP_NAMES, STAGE_NAMES, archivedSeasonAsState, groupTables, isLegacySerieC, leagueTable, technicalRankOrder, tieWinner, tiesOf, type Comp, type Fixture, type Row } from "@/sim/engine";
import { ALL_OTHER_UFS, activeSerieAUfs, cariocaTables, ensurePaulistaA3, ensureStateSecondDivisions, stateChampion, stateDivisionLabel, stateTable } from "@/sim/estaduais";
import { serieDChampion, serieDTables } from "@/sim/serieD";
import { ALL_FOREIGN_LEAGUES, FOREIGN_LEAGUE_MAP } from "@/sim/foreignData";
import { ensureForeignWorld, euroGroupTables, foreignLeagueTable } from "@/sim/foreignLeagues";
import { useSim } from "@/sim/store";

interface Category {
  id: string;
  label: string;
  comps: Comp[];
  subLabels?: Partial<Record<Comp, string>>;
}
const CATEGORIES: Category[] = [
  { id: "EST", label: "Estaduais", comps: ["PAU", "EST"], subLabels: { PAU: "São Paulo · Paulista A1 / A2 / A3", EST: "Demais Estaduais (26 UFs · A1 / A2)" } },
  { id: "CONT", label: "Copas Continentais", comps: ["LIB", "MER"] },
  { id: "CDB", label: "Copa do Brasil", comps: ["CDB"] },
  { id: "BR", label: "Campeonato Brasileiro", comps: ["SA", "SB", "SC", "SD"] },
  { id: "REC", label: "Recopa", comps: ["REC"] },
  { id: "MUN", label: "Mundial", comps: ["MUN"] },
  { id: "WORLD", label: "Mundo", comps: ["EURO" as Comp, "WORLD_L" as Comp], subLabels: { ["EURO" as Comp]: "Copas Europeias (3 Torneios)", ["WORLD_L" as Comp]: "Ligas Estrangeiras (35 Países)" } },
];
const KO_STAGES: Record<string, string[]> = {
  LIB: ["QF", "SF", "F"], MER: ["PRE", "QF", "SF", "F"], CDB: ["PRE", "F1", "F2", "F3", "QF", "SF", "F", "SEL"],
  SA: ["QF", "SF", "F"], SB: ["QF", "SF", "F"], SC: ["R16", "QF", "SF", "F"], SD: ["SF", "F", "SEL"], MUN: ["F"], REC: ["F"],
};

function Table({ rows, marks }: { rows: Row[]; marks?: (i: number) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs uppercase text-muted-foreground">
          <tr><th className="w-6 text-left">#</th><th className="text-left">Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team} className={`border-t border-border text-center ${r.team === SANTOS ? "bg-gold-soft font-semibold" : ""}`}>
              <td className={`text-left ${marks?.(i) ?? ""}`}>{i + 1}</td>
              <td className="max-w-40 truncate text-left">{r.team}</td>
              <td className="font-bold">{r.pts}</td><td>{r.j}</td><td>{r.v}</td><td>{r.e}</td><td>{r.d}</td><td>{r.gp}</td><td>{r.gc}</td><td>{r.gp - r.gc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TieList({ ties, isShown }: { ties: Fixture[][]; isShown: (f: Fixture) => boolean }) {
  if (ties.length === 0) return <p className="text-sm italic text-muted-foreground">A definir</p>;
  return (
    <div className="grid gap-2 md:grid-cols-2">
      {ties.map((t) => {
        const l1 = t.find((x) => x.leg !== 2)!, l2 = t.find((x) => x.leg === 2);
        const tieReady = (isShown(l1) && l1.played) && (!l2 || l2.skipped || (isShown(l2) && l2.played));
        const w = tieReady ? tieWinner(t) : null;
        const sc = (f: Fixture) => (f.skipped ? "disp." : isShown(f) && f.played ? `${f.hg} x ${f.ag}${f.ph != null ? ` (${f.ph}-${f.pa} p)` : ""}` : "- x -");
        const renderLeg = (label: string | null, f: Fixture) => (
          <span className="inline-flex flex-wrap items-center gap-1">
            {label && <span className="text-xs font-semibold text-muted-foreground">{label}:</span>}
            <span className={w === f.home ? "font-bold text-gold-deep" : ""}>{f.home}</span>
            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-semibold">{sc(f)}</span>
            <span className={w === f.away ? "font-bold text-gold-deep" : ""}>{f.away}</span>
          </span>
        );
        return (
          <div key={l1.tie} className={`rounded-md border border-border p-2.5 text-sm ${[l1.home, l1.away].includes(SANTOS) ? "bg-gold-soft" : ""}`}>
            {l2 ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {renderLeg("Ida", l1)}
                <span className="text-muted-foreground">|</span>
                {l2.skipped ? <span className="text-xs text-muted-foreground"><strong className="font-semibold">Volta:</strong> dispensada</span> : renderLeg("Volta", l2)}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {renderLeg(l1.neutral ? "Jogo único" : null, l1)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function StandingsTab() {
  const { s } = useSim();
  const [c, setC] = useState<Comp>("PAU");
  const [uf, setUf] = useState<string>("RJ");
  const [foreignCode, setForeignCode] = useState<string>("ARG");
  const [euroComp, setEuroComp] = useState<"UCL" | "UEFA" | "ITOTO">("UCL");
  const [selectedSeason, setSelectedSeason] = useState<number>(s.season);
  const archived = selectedSeason !== s.season ? s.history.find((h) => h.season === selectedSeason) : undefined;
  const view = archived ? archivedSeasonAsState(archived) : s;
  const fw = ensureForeignWorld(view);
  const isShown = (f: Fixture) => f.date <= view.revealed || Boolean(f.played);
  const groups = c === "LIB" || c === "MER" || c === "SC"
    ? (archived ? archived.standings[c === "LIB" ? "lib" : c === "MER" ? "mer" : "sc"] : groupTables(view, c))
    : c === "SD"
      ? serieDTables(view, "G")
      : null;
  const leagueRows = c === "PAU" || c === "SA" || c === "SB"
    ? (archived ? archived.standings[c === "PAU" ? "pau" : c === "SA" ? "sa" : "sb"] : leagueTable(view, c))
    : null;
  const scSecondGroups = c === "SC" ? groupTables(view, "SC", "G2") : c === "SD" ? serieDTables(view, "G2") : {};
  const legacySC = isLegacySerieC(view.fixtures);
  const n = (i: number, len: number) => {
    if (c === "PAU") return i === 0 ? "text-gold-deep font-bold" : i >= len - 2 ? "text-destructive" : "";
    if (c === "SA") return i < 8 ? "text-gold-deep font-bold" : i >= len - 2 ? "text-destructive" : "";
    if (c === "SB") return i < 8 ? "text-gold-deep font-bold" : i >= len - 5 ? "text-destructive" : "";
    return "";
  };
  const archivedChamp = c === "SD" ? serieDChampion(view) : archived?.champions[c];
  const activeCategory = CATEGORIES.find((cat) => cat.comps.includes(c)) ?? CATEGORIES[0]!;
  const activeUfs = activeSerieAUfs(view.participants.sa);
  const hasStateGames = view.fixtures.some((f) => f.comp === "EST");
  const estChamp = c === "EST" ? stateChampion(view, uf) : null;
  const customA2 = (view.participants as typeof view.participants & { stateSecondLeagues?: Record<string, string[]> }).stateSecondLeagues;
  const PAU_A2_2000 = [
    "Inter de Limeira", "Matonense", "Portuguesa Santista", "Araçatuba", "Ituano", "São José",
    "América-SP", "Paulista", "Santo André", "Mirassol", "Francana", "Comercial",
    "Sãocarlense", "Paraguaçuense", "Rio Preto", "Oeste",
  ];
  const secondDivs = ensureStateSecondDivisions(view.participants);
  const a2RowsFor = (code: string): Row[] => {
    const officialList =
      customA2?.[code]?.length === 16
        ? customA2[code]!
        : code === "SP" && view.season <= 2001
          ? PAU_A2_2000
          : (secondDivs[code] ?? []);
    const base = view.stateTables?.[`${code}_A2`] ?? [];
    const seen = new Set(base.map((r) => r.team));
    const missing = officialList.filter((t) => !seen.has(t)).map((team) => ({ team, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }));
    return [...base, ...missing].slice(0, 16);
  };
  const PAU_A3_2000 = [
    "Noroeste", "EC Corinthians", "Jaboticabal", "Bandeirante", "Nacional-SP",
    "Taubaté", "Ferroviária", "União Mogi", "Inter de Bebedouro", "São Bento",
    "Garça", "Atlético Sorocaba", "XV de Jaú", "Olímpia", "Taquaritinga",
    "Grêmio Mauaense",
  ];
  const spA3Rows: Row[] = view.stateTables?.["SP_A3"] ?? (view.season <= 2001 ? PAU_A3_2000 : ensurePaulistaA3(view.participants)).map((team) => ({ team, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }));

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <span className="font-semibold uppercase text-gold-deep">Temporada consultada</span>
        <select aria-label="Selecionar temporada nas classificações" className="field w-auto" value={archived ? archived.season : s.season} onChange={(e) => setSelectedSeason(Number(e.target.value))}>
          <option value={s.season}>{s.season} (Atual)</option>
          {[...s.history].sort((a, b) => b.season - a.season).map((h) => <option key={h.season} value={h.season}>{h.season} (Arquivada)</option>)}
        </select>
      </div>
      <nav aria-label="Categorias de classificação" className="flex gap-1 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button key={cat.id} onClick={() => setC(cat.comps.includes(c) ? c : cat.comps[0]!)} aria-pressed={activeCategory.id === cat.id} className={`btn whitespace-nowrap ${activeCategory.id === cat.id ? "btn-dark" : ""}`}>
            {cat.label}
          </button>
        ))}
      </nav>
      {(activeCategory.comps.length > 1 || activeCategory.subLabels) && (
        <nav aria-label={`${activeCategory.label}: subopções`} className="panel flex flex-wrap gap-1 p-2">
          {activeCategory.comps.map((comp) => (
            <button key={comp} onClick={() => setC(comp)} aria-pressed={c === comp} className={`btn py-1.5 text-xs ${c === comp ? "btn-gold" : ""}`}>
              {activeCategory.subLabels?.[comp] ?? COMP_NAMES[comp]}
            </button>
          ))}
        </nav>
      )}
      {archivedChamp && c !== "EST" && (
        <div className="panel bg-gold-soft p-3 text-sm font-semibold">🏆 Campeão {COMP_NAMES[c]} {view.season}: {archivedChamp}</div>
      )}
      {c === "EST" && (
        <div className="space-y-4">
          <div className="panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <label className="flex items-center gap-2 font-semibold uppercase text-gold-deep">
              <span>Estado</span>
              <select className="field w-auto" value={uf} onChange={(e) => setUf(e.target.value)}>
                {ALL_OTHER_UFS.map((code) => (
                  <option key={code} value={code}>
                    {code} · {stateDivisionLabel(code, "A1")} {activeUfs.has(code) ? "(Série A · 15 datas)" : "(Ranking + Final D27)"}
                  </option>
                ))}
              </select>
            </label>
            {estChamp && <span className="font-bold text-gold-deep">🏆 Campeão {stateDivisionLabel(uf, "A1")}: {estChamp}</span>}
          </div>
          {!hasStateGames ? (
            <p className="panel p-4 text-sm text-muted-foreground">Os demais estaduais entram no calendário a partir de 2000.</p>
          ) : uf === "RJ" && activeUfs.has("RJ") ? (
            (() => {
              const { gbA, gbB, trA, trB, geral } = cariocaTables(view);
              return (
                <>
                  <div className="grid gap-3 md:grid-cols-2">
                    <section className="panel p-3"><h3 className="mb-2 uppercase">Taça Guanabara · Grupo A</h3><Table rows={gbA} marks={(i) => i === 0 ? "text-gold-deep font-bold" : ""} /></section>
                    <section className="panel p-3"><h3 className="mb-2 uppercase">Taça Guanabara · Grupo B</h3><Table rows={gbB} marks={(i) => i === 0 ? "text-gold-deep font-bold" : ""} /></section>
                  </div>
                  <section className="panel p-3"><h3 className="mb-2 uppercase">Final · Taça Guanabara</h3><TieList ties={tiesOf(view.fixtures, "EST", "RJ_GB_F")} isShown={isShown} /></section>
                  <div className="grid gap-3 md:grid-cols-2">
                    <section className="panel p-3"><h3 className="mb-2 uppercase">Taça Rio · Grupo A</h3><Table rows={trA} marks={(i) => i === 0 ? "text-gold-deep font-bold" : ""} /></section>
                    <section className="panel p-3"><h3 className="mb-2 uppercase">Taça Rio · Grupo B</h3><Table rows={trB} marks={(i) => i === 0 ? "text-gold-deep font-bold" : ""} /></section>
                  </div>
                  <section className="panel p-3"><h3 className="mb-2 uppercase">Final · Taça Rio</h3><TieList ties={tiesOf(view.fixtures, "EST", "RJ_TR_F")} isShown={isShown} /></section>
                  <section className="panel p-3">
                    <h3 className="mb-2 uppercase">Carioca A1 · Classificação Geral (11j · 12º rebaixado se sem vaga A/B/C)</h3>
                    <Table rows={geral} marks={(i) => i === geral.length - 1 ? "text-destructive font-bold" : ""} />
                  </section>
                  <section className="panel p-3"><h3 className="mb-2 uppercase">Final Carioca A1 (Ida e Volta)</h3><TieList ties={tiesOf(view.fixtures, "EST", "RJ_F")} isShown={isShown} /></section>
                </>
              );
            })()
          ) : (
            <>
              <section className="panel p-3">
                <h3 className="mb-2 uppercase">{stateDivisionLabel(uf, "A1")} (Clubes das Séries A/B/C imunes à queda)</h3>
                <Table
                  rows={stateTable(view, uf)}
                  marks={(i) => {
                    const len = stateTable(view, uf).length;
                    const drop = STATE_RELEGATION_SPOTS[uf] ?? 1;
                    if (uf === "MG") return i < 4 ? "text-gold-deep font-bold" : i >= len - drop ? "text-destructive" : "";
                    return i < 2 ? "text-gold-deep font-bold" : i >= len - drop ? "text-destructive" : "";
                  }}
                />
              </section>
              {uf === "MG" && activeUfs.has("MG") && (
                <section className="panel p-3"><h3 className="mb-2 uppercase">Semifinal · Mineiro A1</h3><TieList ties={tiesOf(view.fixtures, "EST", "MG_SF")} isShown={isShown} /></section>
              )}
              <section className="panel p-3"><h3 className="mb-2 uppercase">Final · {stateDivisionLabel(uf, "A1")}</h3><TieList ties={tiesOf(view.fixtures, "EST", `${uf}_F`)} isShown={isShown} /></section>
            </>
          )}
          <section className="panel p-3">
            <h3 className="mb-2 uppercase">{stateDivisionLabel(uf, "A2")} · 16 Clubes (Sem rebaixamento · Acesso à A1)</h3>
            <Table rows={a2RowsFor(uf)} marks={(i) => i < (STATE_RELEGATION_SPOTS[uf] ?? 1) ? "text-gold-deep font-bold" : ""} />
          </section>
        </div>
      )}
      {c === "CDB" && (
        <details className="panel p-3 text-sm">
          <summary className="cursor-pointer font-semibold uppercase text-gold-deep">Ranking Técnico {view.season} · Critérios da Copa do Brasil</summary>
          <p className="mt-2 text-xs text-muted-foreground">Confrontos por cruzamento olímpico (1º x último vivo) com mando da volta para o melhor ranqueado. A partir de 2008, a Seletiva para o ano seguinte ocorre nas Datas 53 e 54.</p>
          <ol className="mt-2 grid gap-1 text-xs sm:grid-cols-2 md:grid-cols-4">
            {technicalRankOrder(view).map((team, idx) => (
              <li key={team} className={`truncate rounded px-1.5 py-0.5 ${team === SANTOS ? "bg-gold-soft font-semibold" : "bg-muted/50"}`}>{idx + 1}º {team}</li>
            ))}
          </ol>
        </details>
      )}
      {(c === "PAU" || c === "SA" || c === "SB") && leagueRows && (
        <section className="panel p-3"><h3 className="mb-2 uppercase">{c === "PAU" ? "Paulista A1 · Classificação" : "Classificação"}</h3><Table rows={leagueRows} marks={(i) => n(i, c === "PAU" ? view.participants.pau.length : 20)} /></section>
      )}
      {c === "PAU" && (
        <div className="grid gap-3 md:grid-cols-2">
          <section className="panel p-3">
            <h3 className="mb-2 uppercase">Paulista A2 · 16 Clubes (Sobem 2 para A1 · Caem 2 para A3)</h3>
            <Table rows={a2RowsFor("SP")} marks={(i) => i < 2 ? "text-gold-deep font-bold" : i >= 14 ? "text-destructive" : ""} />
          </section>
          <section className="panel p-3">
            <h3 className="mb-2 uppercase">Paulista A3 · 16 Clubes (Sobem 2 para A2 · Sem queda)</h3>
            <Table rows={spA3Rows} marks={(i) => i < 2 ? "text-gold-deep font-bold" : ""} />
          </section>
        </div>
      )}
      {groups && (
        <div className="grid gap-3 md:grid-cols-2">
          {Object.entries(groups).map(([g, rows]) => (
            <section key={g} className="panel p-3"><h3 className="mb-2 uppercase">{(c === "SC" && !legacySC) || c === "SD" ? "1ª Fase · " : ""}Grupo {g}</h3>
              <Table rows={rows} marks={(i) => (c === "SC" ? (i < 4 ? "text-gold-deep font-bold" : i >= 6 ? "text-destructive" : "") : c === "SD" ? (i < 2 ? "text-gold-deep font-bold" : "") : c === "LIB" ? (i < 2 ? "text-gold-deep font-bold" : i === 2 ? "text-muted-foreground font-bold" : "") : i === 0 ? "text-gold-deep font-bold" : "")} />
            </section>
          ))}
          {Object.keys(groups).length === 0 && <p className="text-sm text-muted-foreground">Grupos a definir.</p>}
        </div>
      )}
      {(c === "SC" && !legacySC) || c === "SD" ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Object.entries(scSecondGroups).map(([g, rows]) => (
            <section key={g} className="panel p-3"><h3 className="mb-2 uppercase">2ª Fase · Grupo {g}</h3><Table rows={rows} marks={(i) => c === "SD" ? (i === 0 ? "text-gold-deep font-bold" : i <= 2 ? "text-primary font-semibold" : "") : (i < 2 ? "text-gold-deep font-bold" : "")} /></section>
          ))}
          {Object.keys(scSecondGroups).length === 0 && <p className="text-sm text-muted-foreground">2ª Fase · Grupos a definir.</p>}
        </div>
      ) : null}
      {KO_STAGES[c]?.filter((st) => (c !== "SC" || legacySC || st !== "R16") && (c !== "CDB" || st !== "SEL" || view.season >= 2000)).map((st) => (
        <section key={st} className="panel p-3">
          <h3 className="mb-2 uppercase">{st === "SEL" && c === "SD" ? "Seletiva Série D (2ºs x 3ºs · Vencedores sobem à Série C)" : st === "SEL" && c === "CDB" ? "Seletiva Copa do Brasil (Datas 53 e 54)" : STAGE_NAMES[st]}</h3>
          <TieList ties={tiesOf(view.fixtures, c, st)} isShown={isShown} />
        </section>
      ))}
      {(c as string) === "EURO" && (
        <div className="space-y-4">
          <div className="panel flex flex-wrap gap-2 p-2">
            {(["UCL", "UEFA", "ITOTO"] as const).map((ec) => (
              <button key={ec} onClick={() => setEuroComp(ec)} aria-pressed={euroComp === ec} className={`btn py-1.5 text-xs ${euroComp === ec ? "btn-gold" : ""}`}>
                {ec === "UCL" ? "Copa dos Campeões" : ec === "UEFA" ? "Copa da UEFA" : "Taça Intertoto"}
              </button>
            ))}
          </div>
          {euroComp !== "ITOTO" && (
            <section className="panel p-3"><h3 className="mb-2 uppercase">{euroComp === "UCL" ? "Fase Preliminar I (Dia 4)" : "Fase Preliminar II (Dia 4)"}</h3><TieList ties={tiesOf(view.fixtures, euroComp as Comp, "PRE")} isShown={isShown} /></section>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {Object.entries(euroGroupTables(view, euroComp)).map(([g, rows]) => (
              <section key={g} className="panel p-3"><h3 className="mb-2 uppercase">Grupo {g}</h3>
                <Table rows={rows} marks={(i) => euroComp === "UCL" ? (i < 2 ? "text-gold-deep font-bold" : i === 2 ? "text-primary font-semibold" : "") : euroComp === "UEFA" ? (i === 0 ? "text-gold-deep font-bold" : i === 1 ? "text-primary font-semibold" : "") : (i === 0 ? "text-gold-deep font-bold" : "")} />
              </section>
            ))}
          </div>
          {(["QF", "SF", "F"] as const).map((st) => (
            <section key={st} className="panel p-3"><h3 className="mb-2 uppercase">{STAGE_NAMES[st]}</h3><TieList ties={tiesOf(view.fixtures, euroComp as Comp, st)} isShown={isShown} /></section>
          ))}
          <details className="panel p-3 text-xs">
            <summary className="cursor-pointer font-semibold uppercase text-gold-deep">Ranking Coeficiente UEFA (Blocos 1, 2 e 3)</summary>
            <ol className="mt-2 grid gap-1 sm:grid-cols-3">
              {fw.uefaRanking.map((code, idx) => (
                <li key={code} className="rounded bg-muted/50 px-2 py-1">{idx + 1}º {FOREIGN_LEAGUE_MAP[code]?.name ?? code} · <strong>Bloco {idx < 8 ? 1 : idx < 16 ? 2 : 3}</strong></li>
              ))}
            </ol>
          </details>
        </div>
      )}
      {(c as string) === "WORLD_L" && (() => {
        const spec = FOREIGN_LEAGUE_MAP[foreignCode] ?? ALL_FOREIGN_LEAGUES[0]!;
        const st = fw.leagues[spec.code]!;
        const rowsA = foreignLeagueTable(view, spec.code);
        const rowsB = st.tableB ?? st.divB.map((team) => ({ team, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }));
        return (
          <div className="space-y-4">
            <div className="panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <label className="flex items-center gap-2 font-semibold uppercase text-gold-deep">
                <span>País</span>
                <select className="field w-auto" value={spec.code} onChange={(e) => setForeignCode(e.target.value)}>
                  {ALL_FOREIGN_LEAGUES.map((l) => (
                    <option key={l.code} value={l.code}>{l.name} {l.detailed ? "(Dia a dia *)" : "(Resumo anual)"}</option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                {st.cupChamp && <span>🏆 Copa: {st.cupChamp}</span>}
                {st.recopaChamp && <span>🏅 Recopa: {st.recopaChamp}</span>}
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <section className="panel p-3"><h3 className="mb-2 uppercase">{spec.name} · 1ª Divisão (2 caem)</h3><Table rows={rowsA} marks={(i) => i === 0 ? "text-gold-deep font-bold" : i >= 14 ? "text-destructive" : ""} /></section>
              <section className="panel p-3"><h3 className="mb-2 uppercase">{spec.name} · 2ª Divisão (2 sobem)</h3><Table rows={rowsB} marks={(i) => i < 2 ? "text-gold-deep font-bold" : ""} /></section>
            </div>
            {spec.detailed && (
              <>
                {(["F1", "R16", "QF", "SF", "F"] as const).map((stCup) => (
                  <section key={stCup} className="panel p-3"><h3 className="mb-2 uppercase">Copa Nacional · {STAGE_NAMES[stCup]}</h3><TieList ties={tiesOf(view.fixtures, `FC_${spec.code}` as Comp, stCup)} isShown={isShown} /></section>
                ))}
                <section className="panel p-3"><h3 className="mb-2 uppercase">Recopa Nacional (Dia 53)</h3><TieList ties={tiesOf(view.fixtures, `FR_${spec.code}` as Comp, "F")} isShown={isShown} /></section>
              </>
            )}
          </div>
        );
      })()}
    </div>
  );
}
