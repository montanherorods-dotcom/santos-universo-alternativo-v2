import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Merge, Plus, Users, Pencil, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "./Modal";
import { MergePlayersModal } from "./MergePlayersModal";
import { COUNTRIES } from "@/sim/data";
import {
  SEMESTER_META,
  currentSemester,
  registerTransferIn,
  registerHistoricalTransfer,
  registerLoanOut,
  registerPermanentExit,
  historicalRoster,
  changeTransfer,
  type Player,
  type Semester,
  type TransferKind,
  type TransferRecord,
} from "@/sim/engine";
import { useSim } from "@/sim/store";
import { CountryBadge } from "./CountryBadge";
import { PlayerModal } from "./SquadTab";
import { ExPlayersBank } from "./ExPlayersBank";

const TRANSFER_LABELS: Record<TransferKind, string> = {
  permanent_in: "Contratação definitiva",
  loan_in: "Empréstimo ao Santos · 6 meses",
  loan_in_renew: "Renovação de empréstimo · +6 meses",
  loan_in_buy: "Compra após empréstimo",
  permanent_out: "Saída definitiva",
  loan_out: "Empréstimo do Santos · 6 meses",
  loan_out_renew: "Renovação de empréstimo · +6 meses",
  loan_return_in: "Retorno de empréstimo ao Santos",
  loan_return_out: "Devolução ao clube de origem",
};

function blankPlayer(season: number): Player {
  return { id: crypto.randomUUID(), name: "", paralelo: "", number: 0, birthYear: season - 22, country: "BRA", sector: "MC", cmPos: "", career: [] };
}

function TransferInModal({ mode, player, semester, season, onClose }: {
  mode: "new" | "rehire";
  player: Player;
  semester: Semester;
  season: number;
  onClose: () => void;
}) {
  const { s, replace } = useSim();
  const [originClub, setOriginClub] = useState(player.lastClub ?? "");
  const [transferType, setTransferType] = useState<"permanent" | "loan" | "loan_return_in">("permanent");
  const [priorClub, setPriorClub] = useState("");
  const [priorSemester, setPriorSemester] = useState<"" | "1" | "2">("");

  const save = (saved: Player): string | null => {
    if (!originClub.trim()) return "Informe o clube de origem ou escreva Sem clube.";
    if (transferType === "loan" && originClub.trim().toLowerCase() === "santos") return "O clube de origem do empréstimo deve ser diferente do Santos.";
    if (priorClub.trim() && !priorSemester) return "Informe em qual semestre o atleta atuou pelo clube anterior.";
    const draft = structuredClone(s);
    const result = season !== s.season ? registerHistoricalTransfer(draft, { season, semester, direction: "in", player: saved, club: originClub, loan: transferType === "loan", kind: transferType === "loan" ? "loan_in" : transferType === "loan_return_in" ? "loan_return_in" : "permanent_in" }) : registerTransferIn(draft, {
      mode,
      player: saved,
      ...(mode === "rehire" ? { exPlayerId: player.id } : {}),
      semester,
      transferType,
      originClub,
      ...(priorClub.trim() ? { priorClubSameYear: priorClub } : {}),
      ...(priorSemester ? { priorSemesterPlayed: Number(priorSemester) as Semester } : {}),
    });
    if (!result.ok) return result.error;
    replace(draft);
    return null;
  };

  const extra = (
    <div className="mt-4 rounded-md border border-gold bg-gold-soft p-3">
      <h4 className="mb-3 text-sm uppercase text-gold-deep">Dados da entrada · {SEMESTER_META[semester].label}</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Tipo de entrada
          <select className="field" value={transferType} onChange={(e) => setTransferType(e.target.value as "permanent" | "loan" | "loan_return_in")}>
            <option value="permanent">Contratação definitiva</option>
            <option value="loan">Empréstimo por 6 meses</option>
            <option value="loan_return_in">Volta de empréstimo</option>
          </select>
        </label>
        <label className="text-sm">Clube de origem
          <input className="field" value={originClub} onChange={(e) => setOriginClub(e.target.value)} placeholder="Clube ou Sem clube" />
        </label>
        <label className="text-sm">Outro clube neste mesmo ano (opcional)
          <input className="field" value={priorClub} onChange={(e) => setPriorClub(e.target.value)} placeholder="Para validar o limite anual" />
        </label>
        <label className="text-sm">Semestre desse clube
          <select className="field" value={priorSemester} onChange={(e) => setPriorSemester(e.target.value as "" | "1" | "2")}>
            <option value="">Não se aplica</option>
            <option value="1">1º Semestre</option>
            <option value="2">2º Semestre</option>
          </select>
        </label>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">O sistema bloqueia mais de um clube no mesmo semestre e mais de dois clubes no ano.</p>
    </div>
  );

  return <PlayerModal p={player} onClose={onClose} onSave={save} extra={extra} semester={semester} title={mode === "rehire" ? `Recontratar ${player.name}` : "Registrar nova entrada"} saveLabel={transferType === "loan" ? "Confirmar empréstimo" : "Confirmar entrada"} />;
}

