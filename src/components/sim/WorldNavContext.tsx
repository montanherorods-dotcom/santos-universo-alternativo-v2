import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { playerAge, type Fixture, type Semester, type Sumula } from "@/sim/engine";
import { useSim } from "@/sim/store";
import { allKnownClubs, clubDivisionInState, clubLocationInfo, countryCode3, ensureWorldDb, extractOgolId, persistWorldDb, saveGlobalSumula, sumulaForFixture } from "@/sim/worldDb";
import { AthleteModal } from "./AthleteModal";
import { ClubModal } from "./ClubModal";

interface WorldNavCtx {
  openClub: (club: string, year?: number, semester?: Semester, subTab?: string) => void;
  openAthlete: (athleteId: string, year?: number, semester?: Semester) => void;
  openGlobalSumula: (fixture: Fixture) => void;
  openDirectory: () => void;
}

const Ctx = createContext<WorldNavCtx | null>(null);

export function WorldNavProvider({ children }: { children: ReactNode }) {
  const { s, update } = useSim();
  const [clubModal, setClubModal] = useState<{ club: string; year?: number; semester?: Semester; tab?: string } | null>(null);
  const [athleteModal, setAthleteModal] = useState<{ id: string; year?: number; semester?: Semester } | null>(null);
  const [sumulaFixture, setSumulaFixture] = useState<Fixture | null>(null);
  const [dirOpen, setDirOpen] = useState(false);
  const [dirTab, setDirTab] = useState<"CLUBES" | "ATLETAS">("ATLETAS");
  const [dirQuery, setDirQuery] = useState("");
  const [clubCountryFilter, setClubCountryFilter] = useState("ALL");
  const [clubStateFilter, setClubStateFilter] = useState("ALL");
  const [clubDivFilter, setClubDivFilter] = useState("ALL");
  const [athScope, setAthScope] = useState<"ALL" | "SEM">("ALL");
  const [athYear, setAthYear] = useState<number>(s.season);
  const [athSem, setAthSem] = useState<Semester>(s.revealed >= 27 ? 2 : 1);
  const [colFilter, setColFilter] = useState({ n70: "", n00: "", birth: "", pos: "", country: "", club: "", ogolId: "", status: "ALL" });
  const [athSort, setAthSort] = useState<{ col: "number" | "name70s" | "name00s" | "age" | "pos" | "country" | "club" | "ogolId"; dir: 1 | -1 }>({ col: "name70s", dir: 1 });

  const openClub = (club: string, year?: number, semester?: Semester, tab?: string) => {
    setDirOpen(false);
    setClubModal({ club, year, semester, tab });
  };
  const openAthlete = (id: string, year?: number, semester?: Semester) => {
    setDirOpen(false);
    setAthleteModal({ id, year, semester });
  };
  const openGlobalSumula = (fixture: Fixture) => setSumulaFixture(fixture);
  const openDirectory = () => setDirOpen(true);
  const knownClubs = useMemo(() => allKnownClubs(s), [s.season, s.participants.sa.length, s.participants.sb.length]);
  const knownClubsSet = useMemo(() => new Set(knownClubs), [knownClubs]);

  const handleGlobalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("input, select, a, textarea, [role='dialog']")) return;
    const btn = target.closest("button");
    const rawText = target.textContent ?? "";
    const text = rawText.replace(/^\d+º\s*/, "").trim();
    if (!text || text.length < 3 || text.length > 36) return;
    if (knownClubsSet.has(text)) {
      if (btn) e.stopPropagation();
      openClub(text);
    }
  };

  return (
    <Ctx.Provider value={{ openClub, openAthlete, openGlobalSumula, openDirectory }}>
      <div onClick={handleGlobalClick}>{children}</div>

      {dirOpen && (() => {
        const wdb = ensureWorldDb(s);
        const toggleAthSort = (col: typeof athSort.col) =>
          setAthSort((p) => (p.col === col ? { col, dir: p.dir === 1 ? -1 : 1 } : { col, dir: 1 }));

        const dirYears = Array.from({ length: 31 }, (_, i) => 2000 + i);

        const slotForScope = (a: typeof wdb.athletes[number]) => {
          const exact = a.career.find((c) => c.year === athYear && c.semester === athSem);
          if (exact) return exact;
          const prior = [...a.career]
            .filter((c) => c.year < athYear || (c.year === athYear && c.semester < athSem))
            .sort((x, y) => y.year - x.year || y.semester - x.semester)[0];
          if (!prior || !a.career.some((c) => c.year >= athYear)) return undefined;
          return prior;
        };

        const athleteRows = wdb.athletes
          .map((a) => {
            const semSlot = athScope === "SEM" ? slotForScope(a) : undefined;
            if (athScope === "SEM" && !semSlot) return null;
            const n70 = (semSlot?.paralelo70s ?? a.name70s) || "";
            const n00 = (semSlot?.paralelo00s ?? a.name00s) || "";
            const age = playerAge(a.birthYear, athYear, athSem);
            const shirtNum = semSlot?.number ?? a.number ?? 0;
            const clubName = semSlot?.club || "(Sem Clube)";
            const isLoaned = semSlot?.origin === "emp.";
            const isPending = !n00.trim();
            const countryIso3 = countryCode3(a.country);
            const ogolId = a.ogolId || extractOgolId(a.ogolUrl) || "—";
            return { a, n70, n00, age, shirtNum, clubName, isLoaned, isPending, countryIso3, ogolId };
          })
          .filter((r): r is NonNullable<typeof r> => Boolean(r))
          .filter((r) => {
            if (colFilter.n70 && !r.n70.toLowerCase().includes(colFilter.n70.toLowerCase())) return false;
            if (colFilter.n00 && !r.n00.toLowerCase().includes(colFilter.n00.toLowerCase())) return false;
            if (athScope === "ALL" && colFilter.birth && !String(r.a.birthYear).includes(colFilter.birth.trim())) return false;
            if (colFilter.pos && !r.a.cmPosText.toLowerCase().includes(colFilter.pos.toLowerCase())) return false;
            if (colFilter.country && !r.countryIso3.toLowerCase().includes(colFilter.country.toLowerCase()) && !r.a.country.toLowerCase().includes(colFilter.country.toLowerCase())) return false;
            if (athScope === "SEM" && colFilter.club && !r.clubName.toLowerCase().includes(colFilter.club.toLowerCase())) return false;
            if (athScope === "ALL" && colFilter.ogolId && !r.ogolId.includes(colFilter.ogolId.trim())) return false;
            if (colFilter.status === "PENDENTE" && !r.isPending) return false;
            if (colFilter.status === "COMPLETO" && r.isPending) return false;
            return true;
          })
          .sort((x, y) => {
            const d = athSort.dir;
            if (athSort.col === "number") return (x.shirtNum - y.shirtNum) * d;
            if (athSort.col === "age") return (athScope === "SEM" ? x.age - y.age : x.a.birthYear - y.a.birthYear) * d;
            if (athSort.col === "name70s") return x.n70.localeCompare(y.n70, "pt-BR") * d;
            if (athSort.col === "name00s") return x.n00.localeCompare(y.n00, "pt-BR") * d;
            if (athSort.col === "pos") return x.a.cmPosText.localeCompare(y.a.cmPosText, "pt-BR") * d;
            if (athSort.col === "country") return x.countryIso3.localeCompare(y.countryIso3, "pt-BR") * d;
            if (athSort.col === "ogolId") return x.ogolId.localeCompare(y.ogolId, "pt-BR") * d;
            return x.clubName.localeCompare(y.clubName, "pt-BR") * d;
          });

        const enrichedClubs = knownClubs.map((c) => {
          const loc = clubLocationInfo(c, s);
          const div = clubDivisionInState(s, c);
          return { name: c, country: loc.country, state: loc.state, division: div };
        });
        const clubCountries = [...new Set(enrichedClubs.map((x) => x.country))].sort();
        const clubStates = [...new Set(enrichedClubs.filter((x) => clubCountryFilter === "ALL" || x.country === clubCountryFilter).map((x) => x.state))].sort();
        const clubDivisions = [...new Set(enrichedClubs.map((x) => x.division))].sort();
        const filteredClubs = enrichedClubs.filter((x) => {
          if (dirQuery.trim() && !x.name.toLowerCase().includes(dirQuery.trim().toLowerCase())) return false;
          if (clubCountryFilter !== "ALL" && x.country !== clubCountryFilter) return false;
          if (clubStateFilter !== "ALL" && x.state !== clubStateFilter) return false;
          if (clubDivFilter !== "ALL" && x.division !== clubDivFilter) return false;
          return true;
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" onClick={() => setDirOpen(false)}>
            <div className="panel max-h-[90vh] w-full max-w-5xl overflow-y-auto p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold uppercase text-gold-deep">Enciclopédia · Clubes & Banco de Atletas</h3>
                  <button onClick={() => setDirTab("ATLETAS")} className={`btn py-1 text-xs ${dirTab === "ATLETAS" ? "btn-gold" : ""}`}>Banco de Atletas ({wdb.athletes.length})</button>
                  <button onClick={() => setDirTab("CLUBES")} className={`btn py-1 text-xs ${dirTab === "CLUBES" ? "btn-gold" : ""}`}>Clubes</button>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openAthlete(crypto.randomUUID())} className="btn btn-gold py-1 text-xs">+ Novo Atleta (Ogol)</button>
                  <button onClick={() => setDirOpen(false)} className="btn py-1 text-xs">Fechar</button>
                </div>
              </div>

              {dirTab === "CLUBES" ? (
                <div className="space-y-2 text-xs">
                  <div className="grid gap-2 sm:grid-cols-4">
                    <input className="field py-1" placeholder="Nome do clube..." value={dirQuery} onChange={(e) => setDirQuery(e.target.value)} />
                    <select className="field py-1" value={clubCountryFilter} onChange={(e) => { setClubCountryFilter(e.target.value); setClubStateFilter("ALL"); }}>
                      <option value="ALL">Todos os Países</option>
                      {clubCountries.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                    </select>
                    <select className="field py-1" value={clubStateFilter} onChange={(e) => setClubStateFilter(e.target.value)}>
                      <option value="ALL">Todos Estados (UF)</option>
                      {clubStates.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <select className="field py-1" value={clubDivFilter} onChange={(e) => setClubDivFilter(e.target.value)}>
                      <option value="ALL">Todas Divisões</option>
                      {clubDivisions.map((dv) => <option key={dv} value={dv}>{dv}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-muted-foreground">Exibindo <strong>{filteredClubs.length}</strong> clubes</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const header = "Clube;Pais;Continente;Estado;Divisao";
                          const rows = knownClubs.map((c) => {
                            const loc = clubLocationInfo(c, s);
                            const div = clubDivisionInState(s, c);
                            return `${c};${loc.country};${loc.continent};${loc.state};${div}`;
                          });
                          const csv = "\uFEFF" + [header, ...rows].join("\n");
                          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `clubes-cadastrados-${s.season}.csv`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="btn py-1 text-xs"
                      >
                        Exportar Clubes (CSV)
                      </button>
                      <button onClick={() => openClub("(Sem Clube)")} className="btn btn-gold py-1 text-xs">Atletas Sem Clube (Ano/Semestre)</button>
                    </div>
                  </div>
                  <div className="grid max-h-96 gap-1.5 overflow-y-auto sm:grid-cols-3">
                    {filteredClubs.slice(0, 150).map((item) => (
                      <button key={item.name} onClick={() => openClub(item.name)} className="rounded border border-border/60 px-2.5 py-1.5 text-left hover:bg-muted/40">
                        <div className="font-semibold">{item.name}</div>
                        <div className="text-[10px] text-muted-foreground">{item.country} · {item.state} · {item.division}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-muted-foreground">Exibindo <strong>{athleteRows.length}</strong> de {wdb.athletes.length} atletas</span>
                      <select className="field w-auto py-1" value={athScope} onChange={(e) => setAthScope(e.target.value as "ALL" | "SEM")}>
                        <option value="ALL">Visão Geral (Cadastro)</option>
                        <option value="SEM">Por Ano / Semestre</option>
                      </select>
                      {athScope === "SEM" && (
                        <>
                          <select className="field w-auto py-1" value={athYear} onChange={(e) => setAthYear(Number(e.target.value))}>
                            {dirYears.map((y) => <option key={y} value={y}>{y}</option>)}
                          </select>
                          <select className="field w-auto py-1" value={athSem} onChange={(e) => setAthSem(Number(e.target.value) as Semester)}>
                            <option value={1}>1º Sem</option>
                            <option value={2}>2º Sem</option>
                          </select>
                        </>
                      )}
                    </div>
                    <select className="field w-auto py-1" value={colFilter.status} onChange={(e) => setColFilter((f) => ({ ...f, status: e.target.value }))}>
                      <option value="ALL">Todos os status</option>
                      <option value="PENDENTE">Paralelo pendente (Vermelho)</option>
                      <option value="COMPLETO">Paralelo completo (Branco)</option>
                    </select>
                  </div>
                  <div className="max-h-[65vh] overflow-y-auto">
                    <table className="w-full table-fixed">
                      <thead>
                        <tr className="border-b border-border text-left text-muted-foreground">
                          {athScope === "SEM" && <th className="w-11 p-1 cursor-pointer" onClick={() => toggleAthSort("number")}>Nº</th>}
                          <th className="w-[24%] p-1 cursor-pointer" onClick={() => toggleAthSort("name70s")}>Nome 70s</th>
                          <th className="w-[24%] p-1 cursor-pointer" onClick={() => toggleAthSort("name00s")}>Nome 00s</th>
                          <th className="w-16 p-1 cursor-pointer" onClick={() => toggleAthSort("age")}>{athScope === "SEM" ? "Idade" : "Nasc."}</th>
                          <th className="w-20 p-1 cursor-pointer" onClick={() => toggleAthSort("pos")}>Posição</th>
                          <th className="w-14 p-1 cursor-pointer" onClick={() => toggleAthSort("country")}>País</th>
                          {athScope === "SEM" ? (
                            <th className="p-1 cursor-pointer" onClick={() => toggleAthSort("club")}>Clube</th>
                          ) : (
                            <th className="w-24 p-1 cursor-pointer" onClick={() => toggleAthSort("ogolId")}>ID Ogol</th>
                          )}
                          <th className="w-12 p-1 text-center">Excluir</th>
                        </tr>
                        <tr className="border-b border-border bg-muted/20">
                          {athScope === "SEM" && <th className="p-1"></th>}
                          <th className="p-1"><input className="field w-full py-0.5 text-[11px]" placeholder="Filtrar 70s..." value={colFilter.n70} onChange={(e) => setColFilter((f) => ({ ...f, n70: e.target.value }))} /></th>
                          <th className="p-1"><input className="field w-full py-0.5 text-[11px]" placeholder="Filtrar 00s..." value={colFilter.n00} onChange={(e) => setColFilter((f) => ({ ...f, n00: e.target.value }))} /></th>
                          <th className="p-1">{athScope === "ALL" && <input className="field w-full py-0.5 text-[11px]" placeholder="Ano..." value={colFilter.birth} onChange={(e) => setColFilter((f) => ({ ...f, birth: e.target.value }))} />}</th>
                          <th className="p-1"><input className="field w-full py-0.5 text-[11px]" placeholder="Pos..." value={colFilter.pos} onChange={(e) => setColFilter((f) => ({ ...f, pos: e.target.value }))} /></th>
                          <th className="p-1"><input className="field w-full py-0.5 text-[11px]" placeholder="País..." value={colFilter.country} onChange={(e) => setColFilter((f) => ({ ...f, country: e.target.value }))} /></th>
                          {athScope === "SEM" ? (
                            <th className="p-1"><input className="field w-full py-0.5 text-[11px]" placeholder="Clube..." value={colFilter.club} onChange={(e) => setColFilter((f) => ({ ...f, club: e.target.value }))} /></th>
                          ) : (
                            <th className="p-1"><input className="field w-full py-0.5 text-[11px]" placeholder="ID..." value={colFilter.ogolId} onChange={(e) => setColFilter((f) => ({ ...f, ogolId: e.target.value }))} /></th>
                          )}
                          <th className="p-1"></th>
                        </tr>
                      </thead>

                      <tbody>
                        {athleteRows.map(({ a, n70, n00, age, shirtNum, clubName, isLoaned, isPending, countryIso3, ogolId }) => {
                          const color70 = isPending ? "text-red-500 font-bold" : "font-semibold";
                          const color00 = athScope === "SEM" && isLoaned ? "text-blue-400 font-bold" : "";
                          return (
                            <tr key={a.id} className="border-b border-border/40 hover:bg-muted/30">
                              {athScope === "SEM" && <td className="p-1 font-mono">{shirtNum > 0 ? shirtNum : "—"}</td>}
                              <td className="p-1 truncate"><button onClick={() => openAthlete(a.id, athScope === "SEM" ? athYear : undefined, athScope === "SEM" ? athSem : undefined)} className={`hover:underline text-left truncate max-w-full ${color70}`}>{n70 || "—"}</button></td>
                              <td className="p-1 truncate"><button onClick={() => openAthlete(a.id, athScope === "SEM" ? athYear : undefined, athScope === "SEM" ? athSem : undefined)} className={`hover:underline text-left truncate max-w-full ${color00}`}>{n00 || "—"}</button></td>
                              <td className="p-1 font-mono">{athScope === "SEM" ? age : a.birthYear}</td>
                              <td className="p-1 font-mono truncate">{a.cmPosText}</td>
                              <td className="p-1 font-mono">{countryIso3}</td>
                              {athScope === "SEM" ? (
                                <td className="p-1 truncate">{clubName !== "(Sem Clube)" ? <button onClick={() => openClub(clubName, athYear, athSem)} className="text-primary hover:underline truncate max-w-full">{clubName}</button> : clubName}</td>
                              ) : (
                                <td className="p-1 font-mono text-muted-foreground">{ogolId}</td>
                              )}
                              <td className="p-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!confirm(`Excluir ${n70 || n00} do banco de atletas?`)) return;
                                    update((d) => {
                                      const db = ensureWorldDb(d);
                                      db.athletes = db.athletes.filter((x) => x.id !== a.id);
                                      persistWorldDb(db);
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
                </div>
              )}
            </div>
          </div>
        );
      })()}


      {clubModal && (
        <ClubModal
          club={clubModal.club}
          initialYear={clubModal.year}
          initialSemester={clubModal.semester}
          initialTab={clubModal.tab}
          onClose={() => setClubModal(null)}
          onOpenClub={(c, y, sem, t) => openClub(c, y, sem, t)}
          onOpenAthlete={(id, y, sem) => openAthlete(id, y, sem)}
          onOpenSumula={(fx) => openGlobalSumula(fx)}
        />
      )}

      {athleteModal && (
        <AthleteModal
          athleteId={athleteModal.id}
          initialYear={athleteModal.year}
          initialSemester={athleteModal.semester}
          onClose={() => setAthleteModal(null)}
          onOpenClub={(c, y, sem, t) => openClub(c, y, sem, t)}
        />
      )}

      {sumulaFixture && (
        <GlobalSumulaEditor
          fixture={sumulaFixture}
          onClose={() => setSumulaFixture(null)}
          onSave={(sm) => {
            update((d) => saveGlobalSumula(d, sumulaFixture.id, sm));
            setSumulaFixture(null);
          }}
        />
      )}
    </Ctx.Provider>
  );
}
function GlobalSumulaEditor({ fixture, onClose, onSave }: { fixture: Fixture; onClose: () => void; onSave: (sm: Sumula) => void }) {
  const { s } = useSim();
  const wdb = ensureWorldDb(s);
  const existing = sumulaForFixture(s, fixture.id);
  const sem: Semester = fixture.date <= 27 ? 1 : 2;

  const matchAthletes = wdb.athletes.filter((a) =>
    a.career.some((c) => c.year === s.season && c.semester === sem && (c.club === fixture.home || c.club === fixture.away)),
  );

  const [starters, setStarters] = useState<string[]>(existing?.starters ?? []);
  const [subs, setSubs] = useState<string[]>(existing?.subs ?? []);
  const [goals, setGoals] = useState<Record<string, number>>(existing?.goals ?? {});
  const [yellows, setYellows] = useState<string[]>(existing?.yellows ?? []);
  const [reds, setReds] = useState<string[]>(existing?.reds ?? []);

  const toggle = (list: string[], setList: (v: string[]) => void, id: string) =>
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" onClick={onClose}>
      <div className="panel max-h-[90vh] w-full max-w-3xl overflow-y-auto p-4 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border pb-2">
          <div>
            <h3 className="text-base font-bold uppercase text-gold-deep">Súmula · {fixture.home} {fixture.hg ?? "—"} x {fixture.ag ?? "—"} {fixture.away}</h3>
            <p className="text-muted-foreground">Data {fixture.date} · {fixture.comp}</p>
          </div>
          <button onClick={onClose} className="btn py-1">Fechar</button>
        </div>

        {matchAthletes.length === 0 ? (
          <p className="text-muted-foreground">Nenhum atleta cadastrado no elenco de {fixture.home} ou {fixture.away} para {s.season}/{sem}º sem. Abra a página do clube para importar o elenco do Ogol primeiro.</p>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-1">Atleta</th><th className="p-1">Clube</th><th className="p-1">Tit</th><th className="p-1">Res</th><th className="p-1">Gols</th><th className="p-1">CA</th><th className="p-1">CV</th></tr></thead>
            <tbody>
              {matchAthletes.map((a) => {
                const slot = a.career.find((c) => c.year === s.season && c.semester === sem && (c.club === fixture.home || c.club === fixture.away));
                return (
                  <tr key={a.id} className="border-b border-border/40">
                    <td className="p-1 font-semibold">{a.name70s || a.name00s}</td>
                    <td className="p-1">{slot?.club}</td>
                    <td className="p-1"><input type="checkbox" checked={starters.includes(a.id)} onChange={() => toggle(starters, setStarters, a.id)} /></td>
                    <td className="p-1"><input type="checkbox" checked={subs.includes(a.id)} onChange={() => toggle(subs, setSubs, a.id)} /></td>
                    <td className="p-1"><input type="number" min={0} className="field w-12 py-0.5" value={goals[a.id] ?? 0} onChange={(e) => setGoals((g) => ({ ...g, [a.id]: Number(e.target.value) || 0 }))} /></td>
                    <td className="p-1"><input type="checkbox" checked={yellows.includes(a.id)} onChange={() => toggle(yellows, setYellows, a.id)} /></td>
                    <td className="p-1"><input type="checkbox" checked={reds.includes(a.id)} onChange={() => toggle(reds, setReds, a.id)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="flex justify-end gap-2 border-t border-border pt-2">
          <button onClick={onClose} className="btn">Cancelar</button>
          <button onClick={() => onSave({ starters, subs, goals, yellows, reds })} className="btn btn-gold">Salvar Súmula</button>
        </div>
      </div>
    </div>
  );
}

export function useWorldNav() {
  const c = useContext(Ctx);
  if (!c) throw new Error("WorldNavProvider ausente");
  return c;
}
