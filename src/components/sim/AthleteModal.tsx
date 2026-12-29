import { useMemo, useState } from "react";
import { playerAge, type Semester } from "@/sim/engine";
import {
  careerRowsToWorldSlots, fetchOgolHtml, parseOgolAthleteHtml, sectorFromCmLines,
  type ParsedCareerRow,
} from "@/sim/ogolParser";
import { useSim } from "@/sim/store";
import {
  allKnownClubs, clubDivisionInState, clubLocationInfo, countryCode3, ensureWorldDb, extractOgolId, formatCmPosition, persistWorldDb, rosterGroupOf, suggestRosterGroup,
  type CmLine, type CmSide, type RosterGroup, type WorldAthlete, type WorldCareerSlot,
} from "@/sim/worldDb";

const LINES: CmLine[] = ["GK", "D", "DM", "M", "AM", "A", "PL"];
const SIDES: CmSide[] = ["D", "E", "C"];
const ROSTER_GROUPS: RosterGroup[] = ["G", "LD", "Z", "LE", "V", "MC", "M", "A"];

interface Props {
  athleteId: string;
  initialYear?: number;
  initialSemester?: Semester;
  onClose: () => void;
  onOpenClub: (club: string, year?: number, semester?: Semester, subTab?: string) => void;
}

