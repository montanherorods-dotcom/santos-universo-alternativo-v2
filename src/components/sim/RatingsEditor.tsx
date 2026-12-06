import { useState } from "react";
import { RATING_GROUPS, clubRating, ratingGroups, setClubRating, type RatingGroup, type RatingPreview } from "@/sim/engine";
import { useSim } from "@/sim/store";

export function RatingsEditor({ preview }: { preview?: RatingPreview } = {}) {
  const { s, update } = useSim();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<RatingGroup>("São Paulo");
  const [q, setQ] = useState("");
  const groups = ratingGroups(s, preview);
  const list = groups[tab].filter((t) => t.toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="panel space-y-3 p-3">
      <button type="button" className="btn w-full" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Fechar ajuste de forças" : "Ajustar Forças dos Clubes"}
      </button>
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
                <input type="number" min={1} max={99} aria-label={`Força de ${t}`} className="field w-20 shrink-0" value={clubRating(s, t, preview)}
                  onChange={(e) => { const v = Number(e.target.value); update((d) => { setClubRating(d, t, v); }); }} />
              </label>
            ))}
            {list.length === 0 && <p className="text-sm text-muted-foreground">Nenhum clube encontrado.</p>}
          </div>
        </>
      )}
    </section>
  );
}
