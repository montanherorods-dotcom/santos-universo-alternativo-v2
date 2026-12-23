import type { Fixture, State } from "./engine";
import { resolveOgolClub } from "./worldDb";

export interface HistMatchEntry {
  histYear: number;
  date: number;
  semester: 1 | 2;
  venue: "C" | "F" | "N";
  club: string;
  goals: number;
  scorers: string;
}

/** Os 13 grandes que sempre usam resultados históricos mesmo fora da Série A. */
export const ALWAYS_HIST_CLUBS = new Set(
  [
    "Vasco", "Flamengo", "Botafogo", "Fluminense",
    "Santos", "São Paulo", "Palmeiras", "Portuguesa", "Corinthians",
    "Grêmio", "Internacional", "Atlético Mineiro", "Cruzeiro",
  ].map(canonicalHistClub),
);

function canonicalHistClub(raw: string): string {
  const clean = raw.replace(/\s+/g, " ").replace(/-[A-Z]{2}$/, "").trim();
  const mapQuick: Record<string, string> = {
    "Atlético MG": "Atlético Mineiro", "Atlético-MG": "Atlético Mineiro",
    "Atlético PR": "Atlético Paranaense", "Atlético-PR": "Atlético Paranaense",
    "América MG": "América Mineiro", "América-MG": "América Mineiro",
  };
  return (mapQuick[clean] ?? clean).toLowerCase();
}

export function ensureHistoricalGoals(s: State): {
  entries: HistMatchEntry[];
  usedKeys: Record<string, true>;
} {
  const ext = s as State & {
    histGoalsDb?: { entries: HistMatchEntry[]; usedKeys: Record<string, true> };
  };
  if (!ext.histGoalsDb) {
    ext.histGoalsDb = { entries: [], usedKeys: {} };
  }
  return ext.histGoalsDb;
}

/** Importa CSV de jogos históricos (formato: Data,Semestre,Mando,Clube,Gols,x,Autores OU Id,YYYY-MM-DD,Comp,Mando,Clube,Gols,x,GolsOpp,Opp,Autores). */
function splitCsvRow(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (ch === sep && !inQuotes) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export function parseHistoricalGoalsCsv(s: State, csvText: string): number {
  const db = ensureHistoricalGoals(s);
  const cleanText = csvText.replace(/^\uFEFF/, "");
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const newEntries: HistMatchEntry[] = [];
  const seqDateByClubYear: Record<string, number> = {};

  for (const rawLine of lines) {
    const line = rawLine.replace(/^\uFEFF/, "");
    const sep = line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",";
    const parts = splitCsvRow(line, sep);
    // Formato 1: 1,1º Semestre,N,Botafogo,0,x,Waltencir (ano inferido em blocos de 54 datas: 1970..1980)
    if (/^\d{1,2}$/.test(parts[0] ?? "") && /Sem/i.test(parts[1] ?? "")) {
      const date = Number(parts[0]);
      const semester: 1 | 2 = /2/.test(parts[1]!) ? 2 : 1;
      const venue = (parts[2]?.toUpperCase() || "N") as "C" | "F" | "N";
      const club = normClubName(s, parts[3] ?? "");
      const goals = Number(parts[4]);
      if (!club || Number.isNaN(goals)) continue;
      const keyCount = `${club}|${date}`;
      const blockIdx = seqDateByClubYear[keyCount] ?? 0;
      seqDateByClubYear[keyCount] = blockIdx + 1;
      const histYear = 1970 + blockIdx;
      newEntries.push({ histYear, date, semester, venue, club, goals, scorers: parts[6] ?? "" });
    }
    // Formato 2: 2504,1970-01-11,Torneio-MEX,F,Botafogo,0,x,0,Sel. México,Autores
    else if (/^\d{4}-\d{2}-\d{2}$/.test(parts[1] ?? "")) {
      const histYear = Number(parts[1]!.slice(0, 4));
      const month = Number(parts[1]!.slice(5, 7));
      const semester: 1 | 2 = month <= 6 ? 1 : 2;
      const venue = (parts[3]?.toUpperCase() || "N") as "C" | "F" | "N";
      const club = normClubName(s, parts[4] ?? "");
      const goals = Number(parts[5]);
      if (!club || Number.isNaN(goals)) continue;
      const yrClubKey = `${histYear}|${club}`;
      const idx = (seqDateByClubYear[yrClubKey] ?? 0) + 1;
      seqDateByClubYear[yrClubKey] = idx;
      const date = Math.min(54, idx);
      newEntries.push({ histYear, date, semester, venue, club, goals, scorers: parts[9] ?? "" });
    }
  }

  if (newEntries.length > 0) {
    db.entries = newEntries;
    db.usedKeys = {};
  }
  return newEntries.length;
}

export function shouldUseHistoricalGoals(s: State, club: string): boolean {
  if (s.season < 2000 || s.season > 2010) return false;
  const cKey = canonicalHistClub(club);
  return s.participants.sa.some((t) => canonicalHistClub(t) === cKey) || ALWAYS_HIST_CLUBS.has(cKey);
}

/** Busca gols históricos para um clube na data do jogo (janela Data .. Data+2, priorizando mando C/F ou N). */
export function consumeHistoricalGoals(
  s: State,
  f: Fixture,
  club: string,
  requiredVenue: "C" | "F",
): { goals: number; scorers: string } | null {
  if (!shouldUseHistoricalGoals(s, club)) return null;
  const db = ensureHistoricalGoals(s);
  if (!db.entries.length) return null;

  const cKey = canonicalHistClub(club);
  const targetHistYear = s.season - 30;
  const minDate = f.date;
  const maxDate = Math.min(54, f.date + 2);

  const candidates = db.entries
    .map((e, idx) => ({ e, idx, key: `${targetHistYear}|${cKey}|${idx}` }))
    .filter(({ e, key }) => !db.usedKeys[key] && e.histYear === targetHistYear && canonicalHistClub(e.club) === cKey && e.date >= minDate && e.date <= maxDate)
    .sort((a, b) => a.e.date - b.e.date);

  if (!candidates.length) return null;

  // 1) Mando exato (C ou F) ou Neutro (N) na janela Data .. Data+2
  const exactVenue = candidates.find(({ e }) => e.venue === requiredVenue || e.venue === "N" || f.neutral);
  // 2) Fallback: se não houver mando exato na janela Data .. Data+2, usa o 1º jogo disponível na janela
  const chosen = exactVenue ?? candidates[0]!;
  db.usedKeys[chosen.key] = true;
  return { goals: chosen.e.goals, scorers: chosen.e.scorers };
}
