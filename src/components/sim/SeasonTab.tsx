import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { ARG_POOL, CONMEBOL_COUNTRY_POOLS, PAULISTA_A2_SUGGESTIONS, STATE_NAMES, STATE_PROMO_POOLS, STATE_REPS_2000 } from "@/sim/data";
import { COMP_NAMES, LAST_DATE, computeTransition, newSeason, nextParticipants, seasonFinished, type NewSeasonInput, type Comp, type ContinentalSlot, type State, type Transition } from "@/sim/engine";
import { ALL_OTHER_UFS, stateRelegated, suggestStatePromotions } from "@/sim/estaduais";
import { useSim } from "@/sim/store";
import { CountryBadge } from "./CountryBadge";
import { RatingsEditor } from "./RatingsEditor";

interface TransitionDraft {
  up: string[];
  stateUp: Record<string, string[]>;
  reps: { uf: string; team: string }[];
  europe: string;
  libSlots: ContinentalSlot[];
  merSlots: ContinentalSlot[];
  merPreSlots: ContinentalSlot[];
}

function loadDraft(key: string): TransitionDraft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<TransitionDraft>;
    if (Array.isArray(p.up) && Array.isArray(p.reps) && typeof p.europe === "string" && Array.isArray(p.libSlots) && Array.isArray(p.merSlots) && Array.isArray(p.merPreSlots)) {
      return { ...p, stateUp: p.stateUp ?? {} } as TransitionDraft;
    }
  } catch {}
  return null;
}

