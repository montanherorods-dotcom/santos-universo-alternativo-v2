import { generateSeason } from "@/sim/engine";
import { useSim } from "@/sim/store";
import { RatingsEditor } from "./RatingsEditor";

export function SetupPanel() {
  const { s, update } = useSim();
  return (
    <div className="space-y-4">
      <div className="panel p-4">
        <h2 className="text-2xl uppercase">Antes de começar {s.season}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Ajuste os 27 representantes estaduais da Série C e o campeão europeu. Depois, inicie o ano para gerar todo o calendário.</p>
      </div>
      <section className="panel space-y-3 p-3">
        <h3 className="uppercase">Série C · Representantes estaduais</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {s.participants.scReps.map((r, i) => (
            <label key={r.uf} className="flex items-center gap-2 text-sm"><span className="w-7 font-semibold">{r.uf}</span>
              <input className="field" value={r.team} onChange={(e) => update((d) => { d.participants.scReps[i]!.team = e.target.value; })} /></label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Rebaixados da Série B: {s.participants.scReleg.join(", ")}</p>
        <h3 className="uppercase">Campeão Europeu</h3>
        <input className="field" value={s.participants.europe} onChange={(e) => update((d) => { d.participants.europe = e.target.value; })} />
      </section>
      <RatingsEditor />
      <button className="btn btn-gold w-full" disabled={s.participants.scReps.some((r) => !r.team.trim())} onClick={() => update((d) => generateSeason(d))}>
        Iniciar temporada {s.season}
      </button>
    </div>
  );
}
