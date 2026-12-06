import { useState } from "react";
import { ArrowRightLeft, RotateCcw, UserCheck, UserMinus } from "lucide-react";
import { resolvePendingLoan, type LoanDecisionItem, type Player } from "@/sim/engine";
import { useSim } from "@/sim/store";
import { CountryBadge } from "./CountryBadge";

function LoanDecisionCard({ item, player }: { item: LoanDecisionItem; player: Player }) {
  const { s, replace } = useSim();
  const [club, setClub] = useState(item.club);
  const [error, setError] = useState<string | null>(null);
  const incoming = item.direction === "in";

  const decide = (action: "renew" | "buy" | "other_club" | "return_origin" | "exit_permanent" | "keep") => {
    const draft = structuredClone(s);
    const result = resolvePendingLoan(draft, { playerId: player.id, action, club: club.trim() });
    if (!result.ok) { setError(result.error); return; }
    replace(draft);
  };

  return (
    <article className="rounded-md border border-gold bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex flex-wrap items-center gap-2 font-display text-lg uppercase">
            {player.name}<CountryBadge country={player.country} />
          </p>
          <p className="text-sm text-muted-foreground">
            {incoming ? `Empréstimo pelo ${item.club || "clube de origem"}` : `Empréstimo ao ${item.club}`} encerrado após o {item.endedSemester}º semestre de {item.endedSeason}.
          </p>
        </div>
        <span className="rounded bg-gold-soft px-2 py-1 text-xs font-semibold text-gold-deep">Decisão de vínculo</span>
      </div>
      <label className="mt-3 block text-xs font-semibold text-muted-foreground">
        Clube para nova negociação ou saída (quando aplicável)
        <input className="field mt-1" value={club} onChange={(e) => setClub(e.target.value)} aria-label={`Clube para decisão de ${player.name}`} />
      </label>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn btn-gold" onClick={() => decide("renew")}><RotateCcw className="h-4 w-4" />Renovar (+6 meses)</button>
        {incoming ? (
          <>
            <button className="btn" onClick={() => decide("buy")}><UserCheck className="h-4 w-4" />Contratar em Definitivo</button>
            <button className="btn" onClick={() => decide("return_origin")}><UserMinus className="h-4 w-4" />Devolver ao Clube de Origem</button>
          </>
        ) : (
          <>
            <button className="btn" onClick={() => decide("other_club")}><ArrowRightLeft className="h-4 w-4" />Emprestar para Outro Clube</button>
            <button className="btn" onClick={() => decide("exit_permanent")}><UserMinus className="h-4 w-4" />Saída Definitiva</button>
            <button className="btn" onClick={() => decide("keep")}><UserCheck className="h-4 w-4" />Manter no Santos</button>
          </>
        )}
      </div>
    </article>
  );
}

export function LoanDecisions() {
  const { s } = useSim();
  const items = (s.pendingLoans ?? []).filter((item) => s.players.some((p) => p.id === item.playerId));
  if (items.length === 0) return null;
  return (
    <section className="panel space-y-3 border-gold bg-gold-soft p-3" aria-label="Empréstimos encerrados">
      <div>
        <h3 className="uppercase text-gold-deep">Virada de semestre · Empréstimos encerrados</h3>
        <p className="text-sm text-muted-foreground">Os empréstimos duram 6 meses. Escolha o destino de cada atleta para o próximo semestre.</p>
      </div>
      {items.map((item) => {
        const player = s.players.find((p) => p.id === item.playerId)!;
        return <LoanDecisionCard key={item.playerId} item={item} player={player} />;
      })}
    </section>
  );
}
