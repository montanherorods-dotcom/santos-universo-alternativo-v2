import { useState } from "react";
import { Button } from "@/components/ui/button";
import { careerYearsOverLimit, MAX_CLUBS_PER_YEAR, parseOgolCareerText, sortCareerRows, type CareerRow } from "@/sim/engine";
import { CareerTable } from "./CareerTable";

export function OgolCareerPaste({ existing, onConfirm, onCancel }: { existing: CareerRow[]; onConfirm: (rows: CareerRow[]) => void; onCancel: () => void }) {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<CareerRow[]>([]);
  const over = careerYearsOverLimit([...existing, ...rows]);
  return (
    <div className="mb-3 space-y-3 border-y border-border py-3">
      <label className="block text-sm font-semibold">Histórico do Ogol
        <textarea aria-label="Histórico do Ogol" className="field mt-1 min-h-28 resize-y font-mono text-sm" value={text} onChange={(e) => { setText(e.target.value); setRows(parseOgolCareerText(e.target.value)); }} />
      </label>
      {text.trim() && rows.length === 0 && <p role="alert" className="text-sm text-destructive">Nenhum registro reconhecido.</p>}
      {rows.length > 0 && <CareerTable label="Prévia do histórico Ogol" rows={rows} onChange={setRows} />}
      {over.length > 0 && <p role="alert" className="text-sm text-destructive">Máximo de {MAX_CLUBS_PER_YEAR} clubes por ano. Ajuste: {over.join(", ")}.</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={rows.length === 0 || over.length > 0} onClick={() => onConfirm(sortCareerRows([...existing, ...rows]))}>Adicionar à carreira</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  );
}