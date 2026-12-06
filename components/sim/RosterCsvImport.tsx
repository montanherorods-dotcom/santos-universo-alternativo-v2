import { useRef, useState } from "react";
import { Download, Upload, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decodeRosterCsv, importRosterRows, parseRosterCsv, rosterCsvTemplate, type RosterPreview } from "@/sim/roster-csv";
import { useSim } from "@/sim/store";
import { Modal } from "./Modal";
import { CountryBadge } from "./CountryBadge";

export function RosterCsvImport({ season }: { season: number }) {
  const { s, replace } = useSim();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<RosterPreview | null>(null);
  const [importSeason, setImportSeason] = useState(season);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const download = () => {
    const url = URL.createObjectURL(new Blob([rosterCsvTemplate()], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "modelo-excel-elenco.csv"; a.click(); URL.revokeObjectURL(url);
  };
  const read = async (file: File) => {
    setError(""); setNotice(""); setImportSeason(season);
    try { setPreview(parseRosterCsv(decodeRosterCsv(await file.arrayBuffer()), season)); }
    catch { setError("Não foi possível ler a planilha CSV."); }
  };
  const invalid = !preview || preview.errors.length > 0 || preview.rows.length === 0 || preview.rows.some((r) => r.errors.length > 0);
  return <>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={download}><Download />Baixar Modelo Excel de Elenco</Button>
      <Button variant="outline" onClick={() => input.current?.click()}><Upload />Importar Planilha Excel de Elenco</Button>
      <input ref={input} aria-label="Planilha CSV de elenco" type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void read(f); e.target.value = ""; }} />
    </div>
    {notice && <p role="status" className="text-sm text-gold-deep">{notice}</p>}
    {error && !preview && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {preview && <Modal title={`Prévia da importação · ${importSeason}`} onClose={() => setPreview(null)} wide>
      <p className="mb-3 font-semibold">{preview.rows.length} atletas · Temporada {importSeason}</p>
      {preview.errors.map((message, i) => <p key={i} role="alert" className="mb-2 text-sm text-destructive">{message}</p>)}
      <div className="space-y-3">
        {preview.rows.map((r) => <article key={r.player.id} className="rounded-md border border-border p-3">
          <div className="flex flex-wrap items-center gap-2 font-semibold"><span>{String(r.player.number).padStart(2, "0")} · {r.player.name || "Sem nome"}</span><CountryBadge country={r.player.country} /><span className="ml-auto text-sm">Linha {r.line}</span></div>
          <p className="mt-1 text-sm">{r.semester}º Semestre · {r.loan ? "Empréstimo" : "Definitivo"} · Origem: {r.origin}</p>
          <p className="text-sm text-muted-foreground">{r.player.paralelo || "—"} · {r.player.birthYear} · {r.player.sector} · {r.player.cmPos || "—"}</p>
          {r.player.career.length > 0 && <div className="mt-2 overflow-x-auto"><table className="w-full text-sm" aria-label={`Carreira de ${r.player.name}`}><thead><tr className="text-muted-foreground"><th className="text-left">Ano</th><th className="text-left">Clube</th><th>J</th><th>G</th></tr></thead><tbody>{r.player.career.map((c, i) => <tr key={i}><td>{c.year}</td><td>{c.club}</td><td className="text-center">{c.j}</td><td className="text-center">{c.g}</td></tr>)}</tbody></table></div>}
          {r.errors.map((message, i) => <p key={i} role="alert" className="mt-1 text-sm text-destructive">{message}</p>)}
        </article>)}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => setPreview(null)}>Cancelar</Button>
        <Button disabled={invalid} onClick={() => {
          const result = importRosterRows(s, importSeason, preview);
          if (!result.ok) { setError(result.error); return; }
          replace(result.state); setPreview(null); setError(""); setNotice(`${result.count} atletas e entradas importados em ${importSeason}.`);
        }}><Check />Confirmar importação de {preview.rows.length} atletas</Button>
      </div>
    </Modal>}
  </>;
}