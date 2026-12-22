import { createContext, useContext, useState, type ReactNode } from "react";
import type { Fixture, Semester, Sumula } from "@/sim/engine";
import { useSim } from "@/sim/store";
import { allKnownClubs, ensureWorldDb, saveGlobalSumula, sumulaForFixture } from "@/sim/worldDb";
import { AthleteModal } from "./AthleteModal";
import { ClubModal } from "./ClubModal";

interface WorldNavCtx {
  openClub: (club: string, year?: number, semester?: Semester, subTab?: string) => void;
  openAthlete: (athleteId: string, year?: number, semester?: Semester) => void;
  openGlobalSumula: (fixture: Fixture) => void;
  openDirectory: () => void;
}

const Ctx = createContext<WorldNavCtx | null>(null);

export function WorldNavProvider({ children }: { children: ReactNode }) {
  const { s, update } = useSim();
  const [clubModal, setClubModal] = useState<{ club: string; year?: number; semester?: Semester; tab?: string } | null>(null);
  const [athleteModal, setAthleteModal] = useState<{ id: string; year?: number; semester?: Semester } | null>(null);
  const [sumulaFixture, setSumulaFixture] = useState<Fixture | null>(null);
  const [dirOpen, setDirOpen] = useState(false);
  const [dirQuery, setDirQuery] = useState("");

  const openClub = (club: string, year?: number, semester?: Semester, tab?: string) => {
    setDirOpen(false);
    setClubModal({ club, year, semester, tab });
  };
  const openAthlete = (id: string, year?: number, semester?: Semester) => {
    setDirOpen(false);
    setAthleteModal({ id, year, semester });
  };
  const openGlobalSumula = (fixture: Fixture) => setSumulaFixture(fixture);
  const openDirectory = () => setDirOpen(true);

  const handleGlobalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("input, select, a, textarea, [role='dialog']")) return;
    const btn = target.closest("button");
    const rawText = (btn ? target.textContent : target.textContent) ?? "";
    const text = rawText.replace(/^\d+º\s*/, "").trim();
    if (!text || text.length < 3 || text.length > 36) return;
    const clubs = allKnownClubs(s);
    if (clubs.includes(text)) {
      if (btn) e.stopPropagation();
      openClub(text);
    }
  };

  return (
    <Ctx.Provider value={{ openClub, openAthlete, openGlobalSumula, openDirectory }}>
      <div onClick={handleGlobalClick}>{children}</div>

      {dirOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" onClick={() => setDirOpen(false)}>
          <div className="panel max-h-[85vh] w-full max-w-2xl overflow-y-auto p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-bold uppercase text-gold-deep">Enciclopédia · Clubes & Atletas (Ogol)</h3>
              <button onClick={() => setDirOpen(false)} className="btn py-1 text-xs">Fechar</button>
            </div>
            <div className="flex gap-2">
              <input className="field flex-1" placeholder="Buscar clube (Brasil ou Exterior)..." value={dirQuery} onChange={(e) => setDirQuery(e.target.value)} />
              <button onClick={() => openAthlete(crypto.randomUUID())} className="btn btn-gold text-xs">+ Novo Atleta (Ogol)</button>
            </div>
            <div className="grid max-h-96 gap-1.5 overflow-y-auto sm:grid-cols-2 text-xs">
              {allKnownClubs(s)
                .filter((c) => c.toLowerCase().includes(dirQuery.trim().toLowerCase()))
                .slice(0, 80)
                .map((c) => (
                  <button key={c} onClick={() => openClub(c)} className="rounded border border-border/60 px-2.5 py-1.5 text-left font-semibold hover:bg-muted/40">
                    {c}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {clubModal && (
        <ClubModal
          club={clubModal.club}
          initialYear={clubModal.year}
          initialSemester={clubModal.semester}
          initialTab={clubModal.tab}
          onClose={() => setClubModal(null)}
          onOpenClub={(c, y, sem, t) => openClub(c, y, sem, t)}
          onOpenAthlete={(id, y, sem) => openAthlete(id, y, sem)}
          onOpenSumula={(fx) => openGlobalSumula(fx)}
        />
      )}

      {athleteModal && (
        <AthleteModal
          athleteId={athleteModal.id}
          initialYear={athleteModal.year}
          initialSemester={athleteModal.semester}
          onClose={() => setAthleteModal(null)}
          onOpenClub={(c, y, sem, t) => openClub(c, y, sem, t)}
        />
      )}

      {sumulaFixture && (
        <GlobalSumulaEditor
          fixture={sumulaFixture}
          onClose={() => setSumulaFixture(null)}
          onSave={(sm) => {
            update((d) => saveGlobalSumula(d, sumulaFixture.id, sm));
            setSumulaFixture(null);
          }}
        />
      )}
    </Ctx.Provider>
  );
}
function GlobalSumulaEditor({ fixture, onClose, onSave }: { fixture: Fixture; onClose: () => void; onSave: (sm: Sumula) => void }) {
  const { s } = useSim();
  const wdb = ensureWorldDb(s);
  const existing = sumulaForFixture(s, fixture.id);
  const sem: Semester = fixture.date <= 27 ? 1 : 2;

  const matchAthletes = wdb.athletes.filter((a) =>
    a.career.some((c) => c.year === s.season && c.semester === sem && (c.club === fixture.home || c.club === fixture.away)),
  );

  const [starters, setStarters] = useState<string[]>(existing?.starters ?? []);
  const [subs, setSubs] = useState<string[]>(existing?.subs ?? []);
  const [goals, setGoals] = useState<Record<string, number>>(existing?.goals ?? {});
  const [yellows, setYellows] = useState<string[]>(existing?.yellows ?? []);
  const [reds, setReds] = useState<string[]>(existing?.reds ?? []);

  const toggle = (list: string[], setList: (v: string[]) => void, id: string) =>
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" onClick={onClose}>
      <div className="panel max-h-[90vh] w-full max-w-3xl overflow-y-auto p-4 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border pb-2">
          <div>
            <h3 className="text-base font-bold uppercase text-gold-deep">Súmula · {fixture.home} {fixture.hg ?? "—"} x {fixture.ag ?? "—"} {fixture.away}</h3>
            <p className="text-muted-foreground">Data {fixture.date} · {fixture.comp}</p>
          </div>
          <button onClick={onClose} className="btn py-1">Fechar</button>
        </div>

        {matchAthletes.length === 0 ? (
          <p className="text-muted-foreground">Nenhum atleta cadastrado no elenco de {fixture.home} ou {fixture.away} para {s.season}/{sem}º sem. Abra a página do clube para importar o elenco do Ogol primeiro.</p>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-1">Atleta</th><th className="p-1">Clube</th><th className="p-1">Tit</th><th className="p-1">Res</th><th className="p-1">Gols</th><th className="p-1">CA</th><th className="p-1">CV</th></tr></thead>
            <tbody>
              {matchAthletes.map((a) => {
                const slot = a.career.find((c) => c.year === s.season && c.semester === sem && (c.club === fixture.home || c.club === fixture.away));
                return (
                  <tr key={a.id} className="border-b border-border/40">
                    <td className="p-1 font-semibold">{a.name70s || a.name00s}</td>
                    <td className="p-1">{slot?.club}</td>
                    <td className="p-1"><input type="checkbox" checked={starters.includes(a.id)} onChange={() => toggle(starters, setStarters, a.id)} /></td>
                    <td className="p-1"><input type="checkbox" checked={subs.includes(a.id)} onChange={() => toggle(subs, setSubs, a.id)} /></td>
                    <td className="p-1"><input type="number" min={0} className="field w-12 py-0.5" value={goals[a.id] ?? 0} onChange={(e) => setGoals((g) => ({ ...g, [a.id]: Number(e.target.value) || 0 }))} /></td>
                    <td className="p-1"><input type="checkbox" checked={yellows.includes(a.id)} onChange={() => toggle(yellows, setYellows, a.id)} /></td>
                    <td className="p-1"><input type="checkbox" checked={reds.includes(a.id)} onChange={() => toggle(reds, setReds, a.id)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="flex justify-end gap-2 border-t border-border pt-2">
          <button onClick={onClose} className="btn">Cancelar</button>
          <button onClick={() => onSave({ starters, subs, goals, yellows, reds })} className="btn btn-gold">Salvar Súmula</button>
        </div>
      </div>
    </div>
  );
}

export function useWorldNav() {
  const c = useContext(Ctx);
  if (!c) throw new Error("WorldNavProvider ausente");
  return c;
}