function SlotEditor({ title, subtitle, slots, onChange }: { title: string; subtitle: string; slots: ContinentalSlot[]; onChange: (idx: number, team: string) => void }) {
  const autoSlots = slots.map((slot, idx) => ({ slot, idx })).filter((x) => x.slot.auto);
  const manualSlots = slots.map((slot, idx) => ({ slot, idx })).filter((x) => !x.slot.auto);
  return (
    <section className="panel space-y-3 p-3">
      <div>
        <h3 className="uppercase">{title}</h3>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {autoSlots.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {autoSlots.map(({ slot, idx }) => (
            <div key={idx} className="flex items-center justify-between gap-2 rounded-md border border-gold bg-gold-soft px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase text-gold-deep">{slot.label} (Automático)</p>
                <p className="truncate font-semibold">{slot.team}</p>
              </div>
              <CountryBadge country={slot.country} />
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {manualSlots.map(({ slot, idx }) => (
          <label key={idx} className="flex flex-col gap-1 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
              <CountryBadge country={slot.country} />
              <span>{slot.label}</span>
            </span>
            <input className="field text-sm" list={"pool-" + slot.country} value={slot.team} onChange={(e) => onChange(idx, e.target.value)} />
          </label>
        ))}
      </div>
    </section>
  );
}
function TransitionForm({ s, t }: { s: State; t: Transition }) {
  const { replace } = useSim();
  const draftKey = "santos-sim-transition-draft-" + s.season;
  const defaultUp = () => PAULISTA_A2_SUGGESTIONS.filter((x) => !s.participants.pau.includes(x)).slice(0, 2);
  const defaultStateUp = () => t.statePromoSuggestions ?? suggestStatePromotions(s);
  const defaultReps = () => (t.autoScReps ?? s.participants.scReps).map((r) => ({ ...r }));

  const [up, setUp] = useState<string[]>(() => loadDraft(draftKey)?.up ?? defaultUp());
  const [stateUp, setStateUp] = useState<Record<string, string[]>>(() => {
    const saved = loadDraft(draftKey)?.stateUp;
    return saved && Object.keys(saved).length > 0 ? saved : defaultStateUp();
  });
  const [reps, setReps] = useState(() => loadDraft(draftKey)?.reps ?? defaultReps());
  const [europe, setEurope] = useState(() => loadDraft(draftKey)?.europe ?? s.participants.europe);
  const [libSlots, setLibSlots] = useState<ContinentalSlot[]>(() => loadDraft(draftKey)?.libSlots ?? t.libSlots.map((x) => ({ ...x })));
  const [merSlots, setMerSlots] = useState<ContinentalSlot[]>(() => loadDraft(draftKey)?.merSlots ?? t.merSlots.map((x) => ({ ...x })));
  const [merPreSlots, setMerPreSlots] = useState<ContinentalSlot[]>(() => loadDraft(draftKey)?.merPreSlots ?? t.merPreSlots.map((x) => ({ ...x })));

  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ up, stateUp, reps, europe, libSlots, merSlots, merPreSlots }));
    } catch {}
  }, [draftKey, up, stateUp, reps, europe, libSlots, merSlots, merPreSlots]);

  const resetDraft = () => {
    if (!confirm("Restaurar os valores automáticos desta virada?")) return;
    localStorage.removeItem(draftKey);
    setUp(defaultUp());
    setStateUp(defaultStateUp());
    setReps(defaultReps());
    setEurope(s.participants.europe);
    setLibSlots(t.libSlots.map((x) => ({ ...x })));
    setMerSlots(t.merSlots.map((x) => ({ ...x })));
    setMerPreSlots(t.merPreSlots.map((x) => ({ ...x })));
  };

  const updateSlot = (setter: Dispatch<SetStateAction<ContinentalSlot[]>>, idx: number, team: string) =>
    setter((prev) => prev.map((x, i) => (i === idx ? { ...x, team } : x)));

  const allContinental = [...libSlots, ...merSlots, ...merPreSlots].map((x) => x.team.trim());
  const hasDuplicates = new Set(allContinental.map((x) => x.toLowerCase())).size !== allContinental.length;
  const stateUpInvalid = ALL_OTHER_UFS.some((uf) => (stateUp[uf] ?? []).some((x) => !x.trim()));
  const invalid = up.some((x) => !x.trim()) || stateUpInvalid || reps.some((r) => !r.team.trim()) || !europe.trim() || allContinental.some((x) => !x) || hasDuplicates;

  const teamCountries: Record<string, string> = {};
  for (const slot of [...libSlots, ...merSlots, ...merPreSlots]) {
    if (slot.team.trim()) teamCountries[slot.team.trim()] = slot.country;
  }
  const cleanStateUp: Record<string, string[]> = {};
  for (const uf of ALL_OTHER_UFS) cleanStateUp[uf] = (stateUp[uf] ?? []).map((x) => x.trim());

  const input: NewSeasonInput = {
    paulistaUp: up.map((x) => x.trim()),
    stateUp: cleanStateUp,
    scReps: reps.map((r) => ({ ...r, team: r.team.trim() })),
    europe: europe.trim(),
    lib: libSlots.map((x) => x.team.trim()),
    mer: merSlots.map((x) => x.team.trim()),
    merPre: merPreSlots.map((x) => x.team.trim()),
    teamCountries,
  };
  const preview = { participants: nextParticipants(s, t, input), teamCountries };

  const submit = () => {
    if (!confirm("Encerrar a temporada e gerar o próximo ano?")) return;
    localStorage.removeItem(draftKey);
    replace(newSeason(s, input));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gold bg-gold-soft px-3 py-2 text-xs">
        <span className="font-semibold text-gold-deep">Auto-save ativo: suas edições desta tela ficam salvas mesmo se atualizar a página.</span>
        <button type="button" className="btn text-xs" onClick={resetDraft}>Restaurar Padrão</button>
      </div>
      <datalist id="pool-ARG">{ARG_POOL.map((c) => <option key={c} value={c} />)}</datalist>
      {Object.entries(CONMEBOL_COUNTRY_POOLS).map(([code, list]) => (
        <datalist key={code} id={"pool-" + code}>{list.map((c) => <option key={c} value={c} />)}</datalist>
      ))}
      <SlotEditor title={"Libertadores " + (s.season + 1) + " · 16 vagas"} subtitle="Classificados automáticos já preenchidos; edite os estrangeiros conforme o país." slots={libSlots} onChange={(idx, team) => updateSlot(setLibSlots, idx, team)} />
      <SlotEditor title={"Mercosul " + (s.season + 1) + " · Diretos nos Grupos (12 vagas)"} subtitle="2 do Brasil automáticos + 10 estrangeiros diretos (2 ARG + 8 países)." slots={merSlots} onChange={(idx, team) => updateSlot(setMerSlots, idx, team)} />
      <SlotEditor title={"Mercosul " + (s.season + 1) + " · Fase Preliminar (8 vagas)"} subtitle="1 representante obrigatório de cada um dos 8 países fora Brasil e Argentina." slots={merPreSlots} onChange={(idx, team) => updateSlot(setMerPreSlots, idx, team)} />
      <section className="panel space-y-3 p-3">
        <h3 className="uppercase">Promovidos da A2 Paulista</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {[0, 1].map((i) => <input key={i} className="field" list="a2" value={up[i] ?? ""} onChange={(e) => setUp(up.map((x, j) => (j === i ? e.target.value : x)))} />)}
        </div>
        <datalist id="a2">{PAULISTA_A2_SUGGESTIONS.map((x) => <option key={x} value={x} />)}</datalist>

        <details className="rounded-md border border-border p-2.5">
          <summary className="cursor-pointer text-sm font-semibold uppercase text-gold-deep">
            Acesso dos Demais Estaduais (26 UFs · Sugeridos automaticamente)
          </summary>
          <p className="mt-1 text-xs text-muted-foreground">2 promovidos em MG e 1 promovido no RJ, RS e demais estados no lugar dos rebaixados.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {ALL_OTHER_UFS.map((uf) => {
              const rel = s.fixtures.some((f) => f.comp === "EST") ? stateRelegated(s, uf) : [];
              const slots = stateUp[uf] ?? [];
              return (
                <div key={uf} className="rounded border border-border/70 p-2 text-xs">
                  <p className="font-semibold">{uf} · {STATE_NAMES[uf]}</p>
                  {rel.length > 0 && <p className="text-[11px] text-destructive">Cai: {rel.join(", ")}</p>}
                  <datalist id={"promo-" + uf}>{(STATE_PROMO_POOLS[uf] ?? []).map((c) => <option key={c} value={c} />)}</datalist>
                  <div className="mt-1 space-y-1">
                    {slots.map((val, idx) => (
                      <input
                        key={idx}
                        className="field py-1 text-xs"
                        list={"promo-" + uf}
                        value={val}
                        onChange={(e) => setStateUp((prev) => ({ ...prev, [uf]: (prev[uf] ?? []).map((x, j) => (j === idx ? e.target.value : x)) }))}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </details>

        <h3 className="uppercase">Campeão Europeu (Mundial)</h3>
        <input className="field" value={europe} onChange={(e) => setEurope(e.target.value)} />
        <h3 className="uppercase">27 representantes estaduais da Série C (Auto-preenchidos pelo melhor colocado)</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {reps.map((r, i) => (
            <label key={r.uf} className="flex items-center gap-2 text-sm"><span className="w-7 font-semibold">{r.uf}</span>
              <input className="field" placeholder={STATE_REPS_2000.find((x) => x.uf === r.uf)?.team} value={r.team} onChange={(e) => setReps(reps.map((x, j) => (j === i ? { ...x, team: e.target.value } : x)))} /></label>
          ))}
        </div>
      </section>
      {hasDuplicates && <p className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm font-semibold text-destructive">Há clubes repetidos entre Libertadores e Mercosul.</p>}
      <RatingsEditor preview={preview} />
      <button className="btn btn-gold w-full" disabled={invalid} onClick={submit}>Encerrar Temporada e Gerar Próximo Ano</button>
    </div>
  );
}

export function SeasonTab() {
  const { s } = useSim();
  const done = seasonFinished(s);
  const t = done ? computeTransition(s) : null;
  const List = ({ title, items }: { title: string; items: string[] }) => (
    <div className="panel p-3"><p className="mb-1 text-xs font-semibold uppercase text-gold-deep">{title}</p><p className="text-sm">{items.join(", ") || "—"}</p></div>
  );
  return (
    <div className="space-y-4">
      <h2 className="text-2xl uppercase">Virada de Temporada {s.season} → {s.season + 1}</h2>
      {!done && <p className="panel p-4 text-sm">A temporada termina na Data {LAST_DATE}. Datas liberadas: {s.revealed}/{LAST_DATE}.</p>}
      {t && (
        <>
          <div className="grid gap-2 md:grid-cols-3">
            {(Object.entries(t.champs) as [Comp, string][]).map(([c, w]) => <List key={c} title={"Campeão " + COMP_NAMES[c]} items={[w]} />)}
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            <List title="Caem do Paulista" items={t.relPau} />
            <List title="Caem da Série A" items={t.relA} />
            <List title="Sobem da Série B" items={t.upB} />
            <List title="Caem da Série B" items={t.relB} />
            <List title="Sobem da Série C" items={t.upC} />
          </div>
          <TransitionForm key={s.season + "-" + s.revealed} s={s} t={t} />
        </>
      )}
    </div>
  );
}
