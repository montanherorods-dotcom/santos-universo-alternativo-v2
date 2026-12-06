import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Handshake, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatLoanClub, moveCareerRow, parseLoanClub, sortCareerRows, type CareerRow } from "@/sim/engine";

function ClubInput({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const loan = parseLoanClub(value);
  const [editing, setEditing] = useState(false);
  const [parent, setParent] = useState("");
  return (
    <div className="min-w-44">
      <div className="flex items-center gap-1">
        <input aria-label={label} className={`field min-w-0 ${loan ? "font-semibold text-gold-deep" : ""}`} value={value} onChange={(e) => onChange(e.target.value)} />
        <Button type="button" variant="ghost" size="icon" aria-label={`Empréstimo: ${label}`} title="Empréstimo" aria-expanded={editing} onClick={() => { setParent(loan?.parentClub ?? ""); setEditing(!editing); }}><Handshake /></Button>
      </div>
      {editing && (
        <div className="my-1 space-y-1">
          <label className="text-xs">Clube detentor<input aria-label={`Clube detentor: ${label}`} className="field" value={parent} onChange={(e) => setParent(e.target.value)} /></label>
          <div className="flex flex-wrap gap-1">
            <Button type="button" variant="outline" size="icon" title="Confirmar empréstimo" aria-label={`Confirmar empréstimo: ${label}`} disabled={!parent.trim() || !value.trim()} onClick={() => { onChange(formatLoanClub(loan?.club ?? value, parent)); setEditing(false); }}><Check /></Button>
            <Button type="button" variant="ghost" size="icon" title="Cancelar" aria-label={`Cancelar empréstimo: ${label}`} onClick={() => setEditing(false)}><X /></Button>
            {loan && <Button type="button" variant="outline" size="sm" onClick={() => { onChange(loan.club); setEditing(false); }}>Remover empréstimo</Button>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Campo de gols que aceita sinal de menos (goleiros registram gols sofridos como saldo negativo). */
function GoalsInput({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  const [text, setText] = useState(String(value));
  const shown = Number(text) === value || (text === "-" && value === 0) || (text === "" && value === 0) ? text : String(value);
  return <input aria-label={label} className="field w-16 text-center" inputMode="text" value={shown} onChange={(e) => { const v = e.target.value.replace(/[^\d-]/g, "").replace(/(?!^)-/g, ""); setText(v); const n = Number(v); onChange(Number.isFinite(n) ? Math.trunc(n) : 0); }} onBlur={() => setText(String(value))} />;
}

export function CareerTable({ rows, onChange, label = "Carreira" }: { rows: CareerRow[]; onChange: (rows: CareerRow[]) => void; label?: string }) {
  return (
    <div className="overflow-x-auto">
      <table aria-label={label} className="w-full text-sm">
        <thead className="text-xs uppercase text-muted-foreground"><tr><th className="text-left">Ano</th><th className="text-left">Clube</th><th>J</th><th>G</th><th /></tr></thead>
        <tbody>{rows.map((row, i) => {
          const set = (key: keyof CareerRow, value: string | number) => onChange(rows.map((r, j) => j === i ? { ...r, [key]: value } : r));
          return (
            <tr key={i}>
              <td className="align-top"><input aria-label={`Ano da linha ${i + 1}`} className="field w-20" value={row.year} onChange={(e) => set("year", Number(e.target.value) || 0)} onBlur={() => onChange(sortCareerRows(rows))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} /></td>
              <td className="align-top"><ClubInput label={`Clube da linha ${i + 1}`} value={row.club} onChange={(v) => set("club", v)} /></td>
              <td className="align-top"><input aria-label={`Jogos da linha ${i + 1}`} className="field w-14 text-center" value={row.j} onChange={(e) => set("j", Number(e.target.value) || 0)} /></td>
              <td className="align-top"><GoalsInput label={`Gols da linha ${i + 1}`} value={row.g} onChange={(n) => set("g", n)} /></td>
              <td className="align-top"><div className="flex">
                <Button type="button" variant="ghost" size="icon" className="h-9 w-7" aria-label="Subir linha" title="Subir" disabled={!rows.slice(0, i).some((r) => r.year === row.year)} onClick={() => onChange(moveCareerRow(rows, i, "up"))}><ArrowUp /></Button>
                <Button type="button" variant="ghost" size="icon" className="h-9 w-7" aria-label="Descer linha" title="Descer" disabled={!rows.slice(i + 1).some((r) => r.year === row.year)} onClick={() => onChange(moveCareerRow(rows, i, "down"))}><ArrowDown /></Button>
                <Button type="button" variant="ghost" size="icon" className="h-9 w-7 text-destructive" aria-label="Remover linha" title="Remover linha" onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div></td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}