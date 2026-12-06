import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { CountryBadge } from "./CountryBadge";
import { SANTOS } from "@/sim/data";
import {
  COMP_NAMES,
  SECTORS,
  archivedSeasonAsState,
  buildSeasonCsv,
  playerStatsList,
  santosRecord,
  type Comp,
} from "@/sim/engine";
import { useSim } from "@/sim/store";

type SortKey = "number" | "name" | "sector" | "j" | "tit" | "res" | "g" | "inj" | "am" | "vm";
const NUM_COLS: [Exclude<SortKey, "number" | "name" | "sector">, string][] = [
  ["j", "Jogos"],
  ["tit", "Titular"],
  ["res", "Reserva"],
  ["g", "Gols"],
  ["inj", "Lesões (J)"],
  ["am", "🟨"],
  ["vm", "🟥"],
];

export function StatsTab() {
  const { s } = useSim();
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "j", dir: "desc" });
  const [comp, setComp] = useState<Comp | "all">("all");
  const [seasonFilter, setSeasonFilter] = useState<number | "all">(s.season);

  const effectiveSeason: number | "all" =
    seasonFilter === "all" || seasonFilter === s.season || s.history.some((h) => h.season === seasonFilter)
      ? seasonFilter
      : s.season;
  const archived = typeof effectiveSeason === "number" && effectiveSeason !== s.season
    ? s.history.find((h) => h.season === effectiveSeason)
    : undefined;

  const liveCur = santosRecord(s);
  const allRecords = [...s.archive.filter((a) => a.season !== s.season), liveCur];
  const tot = allRecords.reduce(
    (a, r) => ({ j: a.j + r.j, v: a.v + r.v, e: a.e + r.e, d: a.d + r.d, gp: a.gp + r.gp, gc: a.gc + r.gc }),
    { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 },
  );
  const ap = (r: { j: number; v: number; e: number }) => (r.j ? Math.round(((r.v * 3 + r.e) / (r.j * 3)) * 100) : 0);

  const compFilter = comp === "all" ? undefined : comp;
  const scopedStates = effectiveSeason === "all"
    ? [...s.history.filter((h) => h.season !== s.season).map(archivedSeasonAsState), s]
    : [archived ? archivedSeasonAsState(archived) : s];

  const cur = comp === "all"
    ? (effectiveSeason === "all" ? tot : archived ? archived.record : liveCur)
    : (() => {
        const rec = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
        for (const st of scopedStates) {
          for (const f of st.fixtures) {
            if (!f.played || f.skipped || f.comp !== comp || (f.home !== SANTOS && f.away !== SANTOS)) continue;
            const gf = f.home === SANTOS ? f.hg! : f.ag!;
            const ga = f.home === SANTOS ? f.ag! : f.hg!;
            rec.j++; rec.gp += gf; rec.gc += ga;
            if (gf > ga) rec.v++; else if (gf < ga) rec.d++; else rec.e++;
          }
        }
        return rec;
      })();

  const rawRows = playerStatsList(s, effectiveSeason, compFilter);

  const rows = [...rawRows].sort((a, b) => {
    const dir = sort.dir === "asc" ? 1 : -1;
    if (sort.key === "name") return dir * a.name.localeCompare(b.name);
    if (sort.key === "sector") return dir * (SECTORS.indexOf(a.sector) - SECTORS.indexOf(b.sector));
    if (sort.key === "number") return dir * (a.number - b.number);
    const av = sort.key === "inj" ? (a.inj ?? 0) : a[sort.key];
    const bv = sort.key === "inj" ? (b.inj ?? 0) : b[sort.key];
    return dir * (av - bv) || b.j - a.j || a.number - b.number;
  });

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "desc" ? "asc" : "desc" }
        : { key, dir: key === "name" || key === "number" || key === "sector" ? "asc" : "desc" },
    );
  };
  const sortArrow = (key: SortKey) => (sort.key === key ? (sort.dir === "desc" ? " ↓" : " ↑") : "");

  const exportCsv = () => {
    const csv = buildSeasonCsv(s, { season: effectiveSeason, comp });
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `santos-estatisticas-${effectiveSeason === "all" ? "historico" : effectiveSeason}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const scopeLabel = effectiveSeason === "all" ? "Histórico Geral" : String(effectiveSeason);
  const archivedChamps = archived ? (Object.entries(archived.champions) as [Comp, string][]) : [];

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold uppercase text-gold-deep">Temporada</span>
          <select
            aria-label="Selecionar temporada nas estatísticas"
            className="field w-auto"
            value={String(effectiveSeason)}
            onChange={(e) => setSeasonFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
          >
            <option value="all">Acumulado Histórico Geral</option>
            <option value={String(s.season)}>{s.season} (Atual)</option>
            {[...s.history].sort((a, b) => b.season - a.season).map((h) => (
              <option key={h.season} value={String(h.season)}>{h.season} (Arquivada)</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por competição"
            className="field w-auto"
            value={comp}
            onChange={(e) => setComp(e.target.value as Comp | "all")}
          >
            <option value="all">Todas as Competições</option>
            {Object.entries(COMP_NAMES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </div>
        <button className="btn btn-gold" onClick={exportCsv}>
          <FileSpreadsheet className="h-4 w-4" />Exportar Planilha Excel (.CSV)
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {[[`Jogos (${scopeLabel}${comp !== "all" ? ` · ${COMP_NAMES[comp]}` : ""})`, cur.j], ["V-E-D", `${cur.v}-${cur.e}-${cur.d}`], ["Aproveitamento", ap(cur) + "%"], ["Gols", `${cur.gp} / ${cur.gc}`]].map(([l, v]) => (
          <div key={String(l)} className="panel p-3"><p className="text-xs uppercase text-muted-foreground">{l}</p><p className="font-display text-2xl">{v}</p></div>
        ))}
      </div>
      <div className="panel p-3 text-sm">
        <p className="font-semibold">Histórico total acumulado: {tot.j} jogos · {tot.v}V {tot.e}E {tot.d}D · {ap(tot)}% de aproveitamento</p>
      </div>
      {archived && (
        <section className="panel p-3">
          <h3 className="mb-2 uppercase">Campeões {archived.season}</h3>
          {archivedChamps.length === 0 ? <p className="text-sm text-muted-foreground">Sem campeões registrados.</p> : (
            <div className="grid gap-1.5 text-sm sm:grid-cols-2 md:grid-cols-3">
              {archivedChamps.map(([c, w]) => (
                <div key={c} className="rounded border border-border p-2">
                  <span className="text-xs uppercase text-muted-foreground">{COMP_NAMES[c]}: </span>
                  <span className="font-semibold">{w}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      <section className="panel p-3">
        <h3 className="mb-2 uppercase">Títulos do Santos</h3>
        {s.titles.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum título ainda.</p> : (
          <ul className="space-y-1 text-sm">{s.titles.map((t, i) => <li key={i}>🏆 {COMP_NAMES[t.comp]} {t.season}</li>)}</ul>
        )}
      </section>
      <section className="panel p-3">
        <h3 className="mb-2 uppercase">Ranking de atletas · {scopeLabel}{comp !== "all" ? ` · ${COMP_NAMES[comp]}` : ""}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase text-muted-foreground">
                <th className="w-10 text-left">
                  <button className={sort.key === "number" ? "text-gold-deep underline" : ""} onClick={() => toggleSort("number")}>#{sortArrow("number")}</button>
                </th>
                <th className="text-left">
                  <button className={sort.key === "name" ? "text-gold-deep underline" : ""} onClick={() => toggleSort("name")}>Atleta{sortArrow("name")}</button>
                </th>
                <th>
                  <button className={sort.key === "sector" ? "text-gold-deep underline" : ""} onClick={() => toggleSort("sector")}>Setor{sortArrow("sector")}</button>
                </th>
                {NUM_COLS.map(([k, l]) => (
                  <th key={k}>
                    <button className={sort.key === k ? "text-gold-deep underline" : ""} onClick={() => toggleSort(k)}>{l}{sortArrow(k)}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-t border-border text-center">
                <td className={`text-left ${sort.key === "number" ? "font-bold" : ""}`}>{r.number}</td>
                <td className={`text-left ${sort.key === "name" ? "font-bold" : ""}`}>
                  <span className="flex items-center gap-2"><span>{r.name.toUpperCase()}</span><CountryBadge country={r.country} /></span>
                </td>
                <td className={sort.key === "sector" ? "font-bold" : ""}>{r.sector}</td>
                {NUM_COLS.map(([k]) => (
                  <td key={k} className={sort.key === k ? "font-bold" : ""}>{k === "inj" ? (r.inj ?? 0) : r[k]}</td>
                ))}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
