import { SANTOS } from "@/sim/data";
import type { Fixture } from "@/sim/engine";

interface FixturePositions { home: number; away: number }

export function FixtureRow({ f, hidden, onClick, positions }: {
  f: Fixture;
  hidden: boolean;
  onClick?: (() => void) | undefined;
  positions?: FixturePositions | undefined;
}) {
  const santos = f.home === SANTOS || f.away === SANTOS;
  const score = f.skipped ? "dispensado" : hidden || !f.played ? "- x -" : `${f.hg} x ${f.ag}`;
  return (
    <button
      disabled={!onClick}
      onClick={onClick}
      className={`grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-md px-2 py-1.5 text-sm transition ${santos ? "bg-gold-soft font-semibold" : ""} ${onClick ? "hover:bg-muted" : "cursor-default"}`}
    >
      <span className="flex min-w-0 items-center justify-end gap-1.5 text-right">
        {positions && <span className="shrink-0 text-xs font-semibold text-muted-foreground">{positions.home}º</span>}
        <span className="truncate">{f.home}</span>
      </span>
      <span className="min-w-16 rounded bg-primary px-2 py-0.5 text-center font-display text-xs text-primary-foreground">
        {score}{!hidden && f.ph != null ? ` (${f.ph}-${f.pa} p)` : ""}
      </span>
      <span className="flex min-w-0 items-center justify-start gap-1.5 text-left">
        <span className="truncate">{f.away}</span>
        {positions && <span className="shrink-0 text-xs font-semibold text-muted-foreground">{positions.away}º</span>}
      </span>
    </button>
  );
}
