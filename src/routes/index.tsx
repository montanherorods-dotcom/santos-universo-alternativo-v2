import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Globe, History, RotateCcw, Upload } from "lucide-react";
import { SimProvider, useSim } from "@/sim/store";
import { importHistoricalBackup, normalizeState } from "@/sim/engine";
import { parseHistoricalGoalsCsv } from "@/sim/historicalGoals";
import { buildSeason2000State } from "@/sim/season2000Reset";
import { CalendarTab } from "@/components/sim/CalendarTab";
import { StandingsTab } from "@/components/sim/StandingsTab";
import { SquadTab } from "@/components/sim/SquadTab";
import { TransfersTab } from "@/components/sim/TransfersTab";
import { StatsTab } from "@/components/sim/StatsTab";
import { SeasonTab } from "@/components/sim/SeasonTab";
import { SetupPanel } from "@/components/sim/SetupPanel";
import { WorldNavProvider, useWorldNav } from "@/components/sim/WorldNavContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Simulador Santos FC · Universo Alternativo 2000" },
      { name: "description", content: "Simulador de futebol do universo alternativo base 2000: calendário, súmulas, elenco e virada de temporada do Santos." },
      { property: "og:title", content: "Simulador Santos FC · Universo Alternativo 2000" },
      { property: "og:description", content: "Gerencie todas as competições de 2000 com foco no Santos FC." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <SimProvider>
      <WorldNavProvider>
        <App />
      </WorldNavProvider>
    </SimProvider>
  ),
});

const TABS = ["Calendário & Jogos", "Classificação & Chaves", "Elenco Santos", "Transferências", "Estatísticas", "Virada de Temporada"];

function App() {
  const { s, update, replace } = useSim();
  const { openDirectory } = useWorldNav();
  const [tab, setTab] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const histFile = useRef<HTMLInputElement>(null);
  const goalsCsvFile = useRef<HTMLInputElement>(null);

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `santos-sim-${s.season}.json`; a.click(); URL.revokeObjectURL(url);
  };
  const importJson = async (f: File) => {
    try { const d = normalizeState(JSON.parse(await f.text())); replace(d); alert("Backup importado!"); }
    catch { alert("Arquivo de backup inválido."); }
  };
  const importHistoryJson = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text()) as unknown;
      const { state, importedSeasons } = importHistoricalBackup(s, parsed);
      replace(state);
      alert(`Temporada(s) histórica(s) importada(s): ${importedSeasons.join(", ")}!`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Arquivo histórico inválido.");
    }
  };
  const importGoalsCsv = async (f: File) => {
    try {
      const buf = await f.arrayBuffer();
      let text = new TextDecoder("utf-8").decode(buf);
      if (text.includes("\uFFFD")) {
        text = new TextDecoder("iso-8859-1").decode(buf);
      }
      const tempState = { ...s, histGoalsDb: { entries: [], usedKeys: {} } } as typeof s;
      const count = parseHistoricalGoalsCsv(tempState, text);
      if (count > 0) {
        update((d) => { parseHistoricalGoalsCsv(d, text); });
      }
      alert(`${count} partidas históricas (70s → 00s) carregadas com sucesso!`);
    } catch (err) {
      alert(`Erro ao ler CSV: ${err instanceof Error ? err.message : String(err)}`);
    }
  };
  const resetTo2000 = () => {
    if (!confirm("Retroceder para a temporada 2000 com os clubes oficiais de 2000 (mantendo seus atletas, paralelos Ogol e gols históricos)?")) return;
    replace(buildSeason2000State(s));
    setTab(0);
    alert("Temporada 2000 iniciada com sucesso (atletas e gols históricos preservados)!");
  };

  return (
    <div className="min-h-screen">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-gold">Universo Alternativo · Base 2000</p>
            <h1 className="text-2xl uppercase sm:text-3xl">Simulador Santos FC <span className="text-gold">{s.season}</span></h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-gold" onClick={openDirectory}><Globe className="h-4 w-4" />Clubes & Atletas (Ogol)</button>
            <button className="btn" onClick={() => goalsCsvFile.current?.click()}><FileSpreadsheet className="h-4 w-4" />Importar Gols 70s (CSV)</button>
            <button className="btn" onClick={resetTo2000}><RotateCcw className="h-4 w-4" />Voltar p/ 2000</button>
            <button className="btn btn-gold" onClick={exportJson}><Download className="h-4 w-4" />Exportar Backup (JSON)</button>
            <button className="btn" onClick={() => file.current?.click()}><Upload className="h-4 w-4" />Importar Backup</button>
            <button className="btn" onClick={() => histFile.current?.click()}><History className="h-4 w-4" />Importar Temporada Histórica (JSON)</button>
            <input ref={file} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importJson(f); e.target.value = ""; }} />
            <input ref={histFile} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importHistoryJson(f); e.target.value = ""; }} />
            <input ref={goalsCsvFile} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importGoalsCsv(f); e.target.value = ""; }} />
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)} className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold ${tab === i ? "border-gold text-gold" : "border-transparent text-primary-foreground/70"}`}>{t}</button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {!s.started && tab !== 2 && tab !== 3 ? <SetupPanel /> : [<CalendarTab key={0} />, <StandingsTab key={1} />, <SquadTab key={2} />, <TransfersTab key={3} />, <StatsTab key={4} />, <SeasonTab key={5} />][tab]}
      </main>
    </div>
  );
}
