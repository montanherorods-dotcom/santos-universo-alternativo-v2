import Papa from "papaparse";
import { COUNTRIES, SANTOS } from "./data";
import { careerYearsOverLimit, formatLoanClub, registerHistoricalTransfer, registerTransferIn, SECTORS, sortCareerRows, type Player, type Semester, type State } from "./engine";

export const ROSTER_COLUMNS = ["Semestre", "Tipo_Entrada", "Clube_Origem", "Nome_Atleta", "Nome_Paralelo", "Camisa", "Ano_Nascimento", "Pais_Sigla", "Setor", "Posicao_Detalhada", "Carreira_Historica"];
export interface RosterImportRow { line: number; semester: Semester; loan: boolean; origin: string; player: Player; errors: string[] }
export interface RosterPreview { rows: RosterImportRow[]; errors: string[] }

export function rosterCsvTemplate(): string {
  return "\uFEFF" + Papa.unparse([ROSTER_COLUMNS, ["1", "Definitivo", "Guarani", "Atleta Exemplo", "Paralelo Exemplo", "01", "1978", "BRA", "G", "GK", "1999;Guarani;Nao;20;-15 | 1998;Ponte Preta;Sim;10;-8"]], { delimiter: ";", newline: "\r\n" });
}

export function decodeRosterCsv(bytes: ArrayBuffer): string {
  const utf = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  return utf.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : utf;
}

const key = (value: string) => value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function parseRosterCsv(text: string, season: number): RosterPreview {
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), { delimiter: ";", skipEmptyLines: "greedy" });
  const errors = parsed.errors.map((e) => `CSV inválido: ${e.message}`);
  const [header, ...data] = parsed.data;
  if (!header || header.length !== ROSTER_COLUMNS.length || header.some((c, i) => key(c.replace(/\s*\[.*\]$/, "")) !== key(ROSTER_COLUMNS[i] ?? ""))) {
    return { rows: [], errors: [...errors, "As colunas devem seguir a ordem do modelo de elenco."] };
  }
  const rows = data.map((cells, index): RosterImportRow => {
    const rowErrors: string[] = [];
    if (cells.length !== ROSTER_COLUMNS.length) rowErrors.push("Quantidade de colunas incorreta. A carreira deve estar entre aspas quando contiver ponto e vírgula.");
    const c = (i: number) => (cells[i] ?? "").trim();
    const sector = SECTORS.find((s) => s === c(8).toUpperCase());
    const country = c(7).toUpperCase();
    if (c(0) !== "1" && c(0) !== "2") rowErrors.push("Semestre deve ser 1 ou 2.");
    if (!["definitivo", "emprestimo"].includes(key(c(1)))) rowErrors.push("Tipo_Entrada deve ser Definitivo ou Emprestimo.");
    if (!c(2)) rowErrors.push("Informe Clube_Origem.");
    if (!c(3)) rowErrors.push("Informe Nome_Atleta.");
    if (!/^\d{1,2}$/.test(c(5)) || Number(c(5)) < 1 || Number(c(5)) > 99) rowErrors.push("Camisa deve estar entre 01 e 99.");
    if (!/^\d{4}$/.test(c(6)) || Number(c(6)) > season || Number(c(6)) < 1800) rowErrors.push("Ano_Nascimento inválido.");
    if (!COUNTRIES.some((x) => x.code === country)) rowErrors.push("Pais_Sigla não reconhecido.");
    if (!sector) rowErrors.push("Setor inválido.");
    if (key(c(1)) === "emprestimo" && key(c(2)) === key(SANTOS)) rowErrors.push("Empréstimo deve ter origem em outro clube.");
    const career: Player["career"] = [];
    for (const part of c(10).split("|").filter((v) => v.trim())) {
      const [year = "", club = "", loan = "", j = "", g = ""] = part.split(";").map((v) => v.trim());
      if (part.split(";").length !== 5 || !/^\d{4}$/.test(year) || !club || !["sim", "nao"].includes(key(loan)) || !/^\d+$/.test(j) || !/^-?\d+$/.test(g)) {
        rowErrors.push(`Carreira inválida: ${part.trim()}`); continue;
      }
      career.push({ year: Number(year), club: key(loan) === "sim" ? formatLoanClub(club, SANTOS) : club, j: Number(j), g: sector === "G" ? -Math.abs(Number(g)) : Number(g) });
    }
    if (careerYearsOverLimit(career).length) rowErrors.push("Carreira excede dois clubes no mesmo ano.");
    return { line: index + 2, semester: c(0) === "2" ? 2 : 1, loan: key(c(1)) === "emprestimo", origin: c(2), player: { id: crypto.randomUUID(), name: c(3), paralelo: c(4), number: Number(c(5)), birthYear: Number(c(6)), country, sector: sector ?? "MC", cmPos: c(9), career: sortCareerRows(career) }, errors: rowErrors };
  });
  if (!rows.length) errors.push("A planilha não contém atletas.");
  return { rows, errors };
}

/** Atomic import into the existing state schema; failures never partially save a batch. */
export function importRosterRows(s: State, season: number, preview: RosterPreview): { ok: true; state: State; count: number } | { ok: false; error: string } {
  if (preview.errors.length || !preview.rows.length || preview.rows.some((r) => r.errors.length)) return { ok: false, error: "Corrija os erros da planilha antes de importar." };
  const draft = structuredClone(s);
  const names = new Set([...s.players, ...(s.exPlayers ?? []), ...s.history.flatMap((h) => h.playersSnapshot ?? [])].map((p) => key(p.name)));
  for (const row of preview.rows) {
    if (names.has(key(row.player.name))) return { ok: false, error: `Linha ${row.line}: ${row.player.name} já está cadastrado. Nenhum atleta foi importado.` };
    names.add(key(row.player.name));
    const result = season === s.season
      ? registerTransferIn(draft, { mode: "new", player: row.player, semester: row.semester, transferType: row.loan ? "loan" : "permanent", originClub: row.origin })
      : registerHistoricalTransfer(draft, { season, semester: row.semester, direction: "in", player: row.player, club: row.origin, loan: row.loan });
    if (!result.ok) return { ok: false, error: `Linha ${row.line}: ${result.error} Nenhum atleta foi importado.` };
  }
  return { ok: true, state: draft, count: preview.rows.length };
}