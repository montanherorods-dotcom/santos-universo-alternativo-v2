import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { RATING_GROUPS, clubRating, ratingGroups, setClubRating, type RatingGroup, type RatingPreview } from "@/sim/engine";
import { ensurePaulistaA3, ensureStateLeagues, ensureStateSecondDivisions, stateDivisionLabel } from "@/sim/estaduais";
import { STATE_NAMES, countryOf, stateOf } from "@/sim/data";
import { useSim } from "@/sim/store";

export function RatingsEditor({ preview }: { preview?: RatingPreview } = {}) {
  const { s, update } = useSim();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<RatingGroup>("São Paulo");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const groups = ratingGroups(s, preview);
  const list = groups[tab].filter((t) => t.toLowerCase().includes(q.toLowerCase()));
  const targetYear = preview ? s.season + 1 : s.season;
  const baseYear30 = targetYear - 30;

  const exportRatingsCsv = () => {
    const p = preview?.participants ?? s.participants;
    const leaguesA1 = ensureStateLeagues(p);
    const leaguesA2 = ensureStateSecondDivisions(p);
    const spA3 = ensurePaulistaA3(p);
    const scSet = new Set([...p.scReleg, ...p.scReps.map((r) => r.team)]);
    const allTeams = new Set<string>([
      ...p.sa,
      ...p.sb,
      ...scSet,
      ...p.pau,
      ...Object.values(leaguesA1).flat(),
      ...Object.values(leaguesA2).flat(),
      ...spA3,
      ...p.lib,
      ...p.merPre,
      ...p.mer,
      p.europe,
    ]);

    const getComp = (t: string): string => {
      if (t === p.europe) return "Mundial (Campeão Europeu)";
      if (p.sa.includes(t)) return p.lib.includes(t) ? "Série A + Libertadores" : p.mer.includes(t) ? "Série A + Mercosul" : "Série A";
      if (p.sb.includes(t)) return p.lib.includes(t) ? "Série B + Libertadores" : p.mer.includes(t) ? "Série B + Mercosul" : "Série B";
      if (scSet.has(t)) return p.lib.includes(t) ? "Série C + Libertadores" : "Série C";
      if (p.lib.includes(t)) return "Libertadores";
      if (p.merPre.includes(t) || p.mer.includes(t)) return "Mercosul";
      if (spA3.includes(t)) return "Paulista A3";
      for (const [uf, teams] of Object.entries(leaguesA2)) {
        if (teams.includes(t)) return stateDivisionLabel(uf, "A2");
      }
      return "Estadual A1 / Série D";
    };

    const getEst = (t: string): string => {
      if (p.pau.includes(t)) return "SP · Paulista A1";
      if (leaguesA2.SP?.includes(t)) return "SP · Paulista A2";
      if (spA3.includes(t)) return "SP · Paulista A3";
      for (const [uf, teams] of Object.entries(leaguesA1)) {
        if (teams.includes(t)) return `${uf} · ${stateDivisionLabel(uf, "A1")}`;
      }
      for (const [uf, teams] of Object.entries(leaguesA2)) {
        if (teams.includes(t)) return `${uf} · ${stateDivisionLabel(uf, "A2")}`;
      }
      const country = preview?.teamCountries?.[t] ?? s.teamCountries?.[t] ?? countryOf(t);
      if (country !== "BRA" || t === p.europe) return "—";
      const uf = stateOf(t);
      if (STATE_NAMES[uf]) return `${uf} · ${stateDivisionLabel(uf, "A1")}`;
      return "—";
    };
    const lines: string[] = [
      `# ORIENTACOES PARA CALIBRACAO DE FORCAS - TEMPORADA ${targetYear}`,
      `# 1) SERIE A: Fazer paralelo historico com o desempenho no Campeonato Brasileiro de 30 anos atras (${baseYear30}). ALERTE explicitamente se algum clube da nossa Serie A nao disputou o Brasileiro de ${baseYear30}.`,
      `# 2) DEMAIS CLUBES (Serie B, Serie C, Estaduais A1/A2/A3, Serie D, Libertadores, Mercosul e Mundial): Analisar o desempenho real da temporada ${targetYear} com sobreposicao organica entre divisoes.`,
      `# 3) FORMULA DO MOTOR DO JOGO (POISSON): diff = (ForcaCasa - ForcaFora) / 22 | GolsCasaBase = 1.2 * exp(diff * 0.6) + 0.3 | GolsForaBase = 1.0 * exp(-diff * 0.6).`,
      `# Edite apenas a coluna Forca (numeros inteiros de 1 a 99) e importe este arquivo de volta no simulador.`,
      "Clube;Forca;Competicao;Estadual",
    ];

    const sorted = [...allTeams].filter((t) => t.trim()).sort((a, b) => a.localeCompare(b, "pt-BR"));
    for (const t of sorted) {
      lines.push(`${t};${clubRating(s, t, preview)};${getComp(t)};${getEst(t)}`);
    }

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `forcas-clubes-${targetYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`Planilha forcas-clubes-${targetYear}.csv exportada com ${sorted.length} clubes.`);
  };

  const handleImportCsv = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const updates: [string, number][] = [];
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const sep = line.includes(";") ? ";" : line.includes("\t") ? "\t" : ",";
        const parts = line.split(sep).map((c) => c.replace(/^"|"$/g, "").trim());
        const club = parts[0];
        const rating = Number(parts[1]);
        if (!club || club.toLowerCase() === "clube" || !Number.isFinite(rating) || rating < 1 || rating > 99) continue;
        updates.push([club, Math.round(rating)]);
      }
      if (updates.length === 0) {
        setMsg("Nenhum clube válido encontrado na planilha. Verifique as colunas Clube;Forca.");
        return;
      }
      update((d) => {
        for (const [club, val] of updates) {
          setClubRating(d, club, val);
        }
      });
      setMsg(`${updates.length} forças de clubes importadas com sucesso!`);
    };
    reader.readAsText(file, "utf-8");
  };

  return (
    <section className="panel space-y-3 p-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn flex-1" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Fechar ajuste de forças" : "Ajustar Forças dos Clubes"}
        </button>
        <button type="button" className="btn btn-gold flex items-center gap-1.5 text-xs" onClick={exportRatingsCsv}>
          <Download className="h-4 w-4" /> Gerar Excel Forças ({targetYear})
        </button>
        <button type="button" className="btn flex items-center gap-1.5 text-xs" onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" /> Importar Forças
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.txt"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleImportCsv(f);
            e.target.value = "";
          }}
        />
      </div>
      {msg && <p className="text-xs font-medium text-gold-deep">{msg}</p>}
      {open && (
        <>
          <div className="flex flex-wrap gap-2" role="tablist">
            {RATING_GROUPS.map((g) => (
              <button key={g} type="button" role="tab" aria-selected={tab === g} className={`btn text-xs ${tab === g ? "btn-gold" : ""}`} onClick={() => setTab(g)}>
                {g} ({groups[g].length})
              </button>
            ))}
          </div>
          <input className="field" placeholder="Buscar clube…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="grid gap-2 sm:grid-cols-3">
            {list.map((t) => (
              <label key={t} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                <span className="truncate">{t}</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  aria-label={`Força de ${t}`}
                  className="field w-20 shrink-0"
                  value={clubRating(s, t, preview)}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    update((d) => {
                      setClubRating(d, t, v);
                    });
                  }}
                />
              </label>
            ))}
            {list.length === 0 && <p className="text-sm text-muted-foreground">Nenhum clube encontrado.</p>}
          </div>
        </>
      )}
    </section>
  );
}
