import { useState } from "react";
import { Merge } from "lucide-react";
import { mergePlayers, type Player } from "@/sim/engine";
import { useSim } from "@/sim/store";
import { Modal } from "./Modal";

export function MergePlayersModal({ onClose }: { onClose: () => void }) {
  const { s, replace } = useSim();
  const seen = new Set<string>();
  const list: (Player & { where: string })[] = [];

  for (const p of s.players) {
    seen.add(p.id);
    list.push({ ...p, where: "Elenco" });
  }
  for (const p of s.exPlayers ?? []) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      list.push({ ...p, where: "Ex-atleta" });
    }
  }
  for (const h of [...s.history].sort((a, b) => b.season - a.season)) {
    for (const p of h.playersSnapshot ?? []) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        list.push({ ...p, where: `Histórico ${h.season}` });
      }
    }
  }

  const all = list.sort((a, b) => a.name.localeCompare(b.name));
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [primary, setPrimary] = useState<"a" | "b">("a");
  const [error, setError] = useState<string | null>(null);
  const label = (p: Player & { where: string }) => `${p.name || "Sem nome"} · nº ${p.number} · ${p.birthYear} · ${p.where}`;
  const pa = all.find((p) => p.id === a);
  const pb = all.find((p) => p.id === b);

  const submit = () => {
    if (!pa || !pb) return;
    const main = primary === "a" ? pa : pb;
    const dup = primary === "a" ? pb : pa;
    if (!confirm(`Unificar "${dup.name}" em "${main.name}"? A ficha "${dup.name}" será removida.`)) return;
    const draft = structuredClone(s);
    const r = mergePlayers(draft, main.id, dup.id);
    if (!r.ok) { setError(r.error ?? "Não foi possível unificar."); return; }
    replace(draft);
    alert(`Fichas unificadas em "${main.name}".`);
    onClose();
  };

  const pick = (value: string, set: (v: string) => void, aria: string, exclude: string) => (
    <select aria-label={aria} className="field mt-1" value={value} onChange={(e) => { set(e.target.value); setError(null); }}>
      <option value="">Selecione…</option>
      {all.filter((p) => p.id !== exclude).map((p) => <option key={p.id} value={p.id}>{label(p)}</option>)}
    </select>
  );

  return (
    <Modal title="Unificar Atletas Duplicados" onClose={onClose}>
      <div className="space-y-3 text-sm">
        <p className="text-muted-foreground">Partidas, súmulas, gols, cartões, lesões e a Tabela de Carreira da ficha secundária passam para a principal. Depois a duplicata é removida.</p>
        <label className="block font-semibold">Cadastro A{pick(a, setA, "Cadastro A", b)}</label>
        <label className="block font-semibold">Cadastro B{pick(b, setB, "Cadastro B", a)}</label>
        {pa && pb && (
          <fieldset className="rounded-md border border-border p-3">
            <legend className="px-1 font-semibold">Ficha principal (prevalece)</legend>
            <label className="flex items-center gap-2"><input type="radio" checked={primary === "a"} onChange={() => setPrimary("a")} />{pa.name} ({pa.where})</label>
            <label className="flex items-center gap-2"><input type="radio" checked={primary === "b"} onChange={() => setPrimary("b")} />{pb.name} ({pb.where})</label>
          </fieldset>
        )}
        {error && <p role="alert" className="rounded-md border border-destructive bg-destructive/10 p-3 font-semibold text-destructive">{error}</p>}
        <button className="btn btn-gold w-full" disabled={!pa || !pb} onClick={submit}><Merge className="h-4 w-4" />Unificar Fichas</button>
      </div>
    </Modal>
  );
}
