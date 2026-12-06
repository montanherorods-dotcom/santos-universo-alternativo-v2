import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { CountryBadge } from "./CountryBadge";
import { PlayerModal } from "./SquadTab";
import { allFormerPlayers, savePlayerProfile, type Player } from "@/sim/engine";
import { useSim } from "@/sim/store";

/** Lista navegável de todos que já passaram pelo Santos; clique abre a ficha com a Tabela de Carreira. */
export function ExPlayersBank({ onRehire }: { onRehire?: (p: Player) => void }) {
  const { s, update } = useSim();
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<Player | null>(null);
  const all = allFormerPlayers(s);
  const list = all
    .filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (b.leftSeason ?? 0) - (a.leftSeason ?? 0) || a.name.localeCompare(b.name));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input aria-label="Buscar ex-atleta" className="field max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome" />
        <span className="text-sm font-semibold">{all.length} atletas</span>
      </div>
      {list.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">{all.length ? "Nenhum atleta encontrado na busca." : "O banco será preenchido automaticamente nas saídas, devoluções e temporadas importadas."}</p> : (
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <article key={p.id} className="rounded-md border border-border p-3 transition hover:border-gold">
              <button className="w-full text-left" onClick={() => setEdit(p)}>
                <p className="flex flex-wrap items-center gap-2 font-display text-lg uppercase">{p.name}<CountryBadge country={p.country} /></p>
                <p className="text-sm text-muted-foreground">{p.sector} · {p.cmPos || "—"} · {p.lastClub || "Clube não informado"}</p>
                <p className="text-xs text-muted-foreground">Saída: {p.leftSeason ?? "—"}{p.leftSemester ? ` · ${p.leftSemester}º semestre` : ""} · {p.career.length} linhas de carreira</p>
                <span className="mt-1 block text-xs font-semibold text-gold-deep">Abrir ficha / Editar carreira</span>
              </button>
              {onRehire && <button className="btn mt-3 w-full" onClick={() => onRehire(p)}><RotateCcw className="h-4 w-4" />Recontratar sem Duplicar</button>}
            </article>
          ))}
        </div>
      )}
      {edit && <PlayerModal p={edit} title={`Ficha de ${edit.name}`} onClose={() => setEdit(null)} onSave={(saved) => { update((d) => savePlayerProfile(d, saved)); return null; }} />}
    </div>
  );
}