function TransferBoard({ title, direction, records, onEdit, onDelete }: { title: string; direction: "in" | "out"; records: TransferRecord[]; onEdit: (tr: TransferRecord) => void; onDelete: (tr: TransferRecord) => void }) {
  const Icon = direction === "in" ? ArrowDownLeft : ArrowUpRight;
  return (
    <section className="panel overflow-hidden">
      <header className="flex items-center gap-2 border-b border-border bg-muted px-3 py-2">
        <Icon className="h-4 w-4 text-gold-deep" /><h3 className="uppercase">{title}</h3><span className="ml-auto text-sm text-muted-foreground">{records.length}</span>
      </header>
      {records.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Nenhuma movimentação registrada.</p> : (
        <div className="divide-y divide-border">
          {records.map((tr) => (
            <article key={tr.id} className="p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-gold-deep">{tr.playerNumber || "—"}</span>
                <span className="font-semibold uppercase">{tr.playerName}</span>
                {tr.playerCountry && <CountryBadge country={tr.playerCountry} />}
                <div className="ml-auto flex gap-1">
                  <Button size="icon" variant="ghost" title={`Editar transferência de ${tr.playerName}`} aria-label={`Editar transferência de ${tr.playerName}`} onClick={() => onEdit(tr)}><Pencil /></Button>
                  <Button size="icon" variant="ghost" className="text-destructive" title={`Excluir transferência de ${tr.playerName}`} aria-label={`Excluir transferência de ${tr.playerName}`} onClick={() => onDelete(tr)}><Trash2 /></Button>
                </div>
              </div>
              <p className="mt-1 font-medium">{TRANSFER_LABELS[tr.kind]}</p>
              <p className="text-muted-foreground">{direction === "in" ? "Origem" : "Destino"}: {tr.club}</p>
              {tr.note && <p className="text-xs text-muted-foreground">{tr.note}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function EditTransferModal({ record, onClose }: { record: TransferRecord; onClose: () => void }) {
  const { s, replace } = useSim();
  const [semester, setSemester] = useState(record.semester);
  const [club, setClub] = useState(record.club);
  const [error, setError] = useState<string | null>(null);
  return <Modal title={`Editar transferência · ${record.playerName}`} onClose={onClose}>
    <div className="space-y-3">
      <label className="block text-sm">Semestre<select className="field" value={semester} onChange={(e) => setSemester(Number(e.target.value) as Semester)}>{([1, 2] as Semester[]).map((sem) => <option key={sem} value={sem}>{SEMESTER_META[sem].label}</option>)}</select></label>
      <label className="block text-sm">Clube<input aria-label="Clube da transferência" className="field" value={club} onChange={(e) => setClub(e.target.value)} /></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button className="w-full" disabled={!club.trim()} onClick={() => { const draft = structuredClone(s); const result = changeTransfer(draft, record.id, { semester, club }); if (!result.ok) { setError(result.error); return; } replace(draft); onClose(); }}><Save />Salvar transferência</Button>
    </div>
  </Modal>;
}

function TransferOutModal({ season, semester, onClose }: { season: number; semester: Semester; onClose: () => void }) {
  const { s, replace } = useSim();
  const roster = season === s.season ? s.players : [...new Map([...historicalRoster(s, season), ...historicalRoster(s, season - 1), ...s.players, ...(s.exPlayers ?? [])].map((p) => [p.id, p])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const [playerId, setPlayerId] = useState(roster[0]?.id ?? "");
  const [club, setClub] = useState("");
  const [exitType, setExitType] = useState<"permanent" | "loan" | "loan_return_out">("permanent");
  const [exitSemester, setExitSemester] = useState<Semester>(semester);
  const [error, setError] = useState<string | null>(null);
  return <Modal title={`Registrar saída · ${season} / ${semester}º semestre`} onClose={onClose}>
    <div className="space-y-3">
      <label className="block text-sm">Atleta<select aria-label="Atleta da saída" className="field" value={playerId} onChange={(e) => setPlayerId(e.target.value)}>{roster.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="block text-sm">Semestre da Saída<select aria-label="Semestre da Saída" className="field" value={exitSemester} onChange={(e) => setExitSemester(Number(e.target.value) as Semester)}><option value="1">1º Semestre</option><option value="2">2º Semestre</option></select></label>
      <label className="block text-sm">Clube de destino<input aria-label="Clube de destino" className="field" value={club} onChange={(e) => setClub(e.target.value)} /></label>
      <label className="block text-sm">Tipo de saída<select className="field" value={exitType} onChange={(e) => setExitType(e.target.value as "permanent" | "loan" | "loan_return_out")}><option value="permanent">Saída definitiva</option><option value="loan">Empréstimo por 6 meses</option><option value="loan_return_out">Devolução ao clube de origem</option></select></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button className="w-full" disabled={!playerId || !club.trim()} onClick={() => {
        const p = roster.find((p) => p.id === playerId); if (!p) return;
        const draft = structuredClone(s);
        const result = season !== s.season ? registerHistoricalTransfer(draft, { season, semester: exitSemester, direction: "out", player: p, club, loan: exitType === "loan", kind: exitType === "loan" ? "loan_out" : exitType === "loan_return_out" ? "loan_return_out" : "permanent_out" })
          : exitType === "loan" ? registerLoanOut(draft, { playerId, semester: exitSemester, targetClub: club, retroactive: true }) : registerPermanentExit(draft, { playerId, semester: exitSemester, targetClub: club, retroactive: true, kind: exitType === "loan_return_out" ? "loan_return_out" : "permanent_out" });
        if (!result.ok) { setError(result.error); return; } replace(draft); onClose();
      }}><ArrowUpRight />Confirmar saída</Button>
    </div>
  </Modal>;
}

export function TransfersTab() {
  const { s, replace } = useSim();
  const [season, setSeason] = useState(s.season);
  const [semester, setSemester] = useState<Semester>(currentSemester(s));
  const [entry, setEntry] = useState<{ mode: "new" | "rehire"; player: Player } | null>(null);
  const [merging, setMerging] = useState(false);
  const [editing, setEditing] = useState<TransferRecord | null>(null);
  const [outgoing, setOutgoing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historicalPlayerId, setHistoricalPlayerId] = useState("");
  const oldRoster = season === s.season ? [] : historicalRoster(s, season);
  const remove = (tr: TransferRecord) => {
    if (!confirm(`Excluir transferência de ${tr.playerName}? O vínculo será corrigido; súmulas e histórico serão preservados.`)) return;
    const draft = structuredClone(s); const result = changeTransfer(draft, tr.id);
    if (!result.ok) { setError(result.error); return; } replace(draft); setError(null);
  };

  const records = useMemo(() => {
    const map = new Map<string, TransferRecord>();
    for (const tr of [...(s.transfers ?? []), ...s.history.flatMap((h) => h.transfers ?? [])]) map.set(tr.id, tr);
    return [...map.values()].sort((a, b) => b.season - a.season || b.semester - a.semester || a.playerName.localeCompare(b.playerName));
  }, [s.transfers, s.history]);
  const seasons = [...new Set([s.season, ...records.map((tr) => tr.season), ...s.history.map((h) => h.season)])].sort((a, b) => b - a);
  const filtered = records.filter((tr) => tr.season === season && tr.semester === semester);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-2xl uppercase">Transferências CM</h2><p className="text-sm text-muted-foreground">Entradas, saídas e vínculos semestrais do Santos.</p></div>
        <div className="flex flex-wrap gap-2">
          <Button className="btn-gold" onClick={() => setEntry({ mode: "new", player: oldRoster.find((p) => p.id === historicalPlayerId) ?? blankPlayer(season) })}><Plus className="h-4 w-4" />Registrar Entrada</Button>
          <Button variant="outline" onClick={() => setOutgoing(true)}><ArrowUpRight />Registrar Saída</Button>
        </div>
      </div>

      <div className="panel flex flex-wrap items-end gap-3 p-3">
        <label className="text-sm font-semibold">Temporada
          <select aria-label="Temporada das transferências" className="field mt-1 w-36" value={season} onChange={(e) => setSeason(Number(e.target.value))}>{seasons.map((year) => <option key={year} value={year}>{year}</option>)}</select>
        </label>
        <div className="flex gap-1" aria-label="Semestre das transferências">
          {([1, 2] as Semester[]).map((sem) => <button key={sem} className={`btn ${semester === sem ? "btn-dark" : ""}`} aria-pressed={semester === sem} onClick={() => setSemester(sem)}>{SEMESTER_META[sem].label}</button>)}
        </div>
        {season !== s.season && <label className="text-sm font-semibold">Atleta da entrada<select aria-label="Atleta da entrada histórica" className="field mt-1" value={historicalPlayerId} onChange={(e) => setHistoricalPlayerId(e.target.value)}><option value="">Novo atleta</option>{oldRoster.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="grid gap-3 lg:grid-cols-2">
        <TransferBoard title={`Entradas · ${season} / ${semester}º semestre`} direction="in" records={filtered.filter((tr) => tr.direction === "in")} onEdit={setEditing} onDelete={remove} />
        <TransferBoard title={`Saídas · ${season} / ${semester}º semestre`} direction="out" records={filtered.filter((tr) => tr.direction === "out")} onEdit={setEditing} onDelete={remove} />
      </div>

      <section className="panel p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="flex items-center gap-2 uppercase"><Users className="h-5 w-5 text-gold-deep" />Banco de Ex-Atletas / Passaram pelo Clube</h3><p className="text-sm text-muted-foreground">Todos que já passaram pelo Santos. Clique para abrir a ficha e editar a Tabela de Carreira.</p></div>
          <div className="flex items-center gap-2"><button className="btn" onClick={() => setMerging(true)}><Merge className="h-4 w-4" />Unificar Atletas Duplicados</button></div>
        </div>
        <div className="mt-3"><ExPlayersBank onRehire={(p) => setEntry({ mode: "rehire", player: p })} /></div>
      </section>

      {merging && <MergePlayersModal onClose={() => setMerging(false)} />}
      {entry && <TransferInModal key={`${entry.mode}-${entry.player.id}`} mode={entry.mode} player={entry.player} semester={semester} season={season} onClose={() => setEntry(null)} />}
      {editing && <EditTransferModal record={editing} onClose={() => setEditing(null)} />}
      {outgoing && <TransferOutModal season={season} semester={semester} onClose={() => setOutgoing(false)} />}
      <datalist id="transfer-countries">{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</datalist>
    </div>
  );
}
