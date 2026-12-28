import { useMemo, useState } from "react";
import { playerAge, table, type Fixture, type Sector, type Semester } from "@/sim/engine";
import { fetchOgolHtml, parseOgolClubHtml, sectorFromCmLines } from "@/sim/ogolParser";
import { useSim } from "@/sim/store";
import {
  athleteDisplayInfo, clubAllFixtures, clubLocationInfo, clubSemesterRoster, clubVersusStats,
  countryCode3, ensureWorldDb, extractOgolId, persistWorldDb, rosterGroupOf, sumulaForFixture,
  type RosterGroup, type WorldAthlete,
} from "@/sim/worldDb";

interface Props {
  club: string;
  initialYear?: number;
  initialSemester?: Semester;
  initialTab?: string;
  onClose: () => void;
  onOpenClub: (club: string, year?: number, semester?: Semester, subTab?: string) => void;
  onOpenAthlete: (athleteId: string, year?: number, semester?: Semester) => void;
  onOpenSumula?: (fixture: Fixture) => void;
}

const SECTORS: RosterGroup[] = ["G", "LD", "Z", "LE", "V", "MC", "M", "A"];
const SECTOR_NAMES: Record<RosterGroup, string> = {
  G: "Goleiros (G)",
  LD: "Laterais-Direitos (LD)",
  Z: "Zagueiros (Z)",
  LE: "Laterais-Esquerdos (LE)",
  V: "Volantes (V)",
  MC: "Meio-Campistas Centrais (MC)",
  M: "Meias (M)",
  A: "Atacantes (A)",
};

