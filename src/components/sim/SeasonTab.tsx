import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { ARG_POOL, CONMEBOL_COUNTRY_POOLS, PAULISTA_A2_SUGGESTIONS, STATE_REPS_2000 } from "@/sim/data";
import { COMP_NAMES, LAST_DATE, computeTransition, newSeason, nextParticipants, seasonFinished, type NewSeasonInput, type Comp, type ContinentalSlot, type State, type Transition } from "@/sim/engine";
import { useSim } from "@/sim/store";
import { CountryBadge } from "./CountryBadge";
import { RatingsEditor } from "./RatingsEditor";

interface TransitionDraft {
  up: string[];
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
    const parsed = JSON.parse(raw) as Partial<TransitionDraft>;
    if (
      Array.isArray(parsed.up) &&
      Array.isArray(parsed.reps) &&
      typeof parsed.europe === "string" &&
      Array.isArray(parsed.libSlots) &&
      Array.isArray(parsed.merSlots) &&
      Array.isArray(parsed.merPreSlots)
    ) {
      return parsed as TransitionDraft;
    }
  } catch {
    // Ignora rascunho inválido
  }
  return null;
}

function SlotEditor({
  title,
  subtitle,
  slots,
  onChange,
}: {
  title: string;
  subtitle: string;
  slots: ContinentalSlot[];
  onChange: (idx: number, team: string) => void;
}) {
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
        {manualSlots.map(({ slot, idx }) => {
          const listId = `pool-${slot.country}`;
          return (
            <label key={idx} className="flex flex-col gap-1 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                <CountryBadge country={slot.country} />
                <span>{slot.label}</span>
              </span>
              <input
                className="field text-sm"
                list={listId}
                aria-label={`${title} - ${slot.label}`}
                value={slot.team}
                onChange={(e) => onChange(idx, e.target.value)}
              />
            </label>
          );
        })}
      </div>
    </section>
  );
}