export function AthleteModal({ athleteId, initialYear, initialSemester, onClose, onOpenClub }: Props) {
  const { s, update } = useSim();
  const wdb = ensureWorldDb(s);
  const existing = wdb.athletes.find((a) => a.id === athleteId);
  const clubs = useMemo(() => ["(Sem Clube)", ...allKnownClubs(s)], [s]);
  const [clubPicker, setClubPicker] = useState<{ rowIdx: number; field: "club" | "parentClub"; query: string; country: string; state: string; division: string } | null>(null);

  const refYear = initialYear ?? s.season;
  const refSem: Semester = initialSemester ?? (s.revealed >= 27 ? 2 : 1);
  const initialRefSlot = existing?.career.find((c) => c.year === refYear && c.semester === refSem);

  const [name70s, setName70s] = useState(existing?.name70s ?? "");
  const [name00s, setName00s] = useState(existing?.name00s ?? "");
  const [number, setNumber] = useState(initialRefSlot?.number ?? existing?.number ?? 10);
  const [birthYear, setBirthYear] = useState(existing?.birthYear ?? refYear - 23);
  const [country, setCountry] = useState(existing?.country ?? "Brasil");  const [cmLines, setCmLines] = useState<CmLine[]>(existing?.cmLines ?? ["M"]);
  const [cmSides, setCmSides] = useState<CmSide[]>(existing?.cmSides ?? ["C"]);
  const [rosterGroup, setRosterGroup] = useState<RosterGroup>(existing ? rosterGroupOf(existing) : "MC");
  const [career, setCareer] = useState<WorldCareerSlot[]>(existing?.career ?? []);


  const [ogolUrl, setOgolUrl] = useState(existing?.ogolUrl ?? "");
  const [ogolId, setOgolId] = useState(existing?.ogolId ?? "");
  const [loadingOgol, setLoadingOgol] = useState(false);
  const [ogolError, setOgolError] = useState("");
  const [unmatched, setUnmatched] = useState<ParsedCareerRow[]>([]);
  const [aliasChoices, setAliasChoices] = useState<Record<string, string>>({});

  const toggleLine = (l: CmLine) =>
    setCmLines((prev) => {
      const next = prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l];
      setRosterGroup(suggestRosterGroup(next, cmSides));
      return next;
    });
  const toggleSide = (sd: CmSide) =>
    setCmSides((prev) => {
      const next = prev.includes(sd) ? prev.filter((x) => x !== sd) : [...prev, sd];
      setRosterGroup(suggestRosterGroup(cmLines, next));
      return next;
    });

  const handleImportOgol = async () => {
    if (!ogolUrl.trim()) return;
    setLoadingOgol(true);
    setOgolError("");
    try {
      const extractedId = extractOgolId(ogolUrl);
      if (extractedId) setOgolId(extractedId);
      const html = await fetchOgolHtml(ogolUrl);
      const parsed = parseOgolAthleteHtml(s, html, refYear, true);
      const next70 = name70s || parsed.name;
      const next00 = name00s || (name70s ? parsed.name : "");
      if (!name70s) setName70s(parsed.name);
      else if (!name00s) setName00s(parsed.name);
      setBirthYear(parsed.birthYear);
      setCountry(parsed.country);
      setCmLines(parsed.cmLines);
      setCmSides(parsed.cmSides);
      const missing = parsed.career.filter((r) => !r.matchedClub || (r.isLoan && r.rawParentClub && !r.matchedParentClub));
      setUnmatched(missing);
      const slots = careerRowsToWorldSlots(parsed.career, next70, next00);
      if (slots.length > 0) setCareer(slots);
      if (ogolUrl.trim().length > 300) setOgolUrl("");
    } catch (e) {
      setOgolError(e instanceof Error ? e.message : "Falha ao ler link do Ogol.");
    } finally {
      setLoadingOgol(false);
    }
  };
  const saveManualAliases = () => {
    update((d) => {
      const db = ensureWorldDb(d);
      for (const [raw, target] of Object.entries(aliasChoices)) {
        if (target) db.ogolClubMap[raw.toLowerCase()] = target;
      }
    });
    const resolvedExtra: WorldCareerSlot[] = [];
    for (const r of unmatched) {
      const club = r.matchedClub ?? aliasChoices[r.rawClub] ?? "";
      const parent = r.matchedParentClub ?? aliasChoices[r.rawParentClub] ?? "";
      if (club) {
        resolvedExtra.push({
          year: r.year, semester: r.semester, club,
          paralelo70s: name70s, paralelo00s: name00s,
          origin: r.isLoan ? "emp." : "",
          ...(r.isLoan && parent ? { parentClub: parent } : {}),
          j: 0, g: 0,
        });
      }
    }
    if (resolvedExtra.length > 0) {
      setCareer((prev) => {
        const map = new Map(prev.map((x) => [`${x.year}|${x.semester}`, x]));
        for (const item of resolvedExtra) map.set(`${item.year}|${item.semester}`, item);
        return [...map.values()].sort((a, b) => b.year - a.year || b.semester - a.semester);
      });
    }
    setUnmatched([]);
  };

  const sortCareer = (list: WorldCareerSlot[]) =>
    [...list].sort((a, b) => b.year - a.year || b.semester - a.semester);

  const addCareerRow = () => {
    setCareer((prev) => {
      const maxYear = prev.length > 0 ? Math.max(...prev.map((r) => r.year)) : refYear - 1;
      const nextYear = maxYear + 1;
      return sortCareer([
        ...prev,
        { year: nextYear, semester: 1, club: clubs[0] ?? "Santos", paralelo70s: name70s, paralelo00s: name00s, origin: "", j: 0, g: 0 },
      ]);
    });
  };

  const updateSlot = (idx: number, patch: Partial<WorldCareerSlot>) => {
    setCareer((prev) => {
      const updated = prev.map((row, i) => {
        if (i !== idx) return row;
        const merged: WorldCareerSlot = { ...row, ...patch };
        if (patch.origin !== undefined && patch.origin !== "emp.") {
          delete merged.parentClub;
        }
        return merged;
      });
      return patch.year !== undefined || patch.semester !== undefined ? sortCareer(updated) : updated;
    });
  };

  const handleSaveAthlete = () => {
    const cmPosText = formatCmPosition(cmLines, cmSides);
    const sector = sectorFromCmLines(cmLines);
    const dedup = new Map<string, WorldCareerSlot>();
    for (const row of career) {
      if (!row.club) continue;
      const normalizedRow: WorldCareerSlot = { ...row };
      if (normalizedRow.origin !== "emp.") delete normalizedRow.parentClub;
      const key = `${normalizedRow.year}|${normalizedRow.semester}`;
      const prev = dedup.get(key);
      if (!prev || (normalizedRow.j ?? 0) >= (prev.j ?? 0)) dedup.set(key, normalizedRow);
    }
    const cleanCareer = [...dedup.values()].sort((a, b) => b.year - a.year || b.semester - a.semester);

    update((d) => {
      const db = ensureWorldDb(d);
      const finalOgolId = ogolId || existing?.ogolId || extractOgolId(ogolUrl);
      const record: WorldAthlete = {
        id: athleteId,
        ...(finalOgolId ? { ogolId: finalOgolId } : {}),
        name70s: name70s.trim(), name00s: name00s.trim(),
        number, birthYear, country: country.trim() || "Brasil",
        sector, rosterGroup, cmLines, cmSides, cmPosText,
        ...(ogolUrl.trim() && ogolUrl.trim().length <= 300 ? { ogolUrl: ogolUrl.trim() } : {}),
        career: cleanCareer,
      };
      if (finalOgolId) db.ogolAthleteMap[finalOgolId] = athleteId;
      const idx = db.athletes.findIndex((a) => a.id === athleteId);
      if (idx >= 0) db.athletes[idx] = record;
      else db.athletes.push(record);
      persistWorldDb(db);
    });
    onClose();
  };

  const ageNow = playerAge(birthYear, refYear, refSem);
  const titleName = name70s || name00s || "Novo Atleta";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" onClick={onClose}>
      <div className="panel max-h-[92vh] w-full max-w-4xl overflow-y-auto p-4 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border pb-2">
          <div>
            <h2 className="text-lg font-bold uppercase text-gold-deep">{titleName}</h2>
            <p className="text-xs text-muted-foreground">{formatCmPosition(cmLines, cmSides) || "Sem posição"} · {countryCode3(country)} · Nasc. {birthYear} ({ageNow} anos em {refYear}/{refSem}º sem.)</p>
          </div>
          <button onClick={onClose} className="btn py-1 text-xs">Fechar</button>
        </div>

        <section className="rounded border border-border bg-muted/30 p-3 space-y-2">
          <div className="text-xs font-semibold uppercase text-gold-deep">Importar / Atualizar via Link do Ogol</div>
          <div className="flex flex-wrap gap-2">
            <input className="field flex-1" placeholder="Cole o link ou use o Favorito 'Enviar p/ Simulador'" value={ogolUrl} onChange={(e) => setOgolUrl(e.target.value)} />
            <button onClick={handleImportOgol} disabled={loadingOgol} className="btn btn-gold text-xs">{loadingOgol ? "Lendo Ogol…" : "Ler Link do Ogol"}</button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const clip = await navigator.clipboard.readText();
                  if (clip) { setOgolUrl(clip); }
                } catch { setOgolError("Clique no campo e aperte Ctrl+V."); }
              }}
              className="btn text-xs"
            >
              Ler Aba Ogol
            </button>
          </div>
          {ogolError && <p className="text-xs font-semibold text-destructive">{ogolError}</p>}
          {unmatched.length > 0 && (
            <div className="rounded border border-amber-500/50 bg-amber-500/10 p-2 text-xs space-y-2">
              <div className="font-bold text-amber-300">⚠ Alerta De-Para Ogol: clubes não reconhecidos</div>
              {unmatched.map((u, idx) => {
                const rawName = !u.matchedClub ? u.rawClub : u.rawParentClub;
                return (
                  <div key={`${rawName}-${idx}`} className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{rawName}</span><span>→</span>
                    <select className="field w-auto" value={aliasChoices[rawName] ?? ""} onChange={(e) => setAliasChoices((p) => ({ ...p, [rawName]: e.target.value }))}>
                      <option value="">Ignorar</option>
                      {clubs.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                );
              })}
              <button onClick={saveManualAliases} className="btn btn-gold py-1 text-xs">Salvar De-Para e Aplicar</button>
            </div>
          )}
        </section>

        <section className="grid gap-3 sm:grid-cols-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">Nome 70s (Paralelo)</span>
            <input
              className="field"
              value={name70s}
              onChange={(e) => {
                const val = e.target.value;
                setCareer((prev) => prev.map((r) => (!r.paralelo70s || r.paralelo70s === name70s ? { ...r, paralelo70s: val } : r)));
                setName70s(val);
              }}
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Nome 00s (Atleta)</span>
            <input
              className="field"
              value={name00s}
              onChange={(e) => {
                const val = e.target.value;
                setCareer((prev) => prev.map((r) => (!r.paralelo00s || r.paralelo00s === name00s ? { ...r, paralelo00s: val } : r)));
                setName00s(val);
              }}
            />
          </label>
          <label className="space-y-1"><span className="font-semibold">Ano Nascimento (+30)</span><input type="number" className="field" value={birthYear} onChange={(e) => setBirthYear(Number(e.target.value) || 1980)} /></label>
          <label className="space-y-1"><span className="font-semibold">País Nascimento</span><input className="field" value={country} onChange={(e) => setCountry(e.target.value)} /></label>
          <div className="sm:col-span-2 grid gap-3 sm:grid-cols-2 items-start">
            <div className="space-y-1">
              <span className="font-semibold block">Posição CM</span>
              <div className="flex flex-wrap items-center gap-1">
                {LINES.map((l) => <button key={l} type="button" onClick={() => toggleLine(l)} className={`px-2 py-0.5 rounded border text-[11px] font-bold ${cmLines.includes(l) ? "bg-gold-deep text-black border-gold-deep" : "border-border"}`}>{l}</button>)}
                <span className="mx-0.5 text-muted-foreground">//</span>
                {SIDES.map((sd) => <button key={sd} type="button" onClick={() => toggleSide(sd)} className={`px-2 py-0.5 rounded border text-[11px] font-bold ${cmSides.includes(sd) ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{sd}</button>)}
              </div>
            </div>
            <div className="space-y-1">
              <span className="font-semibold block">Setor Elenco</span>
              <div className="flex flex-wrap items-center gap-1">
                {ROSTER_GROUPS.map((rg) => (
                  <button key={rg} type="button" onClick={() => setRosterGroup(rg)} className={`px-2 py-0.5 rounded border text-[11px] font-bold ${rosterGroup === rg ? "bg-emerald-600 text-white border-emerald-600" : "border-border"}`}>{rg}</button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase text-gold-deep">Carreira por Semestre (Ordenada automaticamente · Paralelos editáveis)</h3>
            <div className="flex gap-2">
              {career.length > 0 && (
                <button type="button" onClick={() => setCareer([])} className="btn py-1 text-xs text-destructive">Limpar Tudo</button>
              )}
              <button type="button" onClick={addCareerRow} className="btn btn-gold py-1 text-xs">+ Adicionar Semestre</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-1 text-center">✕</th><th className="p-1">Ano</th><th className="p-1">Sem</th><th className="p-1">Nº</th><th className="p-1">Clube</th><th className="p-1">Origem</th><th className="p-1">Clube Origem</th><th className="p-1">Paralelo 70s</th><th className="p-1">Paralelo 00s</th><th className="p-1">J</th><th className="p-1">G</th></tr></thead>
              <tbody>
                {career.map((row, idx) => (
                  <tr key={idx} className="border-b border-border/50">
                    <td className="p-1 text-center"><button type="button" title="Remover semestre" onClick={() => setCareer((p) => p.filter((_, i) => i !== idx))} className="rounded bg-destructive/15 px-1.5 py-0.5 text-destructive font-bold hover:bg-destructive/30">✕</button></td>
                    <td className="p-1"><input type="number" min={1999} className="field w-15 py-0.5 px-1 text-center text-[11px]" value={row.year} onChange={(e) => updateSlot(idx, { year: Number(e.target.value) })} /></td>
                    <td className="p-1"><select className="field w-12 py-0.5 px-1 text-[11px]" value={row.semester} onChange={(e) => updateSlot(idx, { semester: Number(e.target.value) as Semester })}><option value={1}>1º</option><option value={2}>2º</option></select></td>
                    <td className="p-1"><input type="number" min={0} max={99} placeholder="—" className="field w-11 py-0.5 px-1 text-center text-[11px]" value={(row.number ?? 0) > 0 ? row.number : ""} onChange={(e) => updateSlot(idx, { number: Math.max(0, Number(e.target.value) || 0) })} /></td>
                    <td className="p-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Selecionar clube (País / Estado / Divisão)"
                          onClick={() => setClubPicker({ rowIdx: idx, field: "club", query: "", country: "ALL", state: "ALL", division: "ALL" })}
                          className="field flex w-36 items-center justify-between py-0.5 px-1.5 text-left text-[11px] hover:border-gold-deep"
                        >
                          <span className="truncate">{row.club || "Selecionar..."}</span>
                          <span className="ml-1 text-primary">🔍</span>
                        </button>
                        {row.club && row.club !== "(Sem Clube)" && <button type="button" title="Abrir página do clube" onClick={() => onOpenClub(row.club, row.year, row.semester)} className="text-gold-deep underline font-bold">↗</button>}
                      </div>
                    </td>
                    <td className="p-1"><select className="field w-16 py-0.5 px-1 text-[11px]" value={row.origin ?? ""} onChange={(e) => updateSlot(idx, { origin: e.target.value as "" | "emp." | "VE" | "Base" })}><option value="">Normal</option><option value="emp.">emp.</option><option value="VE">VE</option><option value="Base">Base</option></select></td>
                    <td className="p-1">{row.origin === "emp." ? <div className="flex items-center gap-1"><button type="button" title="Selecionar clube de origem" onClick={() => setClubPicker({ rowIdx: idx, field: "parentClub", query: "", country: "ALL", state: "ALL", division: "ALL" })} className="field flex w-32 items-center justify-between py-0.5 px-1.5 text-left text-[11px] hover:border-gold-deep"><span className="truncate">{row.parentClub || "Selecionar..."}</span><span className="ml-1 text-primary">🔍</span></button>{row.parentClub && <button type="button" title="Ir para emprestados" onClick={() => onOpenClub(row.parentClub!, row.year, row.semester, "ELENCO")} className="text-primary underline font-bold">↗</button>}</div> : <span className="text-muted-foreground">—</span>}</td>
                    <td className="p-1"><input className="field w-24 py-0.5 px-1 text-[11px]" value={row.paralelo70s ?? name70s} onChange={(e) => updateSlot(idx, { paralelo70s: e.target.value })} /></td>
                    <td className="p-1"><input className="field w-24 py-0.5 px-1 text-[11px]" value={row.paralelo00s ?? name00s} onChange={(e) => updateSlot(idx, { paralelo00s: e.target.value })} /></td>
                    <td className="p-1"><input type="number" className="field w-11 py-0.5 px-1 text-center text-[11px]" value={row.j ?? 0} onChange={(e) => updateSlot(idx, { j: Number(e.target.value) })} /></td>
                    <td className="p-1"><input type="number" className="field w-11 py-0.5 px-1 text-center text-[11px]" value={row.g ?? 0} onChange={(e) => updateSlot(idx, { g: Number(e.target.value) })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {clubPicker && (() => {
          const enriched = clubs.map((c) => {
            const loc = clubLocationInfo(c);
            const div = clubDivisionInState(s, c);
            return { name: c, country: loc.country, state: loc.state, division: div };
          });
          const countries = [...new Set(enriched.map((x) => x.country))].sort();
          const states = [...new Set(enriched.filter((x) => clubPicker.country === "ALL" || x.country === clubPicker.country).map((x) => x.state))].sort();
          const divisions = [...new Set(enriched.map((x) => x.division))].sort();
          const filtered = enriched.filter((x) => {
            if (clubPicker.query && !x.name.toLowerCase().includes(clubPicker.query.toLowerCase())) return false;
            if (clubPicker.country !== "ALL" && x.country !== clubPicker.country) return false;
            if (clubPicker.state !== "ALL" && x.state !== clubPicker.state) return false;
            if (clubPicker.division !== "ALL" && x.division !== clubPicker.division) return false;
            return true;
          });
          return (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4" onClick={() => setClubPicker(null)}>
              <div className="panel max-h-[85vh] w-full max-w-3xl overflow-y-auto border-2 border-gold-deep p-4 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="font-bold uppercase text-gold-deep">Pesquisa Avançada de Clubes (País · Estado · Divisão)</span>
                  <button type="button" onClick={() => setClubPicker(null)} className="btn py-1 text-xs">Fechar Busca</button>
                </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <input
                  autoFocus
                  className="field py-1"
                  placeholder="Nome do clube..."
                  value={clubPicker.query}
                  onChange={(e) => setClubPicker({ ...clubPicker, query: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && filtered.length === 1) {
                      e.preventDefault();
                      updateSlot(clubPicker.rowIdx, { [clubPicker.field]: filtered[0]!.name });
                      setClubPicker(null);
                    }
                  }}
                />
                <select className="field py-1" value={clubPicker.country} onChange={(e) => setClubPicker({ ...clubPicker, country: e.target.value, state: "ALL" })}>
                  <option value="ALL">Todos os Países</option>
                  {countries.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                </select>
                <select className="field py-1" value={clubPicker.state} onChange={(e) => setClubPicker({ ...clubPicker, state: e.target.value })}>
                  <option value="ALL">Todos Estados (UF)</option>
                  {states.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
                <select className="field py-1" value={clubPicker.division} onChange={(e) => setClubPicker({ ...clubPicker, division: e.target.value })}>
                  <option value="ALL">Todas Divisões</option>
                  {divisions.map((dv) => <option key={dv} value={dv}>{dv}</option>)}
                </select>
              </div>
              <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-3">
                {filtered.slice(0, 90).map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      updateSlot(clubPicker.rowIdx, { [clubPicker.field]: item.name });
                      setClubPicker(null);
                    }}
                    className="rounded border border-border/60 px-2 py-1 text-left hover:bg-muted"
                  >
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-[10px] text-muted-foreground">{item.country} · {item.state} · {item.division}</div>
                  </button>
                ))}
              </div>
              </div>
            </div>
          );
        })()}

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <button onClick={onClose} className="btn text-xs">Cancelar</button>
          <button onClick={handleSaveAthlete} className="btn btn-gold text-xs">Confirmar Carreira e Atualizar Elencos</button>
        </div>
      </div>
    </div>
  );
}