export function ClubModal({ club, initialYear, initialSemester, initialTab, onClose, onOpenClub, onOpenAthlete, onOpenSumula }: Props) {
  const { s, update } = useSim();
  const wdb = ensureWorldDb(s);
  const loc = useMemo(() => clubLocationInfo(club, s), [club, s.season]);

  const years = useMemo(() => {
    const set = new Set<number>([s.season, ...s.history.map((h) => h.season)]);
    for (let y = 2000; y <= 2030; y++) set.add(y);
    return [...set].sort((a, b) => a - b);
  }, [s.season, s.history]);

  const [year, setYear] = useState<number>(initialYear ?? s.season);
  const [semester, setSemester] = useState<Semester>(initialSemester ?? (s.revealed >= 27 ? 2 : 1));
  const [tab, setTab] = useState<string>(initialTab ?? "ELENCO");

  const [ogolClubUrl, setOgolClubUrl] = useState("");
  const [loadingOgol, setLoadingOgol] = useState(false);
  const [ogolMsg, setOgolMsg] = useState("");
  const [unmatchedClub, setUnmatchedClub] = useState("");

  const [filterText, setFilterText] = useState("");
  const [sortCol, setSortCol] = useState<"number" | "name70s" | "name00s" | "age" | "pos" | "country">("number");
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [statsScope, setStatsScope] = useState<"SEM" | "ALL">("SEM");
  const [gameYearFilter, setGameYearFilter] = useState<string>("ALL");
  const [gameOppFilter, setGameOppFilter] = useState("");
  const [gameCompFilter, setGameCompFilter] = useState("ALL");

  const allFx = useMemo(() => clubAllFixtures(s, club), [s, club]);
  const semFx = useMemo(() => {
    const src = year === s.season ? s.fixtures : (s.history.find((h) => h.season === year)?.fixtures ?? []);
    return src.filter((f) => f.played && !f.skipped && (f.home === club || f.away === club) && (semester === 1 ? f.date <= 27 : f.date >= 28));
  }, [s, club, year, semester]);

  const semSummary = useMemo(() => {
    const row = table([club], semFx)[0]!;
    const mainComp = semFx[0]?.comp ?? "";
    return { ...row, sg: row.gp - row.gc, mainComp };
  }, [club, semFx]);

  const { roster, loanedOut, transfers } = useMemo(
    () => clubSemesterRoster(s, club, year, semester),
    [s, club, year, semester],
  );

  const handleImportClubOgol = async () => {
    if (!ogolClubUrl.trim()) return;
    setLoadingOgol(true);
    setOgolMsg("");
    setUnmatchedClub("");
    try {
      const html = await fetchOgolHtml(ogolClubUrl);
      const parsed = parseOgolClubHtml(s, html, year, true);
      if (!parsed.matchedClub && parsed.unmatchedClub) setUnmatchedClub(parsed.unmatchedClub);
      if (!parsed.players.length) {
        setOgolMsg("Nenhum atleta encontrado nesta URL do Ogol.");
        return;
      }
      update((d) => {
        const db = ensureWorldDb(d);
        for (const p of parsed.players) {
          const oid = extractOgolId(p.ogolUrl);
          let ath = (oid ? db.athletes.find((a) => a.ogolId === oid || db.ogolAthleteMap[oid] === a.id) : undefined)
            ?? db.athletes.find((a) => a.name70s.toLowerCase() === p.name.toLowerCase() || a.name00s.toLowerCase() === p.name.toLowerCase());
          if (!ath) {
            ath = {
              id: crypto.randomUUID(),
              ...(oid ? { ogolId: oid } : {}),
              name70s: p.name,
              name00s: "",
              number: p.number,
              birthYear: p.birthYear,
              country: p.country,
              sector: sectorFromCmLines(p.cmLines),
              cmLines: p.cmLines,
              cmSides: p.cmSides,
              cmPosText: p.cmPosText,
              ...(p.ogolUrl ? { ogolUrl: p.ogolUrl } : {}),
              career: [],
            };
            db.athletes.push(ath);
          } else {
            if (oid && !ath.ogolId) ath.ogolId = oid;
          }
          if (oid) db.ogolAthleteMap[oid] = ath.id;
          const idx = ath.career.findIndex((c) => c.year === year && c.semester === semester);
          if (idx >= 0 && ath.career[idx]!.club !== club) continue;
          const prevClubSlot = [...ath.career]
            .filter((c) => c.club === club && (c.year < year || (c.year === year && c.semester < semester)))
            .sort((a, b) => b.year - a.year || b.semester - a.semester)[0];
          const keptNumber = idx >= 0
            ? (ath.career[idx]!.number ?? 0)
            : prevClubSlot
              ? (prevClubSlot.number ?? 0)
              : 0;
          const slot = { year, semester, club, number: keptNumber, paralelo70s: ath.name70s, paralelo00s: ath.name00s, origin: p.isLoaned ? ("emp." as const) : ("" as const), j: 0, g: 0 };
          if (idx >= 0) ath.career[idx] = { ...ath.career[idx]!, ...slot };
          else ath.career.push(slot);
        }
        persistWorldDb(db);
      });
      setOgolMsg(`${parsed.players.length} atletas importados para ${club} (${year}/${semester}º sem.).`);
    } catch (e) {
      setOgolMsg(e instanceof Error ? e.message : "Erro ao importar elenco do Ogol.");
    } finally {
      setLoadingOgol(false);
    }
  };

  const toggleSort = (col: typeof sortCol) => {
    if (sortCol === col) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortCol(col); setSortDir(1); }
  };

  const filteredRoster = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return roster
      .filter((item) => {
        if (!q) return true;
        const n70 = (item.slot.paralelo70s ?? item.athlete.name70s).toLowerCase();
        const n00 = (item.slot.paralelo00s ?? item.athlete.name00s).toLowerCase();
        return n70.includes(q) || n00.includes(q) || item.athlete.country.toLowerCase().includes(q) || item.athlete.cmPosText.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const ageA = playerAge(a.athlete.birthYear, year, semester);
        const ageB = playerAge(b.athlete.birthYear, year, semester);
        if (sortCol === "number") return ((a.slot.number ?? a.athlete.number) - (b.slot.number ?? b.athlete.number)) * sortDir;
        if (sortCol === "age") return (ageA - ageB) * sortDir;
        if (sortCol === "name70s") return (a.slot.paralelo70s ?? a.athlete.name70s).localeCompare(b.slot.paralelo70s ?? b.athlete.name70s) * sortDir;
        if (sortCol === "name00s") return (a.slot.paralelo00s ?? a.athlete.name00s).localeCompare(b.slot.paralelo00s ?? b.athlete.name00s) * sortDir;
        if (sortCol === "pos") return a.athlete.cmPosText.localeCompare(b.athlete.cmPosText) * sortDir;
        return a.athlete.country.localeCompare(b.athlete.country) * sortDir;
      });
  }, [roster, filterText, sortCol, sortDir, year, semester]);

  const records = useMemo(() => {
    const datedFx = [
      ...s.history.flatMap((h) => h.fixtures.filter((f) => f.played && !f.skipped && (f.home === club || f.away === club)).map((f) => ({ f, yr: h.season }))),
      ...s.fixtures.filter((f) => f.played && !f.skipped && (f.home === club || f.away === club)).map((f) => ({ f, yr: s.season })),
    ].sort((a, b) => a.yr - b.yr || a.f.date - b.f.date);

    const fmtD = (d: number, yr: number) => `Dia ${String(d).padStart(2, "0")}/${yr}`;
    let bestWin = { diff: -1, text: "—" }, worstLoss = { diff: -1, text: "—" };
    const mkSeq = () => ({ cur: 0, curStart: "", max: 0, start: "", end: "" });
    const unbeaten = mkSeq(), win = mkSeq(), noWin = mkSeq(), loss = mkSeq();

    const bump = (seq: ReturnType<typeof mkSeq>, label: string) => {
      if (seq.cur === 0) seq.curStart = label;
      seq.cur++;
      if (seq.cur > seq.max) { seq.max = seq.cur; seq.start = seq.curStart; seq.end = label; }
    };
    const reset = (seq: ReturnType<typeof mkSeq>) => { seq.cur = 0; seq.curStart = ""; };

    for (const { f, yr } of datedFx) {
      const isH = f.home === club;
      const gf = (isH ? f.hg : f.ag) ?? 0, ga = (isH ? f.ag : f.hg) ?? 0;
      const opp = isH ? f.away : f.home;
      const lbl = fmtD(f.date, yr);
      if (gf > ga) {
        bump(win, lbl); bump(unbeaten, lbl); reset(noWin); reset(loss);
        if (gf - ga > bestWin.diff) bestWin = { diff: gf - ga, text: `${club} ${gf} x ${ga} ${opp} (${f.comp} · ${lbl})` };
      } else if (gf < ga) {
        bump(loss, lbl); bump(noWin, lbl); reset(win); reset(unbeaten);
        if (ga - gf > worstLoss.diff) worstLoss = { diff: ga - gf, text: `${club} ${gf} x ${ga} ${opp} (${f.comp} · ${lbl})` };
      } else {
        bump(unbeaten, lbl); bump(noWin, lbl); reset(win); reset(loss);
      }
    }
    const fmtSeq = (sq: ReturnType<typeof mkSeq>) => sq.max > 0 ? `${sq.max} jogos (De ${sq.start} a ${sq.end})` : "0 jogos";
    return {
      bestWin: bestWin.text, worstLoss: worstLoss.text,
      maxUnbeaten: fmtSeq(unbeaten), maxWin: fmtSeq(win), maxNoWin: fmtSeq(noWin), maxLoss: fmtSeq(loss),
    };
  }, [s.history, s.fixtures, s.season, club]);

  const versus = useMemo(() => clubVersusStats(s, club), [s, club]);
  const titles = useMemo(() => {
    const out: Array<{ season: number; comp: string }> = [];
    for (const [yr, map] of Object.entries(s.champions)) {
      for (const [comp, winner] of Object.entries(map ?? {})) if (winner === club) out.push({ season: Number(yr), comp });
    }
    return out.sort((a, b) => b.season - a.season);
  }, [s.champions, club]);

  const athleteStats = useMemo(() => {
    const targetFx = statsScope === "SEM" ? semFx : allFx;
    const map = new Map<string, { id: string; name: string; j: number; tit: number; res: number; g: number; ca: number; cv: number }>();
    for (const f of targetFx) {
      const sm = sumulaForFixture(s, f.id);
      if (!sm) continue;
      for (const pid of sm.starters ?? []) {
        const ath = wdb.athletes.find((a) => a.id === pid);
        const disp = ath ? athleteDisplayInfo(ath) : { label: pid, isPending: false, isLoaned: false };
        const row = map.get(pid) ?? { id: pid, name: disp.label, isPending: disp.isPending, j: 0, tit: 0, res: 0, g: 0, ca: 0, cv: 0 };
        row.j++; row.tit++; row.g += sm.goals?.[pid] ?? 0;
        if (sm.yellows?.includes(pid)) row.ca++;
        if (sm.reds?.includes(pid)) row.cv++;
        map.set(pid, row);
      }
      for (const pid of sm.subs ?? []) {
        const ath = wdb.athletes.find((a) => a.id === pid);
        const disp = ath ? athleteDisplayInfo(ath) : { label: pid, isPending: false, isLoaned: false };
        const row = map.get(pid) ?? { id: pid, name: disp.label, isPending: disp.isPending, j: 0, tit: 0, res: 0, g: 0, ca: 0, cv: 0 };
        row.j++; row.res++; row.g += sm.goals?.[pid] ?? 0;
        if (sm.yellows?.includes(pid)) row.ca++;
        if (sm.reds?.includes(pid)) row.cv++;
        map.set(pid, row);
      }
    }
    return [...map.values()].sort((a, b) => b.j - a.j || b.g - a.g);
  }, [s, wdb.athletes, statsScope, semFx, allFx]);

  const filteredGames = useMemo(() => {
    const list = gameYearFilter === "ALL" ? allFx : (Number(gameYearFilter) === s.season ? s.fixtures : (s.history.find((h) => h.season === Number(gameYearFilter))?.fixtures ?? [])).filter((f) => f.played && !f.skipped && (f.home === club || f.away === club));
    return list.filter((f) => {
      if (gameCompFilter !== "ALL" && f.comp !== gameCompFilter) return false;
      if (gameOppFilter.trim()) {
        const opp = f.home === club ? f.away : f.home;
        if (!opp.toLowerCase().includes(gameOppFilter.trim().toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => b.date - a.date);
  }, [allFx, s, club, gameYearFilter, gameOppFilter, gameCompFilter]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" onClick={onClose}>
      <div className="panel max-h-[92vh] w-full max-w-5xl overflow-y-auto p-4 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="text-xl font-bold uppercase text-gold-deep">{club}</h2>
            <p className="text-xs text-muted-foreground">País: <strong>{loc.country}</strong> · Estado: <strong>{loc.state}</strong></p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select className="field w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <select className="field w-auto" value={semester} onChange={(e) => setSemester(Number(e.target.value) as Semester)}>
              <option value={1}>1º Semestre</option><option value={2}>2º Semestre</option>
            </select>
            <button onClick={onClose} className="btn py-1">Fechar</button>
          </div>
        </div>

        <div className="rounded border border-border bg-muted/30 p-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold uppercase text-gold-deep">Resumo {year} · {semester}º Semestre {semSummary.mainComp ? `(${semSummary.mainComp})` : ""}</span>
          <div className="flex flex-wrap gap-3 font-semibold">
            <span>PG: {semSummary.pts}</span><span>J: {semSummary.j}</span><span>V: {semSummary.v}</span><span>E: {semSummary.e}</span><span>D: {semSummary.d}</span><span>GP: {semSummary.gp}</span><span>GC: {semSummary.gc}</span><span>SG: {semSummary.sg}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
          {([["ELENCO", "Elenco & Transferências"], ["STATS", "Estatísticas Atletas"], ["RECORDES", "Recordes & Campanhas"], ["VERSUS", "Versus"], ["TITULOS", "Títulos"], ["JOGOS", "Jogos Feitos"]] as const).map(([k, lbl]) => (
            <button key={k} onClick={() => setTab(k)} className={`btn py-1 text-xs ${tab === k ? "btn-gold" : ""}`}>{lbl}</button>
          ))}
        </div>

        {tab === "ELENCO" && (
          <div className="space-y-4">
            <div className="rounded border border-border bg-muted/20 p-2.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold uppercase text-gold-deep">Importar Elenco via Link do Ogol (70s → idade +30)</span>
                <button onClick={() => onOpenAthlete(crypto.randomUUID(), year, semester)} className="btn py-1 text-xs">+ Novo Atleta Manual</button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input className="field flex-1" placeholder="Cole o link do Ogol ou use o botão Favorito 'Enviar p/ Simulador'" value={ogolClubUrl} onChange={(e) => setOgolClubUrl(e.target.value)} />
                <button onClick={handleImportClubOgol} disabled={loadingOgol} className="btn btn-gold text-xs">{loadingOgol ? "Lendo Ogol…" : "Importar Elenco"}</button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const clip = await navigator.clipboard.readText();
                      if (clip) { setOgolClubUrl(clip); }
                    } catch { setOgolMsg("Clique no campo e aperte Ctrl+V."); }
                  }}
                  className="btn text-xs"
                >
                  Ler Aba Ogol
                </button>
              </div>
              {ogolMsg && <p className="font-semibold text-primary">{ogolMsg}</p>}
              {unmatchedClub && <p className="font-semibold text-amber-300">⚠ Nome no Ogol "{unmatchedClub}" vinculado a "{club}". Salve no De-Para se desejar.</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input className="field w-64" placeholder="Filtrar atleta, país ou posição..." value={filterText} onChange={(e) => setFilterText(e.target.value)} />
              <span className="text-muted-foreground">Legenda: <span className="text-red-500 font-bold">Vermelho</span> = paralelo pendente · <span className="font-bold">Branco</span> = completo · <span className="text-blue-400 font-bold">Azul</span> = emprestado</span>
            </div>

            {SECTORS.map((sec) => {
              const rows = filteredRoster.filter((r) => rosterGroupOf(r.athlete) === sec);
              if (!rows.length) return null;
              return (
                <section key={sec} className="space-y-1">
                  <h4 className="text-xs font-bold uppercase text-gold-deep">{SECTOR_NAMES[sec]}</h4>
                  <div>
                    <table className="w-full table-fixed text-xs">
                      <thead>
                        <tr className="border-b border-border text-left text-muted-foreground">
                          <th className="w-12 p-1 cursor-pointer" onClick={() => toggleSort("number")}>Nº</th>
                          <th className="w-[22%] p-1 cursor-pointer" onClick={() => toggleSort("name70s")}>Nome 70s</th>
                          <th className="w-[22%] p-1 cursor-pointer" onClick={() => toggleSort("name00s")}>Nome 00s</th>
                          <th className="w-11 p-1 cursor-pointer" onClick={() => toggleSort("age")}>Idade</th>
                          <th className="w-20 p-1 cursor-pointer" onClick={() => toggleSort("pos")}>Posição</th>
                          <th className="w-12 p-1 cursor-pointer" onClick={() => toggleSort("country")}>País</th>
                          <th className="p-1">Origem</th>
                          <th className="w-12 p-1 text-center">Excluir</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(({ athlete, slot, isLoanedIn, missingParallel, signedFrom, isLoanReturn }) => {
                          const n70 = slot.paralelo70s ?? athlete.name70s;
                          const n00 = slot.paralelo00s ?? athlete.name00s;
                          const shirtNum = slot.number ?? athlete.number;
                          const name70Color = missingParallel ? "text-red-500 font-bold" : "text-foreground font-semibold";
                          const name00Color = isLoanedIn ? "text-blue-400 font-bold" : "text-foreground";
                          return (
                            <tr key={athlete.id} className="border-b border-border/40 hover:bg-muted/30">
                              <td className="p-1 font-mono">
                                <input
                                  type="number"
                                  min={0}
                                  max={99}
                                  placeholder="—"
                                  className="field w-10 py-0.5 px-1 text-center font-mono text-[11px]"
                                  value={shirtNum > 0 ? shirtNum : ""}
                                  onChange={(e) => {
                                    const nextNum = Math.max(0, Number(e.target.value) || 0);
                                    update((d) => {
                                      const db = ensureWorldDb(d);
                                      const targetAth = db.athletes.find((a) => a.id === athlete.id);
                                      if (!targetAth) return;
                                      const exactIdx = targetAth.career.findIndex((c) => c.year === year && c.semester === semester);
                                      if (exactIdx >= 0) {
                                        targetAth.career[exactIdx] = { ...targetAth.career[exactIdx]!, number: nextNum };
                                      } else {
                                        targetAth.career.push({ ...slot, year, semester, number: nextNum });
                                        targetAth.career.sort((a, b) => b.year - a.year || b.semester - a.semester);
                                      }
                                      persistWorldDb(db);
                                    });
                                  }}
                                />
                              </td>
                              <td className="p-1 truncate"><button onClick={() => onOpenAthlete(athlete.id, year, semester)} className={`underline-offset-2 hover:underline text-left truncate max-w-full ${name70Color}`}>{n70 || "—"}</button></td>
                              <td className="p-1 truncate"><button onClick={() => onOpenAthlete(athlete.id, year, semester)} className={`hover:underline text-left truncate max-w-full ${name00Color}`}>{n00 || "—"}</button></td>
                              <td className="p-1">{playerAge(athlete.birthYear, year, semester)}</td>
                              <td className="p-1 font-mono truncate">{athlete.cmPosText}</td>
                              <td className="p-1 font-mono">{countryCode3(athlete.country)}</td>
                              <td className="p-1">
                                {slot.origin === "Base" ? (
                                  <span className="font-semibold text-emerald-400">Base</span>
                                ) : slot.origin === "emp." ? (
                                  <>emp.{slot.parentClub && <> (<button onClick={() => onOpenClub(slot.parentClub!, year, semester)} className="text-primary underline">{slot.parentClub}</button>)</>}</>
                                ) : signedFrom ? (
                                  <>
                                    <button onClick={() => onOpenClub(signedFrom, year, semester)} className="text-primary hover:underline">{signedFrom}</button>
                                    {(isLoanReturn || slot.origin === "VE") && <span className="ml-1 font-semibold">VE</span>}
                                  </>
                                ) : (
                                  slot.origin || "—"
                                )}
                              </td>
                              <td className="p-1 text-center">
                                <button
                                  type="button"
                                  title="Remover jogador deste elenco"
                                  onClick={() => {
                                    update((d) => {
                                      const db = ensureWorldDb(d);
                                      const targetAth = db.athletes.find((a) => a.id === athlete.id);
                                      if (targetAth) {
                                        targetAth.career = targetAth.career.filter((c) => !(c.year === year && c.semester === semester && c.club === club));
                                        if (targetAth.career.length === 0) {
                                          db.athletes = db.athletes.filter((a) => a.id !== athlete.id);
                                        }
                                        persistWorldDb(db);
                                      }
                                    });
                                  }}
                                  className="rounded bg-destructive/15 px-1.5 py-0.5 text-destructive font-bold hover:bg-destructive/30"
                                >
                                  ✕
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              );
            })}
            {loanedOut.length > 0 && (
              <section className="space-y-1">
                <h4 className="text-xs font-bold uppercase text-blue-400">Cessão (Emprestados para outros clubes)</h4>
                <table className="w-full text-xs">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-1">Atleta</th><th className="p-1">Posição</th><th className="p-1">Clube Destino</th></tr></thead>
                  <tbody>
                    {loanedOut.map(({ athlete, slot }) => {
                      const disp = athleteDisplayInfo(athlete, slot);
                      const n70 = (slot.paralelo70s ?? athlete.name70s).trim();
                      const n00 = (slot.paralelo00s ?? athlete.name00s).trim();
                      return (
                        <tr key={athlete.id} className="border-b border-border/40">
                          <td className="p-1">
                            <button onClick={() => onOpenAthlete(athlete.id, year, semester)} className="font-bold hover:underline text-left">
                              <span className={disp.isPending ? "text-red-500" : "text-foreground"}>{n70 || "—"}</span>
                              {n00 && <span className="text-blue-400"> ({n00})</span>}
                            </button>
                          </td>
                          <td className="p-1 font-mono">{athlete.cmPosText}</td>
                          <td className="p-1"><button onClick={() => onOpenClub(slot.club, year, semester)} className="text-gold-deep underline">{slot.club}</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            )}

            <section className="grid gap-3 md:grid-cols-2">
              {(["in", "out"] as const).map((dir) => (
                <div key={dir} className="rounded border border-border p-2.5">
                  <h4 className="mb-1.5 text-xs font-bold uppercase text-gold-deep">{dir === "in" ? "Entradas no Semestre" : "Saídas no Semestre"}</h4>
                  <table className="w-full text-xs">
                    <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-1">Atleta</th><th className="p-1">Pos</th><th className="p-1">{dir === "in" ? "Origem" : "Destino"}</th><th className="p-1">Tipo</th></tr></thead>
                    <tbody>
                      {transfers.filter((t) => t.direction === dir).map((tr, i) => {
                        const isPending = !tr.name00s;
                        const label = tr.name00s || tr.name70s;
                        return (
                          <tr key={`${tr.athleteId}-${i}`} className="border-b border-border/40">
                            <td className="p-1"><button onClick={() => onOpenAthlete(tr.athleteId, year, semester)} className={`hover:underline text-left ${isPending ? "text-red-500 font-bold" : "font-semibold"}`}>{label}</button></td>
                            <td className="p-1 font-mono">{tr.position}</td>
                            <td className="p-1">
                              {tr.otherClub === "Aposentadoria" || tr.otherClub === "Base" || tr.otherClub === "Base / Livre" || tr.otherClub === "(Sem Clube)" ? (
                                <span className="text-muted-foreground font-semibold">{tr.otherClub}</span>
                              ) : (
                                <button onClick={() => onOpenClub(tr.otherClub, year, semester)} className="text-primary hover:underline">{tr.otherClub}</button>
                              )}
                            </td>
                            <td className="p-1">{tr.kind}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))}
            </section>
          </div>
        )}

        {tab === "STATS" && (
          <div className="space-y-2 text-xs">
            <div className="flex gap-2">
              <button onClick={() => setStatsScope("SEM")} className={`btn py-1 ${statsScope === "SEM" ? "btn-gold" : ""}`}>Semestre ({year}/{semester}º)</button>
              <button onClick={() => setStatsScope("ALL")} className={`btn py-1 ${statsScope === "ALL" ? "btn-gold" : ""}`}>Histórico Acumulado</button>
            </div>
            <table className="w-full">
              <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-1">Atleta</th><th className="p-1">J</th><th className="p-1">T</th><th className="p-1">R</th><th className="p-1">G</th><th className="p-1">CA</th><th className="p-1">CV</th></tr></thead>
              <tbody>
                {athleteStats.map((st) => (
                  <tr key={st.id} className="border-b border-border/40">
                    <td className="p-1"><button onClick={() => onOpenAthlete(st.id, year, semester)} className="font-semibold hover:underline">{st.name}</button></td>
                    <td className="p-1">{st.j}</td><td className="p-1">{st.tit}</td><td className="p-1">{st.res}</td><td className="p-1 font-bold">{st.g}</td><td className="p-1">{st.ca}</td><td className="p-1">{st.cv}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "RECORDES" && (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded border border-border p-3 space-y-1.5">
              <h4 className="font-bold uppercase text-gold-deep">Recordes de Placar</h4>
              <p><strong>Maior Vitória:</strong> {records.bestWin}</p>
              <p><strong>Maior Derrota:</strong> {records.worstLoss}</p>
            </div>
            <div className="rounded border border-border p-3 space-y-1.5">
              <h4 className="font-bold uppercase text-gold-deep">Sequências Históricas</h4>
              <p><strong>Maior sequência invicta:</strong> {records.maxUnbeaten}</p>
              <p><strong>Maior sequência de vitórias:</strong> {records.maxWin}</p>
              <p><strong>Maior sequência sem vencer:</strong> {records.maxNoWin}</p>
              <p><strong>Maior sequência de derrotas:</strong> {records.maxLoss}</p>
            </div>
          </div>
        )}

        {tab === "VERSUS" && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full">
              <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-1">Adversário</th><th className="p-1">J</th><th className="p-1">V</th><th className="p-1">E</th><th className="p-1">D</th><th className="p-1">GP</th><th className="p-1">GC</th><th className="p-1">Artilheiro no Confronto</th></tr></thead>
              <tbody>
                {versus.map((v) => {
                  const topScorerEntry = Object.entries(v.goalsByPlayer).sort((a, b) => b[1] - a[1]).at(0);
                  const topScorerName = topScorerEntry ? `${wdb.athletes.find((a) => a.id === topScorerEntry[0])?.name70s || topScorerEntry[0]} (${topScorerEntry[1]})` : "—";
                  return (
                    <tr key={v.opp} className="border-b border-border/40">
                      <td className="p-1"><button onClick={() => onOpenClub(v.opp, year, semester)} className="font-semibold hover:underline text-left">{v.opp}</button></td>
                      <td className="p-1">{v.j}</td><td className="p-1">{v.v}</td><td className="p-1">{v.e}</td><td className="p-1">{v.d}</td><td className="p-1">{v.gp}</td><td className="p-1">{v.gc}</td><td className="p-1">{topScorerName}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === "TITULOS" && (
          <div className="text-xs">
            {titles.length === 0 ? <p className="text-muted-foreground">Nenhum título registrado para {club}.</p> : (
              <ul className="grid gap-2 sm:grid-cols-2">{titles.map((t, i) => <li key={i} className="rounded border border-border p-2 font-semibold">🏆 {t.comp} · {t.season}</li>)}</ul>
            )}
          </div>
        )}

        {tab === "JOGOS" && (
          <div className="space-y-2 text-xs">
            <div className="flex flex-wrap gap-2">
              <select className="field w-auto" value={gameYearFilter} onChange={(e) => setGameYearFilter(e.target.value)}><option value="ALL">Todos os anos</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
              <input className="field w-48" placeholder="Filtrar adversário..." value={gameOppFilter} onChange={(e) => setGameOppFilter(e.target.value)} />
              <select className="field w-auto" value={gameCompFilter} onChange={(e) => setGameCompFilter(e.target.value)}><option value="ALL">Todas competições</option>{[...new Set(allFx.map((f) => f.comp))].map((c) => <option key={c} value={c}>{c}</option>)}</select>
            </div>
            <div className="space-y-1">
              {filteredGames.map((f) => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-border/50 px-2.5 py-1.5">
                  <span className="text-muted-foreground">D{f.date} · {f.comp}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => onOpenClub(f.home, year, semester)} className="font-semibold hover:underline">{f.home}</button>
                    <span className="font-bold">{f.hg} x {f.ag}</span>
                    <button onClick={() => onOpenClub(f.away, year, semester)} className="font-semibold hover:underline">{f.away}</button>
                  </div>
                  {onOpenSumula && <button onClick={() => onOpenSumula(f)} className="btn py-0.5 text-[11px]">Súmula</button>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