function TransitionForm({ s, t }: { s: State; t: Transition }) {
  const { replace } = useSim();
  const draftKey = `santos-sim-transition-draft-${s.season}`;

  const defaultUp = () => PAULISTA_A2_SUGGESTIONS.filter((x) => !s.participants.pau.includes(x)).slice(0, 2);
  const defaultReps = () => s.participants.scReps.map((r) => ({ ...r }));
  const defaultEurope = () => s.participants.europe;
  const defaultLibSlots = () => t.libSlots.map((x) => ({ ...x }));
  const defaultMerSlots = () => t.merSlots.map((x) => ({ ...x }));
  const defaultMerPreSlots = () => t.merPreSlots.map((x) => ({ ...x }));

  const [up, setUp] = useState<string[]>(() => loadDraft(draftKey)?.up ?? defaultUp());
  const [reps, setReps] = useState(() => loadDraft(draftKey)?.reps ?? defaultReps());
  const [europe, setEurope] = useState(() => loadDraft(draftKey)?.europe ?? defaultEurope());
  const [libSlots, setLibSlots] = useState<ContinentalSlot[]>(() => loadDraft(draftKey)?.libSlots ?? defaultLibSlots());
  const [merSlots, setMerSlots] = useState<ContinentalSlot[]>(() => loadDraft(draftKey)?.merSlots ?? defaultMerSlots());
  const [merPreSlots, setMerPreSlots] = useState<ContinentalSlot[]>(() => loadDraft(draftKey)?.merPreSlots ?? defaultMerPreSlots());

  useEffect(() => {
    try {
      const draft: TransitionDraft = { up, reps, europe, libSlots, merSlots, merPreSlots };
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // Ignora erro de quota do localStorage
    }
  }, [draftKey, up, reps, europe, libSlots, merSlots, merPreSlots]);

  const resetDraft = () => {
    if (!confirm("Descartar alterações desta tela e restaurar os valores automáticos?")) return;
    localStorage.removeItem(draftKey);
    setUp(defaultUp());
    setReps(defaultReps());
    setEurope(defaultEurope());
    setLibSlots(defaultLibSlots());
    setMerSlots(defaultMerSlots());
    setMerPreSlots(defaultMerPreSlots());
  };

  const updateSlot = (setter: Dispatch<SetStateAction<ContinentalSlot[]>>, idx: number, team: string) =>
    setter((prev) => prev.map((x, i) => (i === idx ? { ...x, team } : x)));

  const allContinental = [...libSlots, ...merSlots, ...merPreSlots].map((x) => x.team.trim());
  const hasEmptyContinental = allContinental.some((x) => !x);
  const hasDuplicates = new Set(allContinental.map((x) => x.toLowerCase())).size !== allContinental.length;
  const invalid =
    up.some((x) => !x.trim()) ||
    reps.some((r) => !r.team.trim()) ||
    !europe.trim() ||
    hasEmptyContinental ||
    hasDuplicates;

  const teamCountries: Record<string, string> = {};
  for (const slot of [...libSlots, ...merSlots, ...merPreSlots]) {
    const name = slot.team.trim();
    if (name) teamCountries[name] = slot.country;
  }
  const input: NewSeasonInput = {
    paulistaUp: up.map((x) => x.trim()),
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
        <span className="font-semibold text-gold-deep">
          Salvamento automático ativo: suas edições desta virada ficam salvas mesmo se a página atualizar.
        </span>
        <button type="button" className="btn text-xs" onClick={resetDraft}>
          Restaurar Padrão
        </button>
      </div>

      <datalist id="pool-ARG">
        {ARG_POOL.map((c) => <option key={c} value={c} />)}
      </datalist>
      {Object.entries(CONMEBOL_COUNTRY_POOLS).map(([code, list]) => (
        <datalist key={code} id={`pool-${code}`}>
          {list.map((c) => <option key={c} value={c} />)}
        </datalist>
      ))}

      <SlotEditor
        title={`Libertadores ${s.season + 1} · 16 vagas`}
        subtitle="Classificados automáticos (campeões e Brasil) já preenchidos; edite os clubes estrangeiros conforme o país indicado."
        slots={libSlots}
        onChange={(idx, team) => updateSlot(setLibSlots, idx, team)}
      />

      <SlotEditor
        title={`Mercosul ${s.season + 1} · Diretos nos Grupos (12 vagas)`}
        subtitle="2 representantes do Brasil preenchidos automaticamente + 10 estrangeiros diretos (2 ARG + 8 países)."
        slots={merSlots}
        onChange={(idx, team) => updateSlot(setMerSlots, idx, team)}
      />

      <SlotEditor
        title={`Mercosul ${s.season + 1} · Fase Preliminar (8 vagas)`}
        subtitle="1 representante obrigatório de cada um dos 8 países fora Brasil e Argentina (incluindo Uruguai)."
        slots={merPreSlots}
        onChange={(idx, team) => updateSlot(setMerPreSlots, idx, team)}
      />

      <section className="panel space-y-3 p-3">
        <h3 className="uppercase">Promovidos da A2 Paulista</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {[0, 1].map((i) => <input key={i} className="field" list="a2" value={up[i] ?? ""} onChange={(e) => setUp(up.map((x, j) => (j === i ? e.target.value : x)))} />)}
        </div>
        <datalist id="a2">{PAULISTA_A2_SUGGESTIONS.map((x) => <option key={x} value={x} />)}</datalist>
        <h3 className="uppercase">Campeão Europeu (Mundial)</h3>
        <input className="field" value={europe} onChange={(e) => setEurope(e.target.value)} />
        <h3 className="uppercase">27 representantes estaduais da Série C</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {reps.map((r, i) => (
            <label key={r.uf} className="flex items-center gap-2 text-sm"><span className="w-7 font-semibold">{r.uf}</span>
              <input className="field" placeholder={STATE_REPS_2000.find((x) => x.uf === r.uf)?.team} value={r.team} onChange={(e) => setReps(reps.map((x, j) => (j === i ? { ...x, team: e.target.value } : x)))} /></label>
          ))}
        </div>
      </section>

      {hasDuplicates && (
        <p className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm font-semibold text-destructive">
          Há clubes repetidos entre as vagas da Libertadores e Mercosul. Ajuste os nomes para continuar.
        </p>
      )}

      <RatingsEditor preview={preview} />

      <button className="btn btn-gold w-full" disabled={invalid} onClick={submit}>
        Encerrar Temporada e Gerar Próximo Ano
