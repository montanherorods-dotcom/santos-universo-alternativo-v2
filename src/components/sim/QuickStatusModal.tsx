import { useState } from "react";
import { Modal } from "./Modal";
import type { Player, TimedStatus } from "@/sim/engine";

interface QuickStatusModalProps {
  player: Player;
  initialStatus: TimedStatus;
  initialDates: number | undefined;
  dateLabel: string;
  helperText?: string;
  allowZeroSave?: boolean;
  onSave: (status: TimedStatus, dates: number) => void;
  onRelease: () => void;
  onOpenFullEdit?: () => void;
  onClose: () => void;
}

export function QuickStatusModal({
  player,
  initialStatus,
  initialDates,
  dateLabel,
  helperText,
  allowZeroSave = false,
  onSave,
  onRelease,
  onOpenFullEdit,
  onClose,
}: QuickStatusModalProps) {
  const [status, setStatus] = useState<TimedStatus>(initialStatus);
  const [dates, setDates] = useState<string>(initialDates !== undefined ? String(initialDates) : allowZeroSave ? "0" : "1");
  const parsed = Number(dates);
  const valid = dates.trim() !== "" && Number.isInteger(parsed) && parsed >= 0;

  return (
    <Modal title={`Liberar / Editar · ${player.name || "Atleta"}`} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <p className="text-xs text-muted-foreground">
          {player.sector} · #{player.number} · {player.name.toUpperCase()}
          {initialDates === undefined && !allowZeroSave ? " (atualmente por tempo indeterminado)" : ""}
        </p>
        <label className="block">
          Situação
          <select className="field mt-1" value={status} onChange={(e) => setStatus(e.target.value as TimedStatus)}>
            <option value="injured">Lesionado</option>
            <option value="unavailable">Afastado</option>
          </select>
        </label>
        <label className="block">
          {dateLabel}
          <input
            aria-label={dateLabel}
            className="field mt-1"
            type="number"
            min={0}
            step={1}
            value={dates}
            onChange={(e) => setDates(e.target.value)}
          />
        </label>
        {helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            className="btn btn-gold flex-1"
            disabled={!valid}
            onClick={() => {
              if (!allowZeroSave && parsed === 0) onRelease();
              else onSave(status, parsed);
              onClose();
            }}
          >
            Salvar datas
          </button>
          <button
            type="button"
            className="btn flex-1 border-destructive text-destructive"
            onClick={() => {
              onRelease();
              onClose();
            }}
          >
            Liberar imediatamente
          </button>
        </div>
        {onOpenFullEdit && (
          <button
            type="button"
            className="btn w-full"
            onClick={() => {
              onClose();
              onOpenFullEdit();
            }}
          >
            Editar ficha completa do atleta
          </button>
        )}
      </div>
    </Modal>
  );
}
