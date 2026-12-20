import {
  ARG_POOL, CONMEBOL_COUNTRY_POOLS, CONMEBOL_OTHER_COUNTRIES, COUNTRY_DEFAULT_RATING, countryOf, LIB_2000,
  LIB_EXTRA_BY_COUNTRY, MER_2000, PAULISTA_2000, REAL_2000, REAL_DIV_2000, SANTOS, SERIE_A_2000,
  SERIE_B_2000, SERIE_C_RELEG_2000, STATE_REPS_2000, TITLE_YEARS_2000, initialRatings, type StateRep,
} from "./data";
import historicalRecovery from "./historical-recovery.json";
import { advanceStateFixtures, computeAutoSerieCReps, ensureStateLeagues, estDate, generateStateFixtures, stateChampion, stateRelegated, suggestStatePromotions } from "./estaduais";
import { advanceSerieDFixtures, buildRegionalGroups, generateSerieDFixtures } from "./serieD";

export type Comp = "PAU" | "EST" | "LIB" | "MER" | "CDB" | "SA" | "SB" | "SC" | "SD" | "MUN" | "REC";
export const COMP_NAMES: Record<Comp, string> = {
  PAU: "Paulista", EST: "Estaduais", LIB: "Libertadores", MER: "Mercosul", CDB: "Copa do Brasil", SA: "Série A",
  SB: "Série B", SC: "Série C", SD: "Série D", MUN: "Mundial", REC: "Recopa do Brasil",
};
export const STAGE_NAMES: Record<string, string> = {
  L: "Rodada", G: "Grupos", G2: "2ª Fase", PRE: "Preliminar", SEL: "Seletiva", F1: "1ª Fase", F2: "2ª Fase", F3: "Oitavas", R16: "Oitavas",
  QF: "Quartas", SF: "Semifinal", F: "Final",
};

export interface Fixture {
  id: string; date: number; comp: Comp; stage: string; group?: string; round?: number;
  home: string; away: string; hg?: number; ag?: number; ph?: number; pa?: number;
  played?: boolean; skipped?: boolean; tie?: string; leg?: 0 | 1 | 2; seed?: string; neutral?: boolean;
}
export type Semester = 1 | 2;
export const LAST_FIRST_SEMESTER_DATE = 27;
export const SEMESTER_META: Record<Semester, { label: string; title: string; comps: Comp[]; description: string }> = {
  1: {
    label: "1º Semestre",
    title: "Estadual e Copas",
    comps: ["PAU", "EST", "CDB", "LIB", "MER"],
    description: "Campeonato Paulista, Copa do Brasil, Copa Libertadores e Copa Mercosul",
  },
  2: {
    label: "2º Semestre",
    title: "Nacional e Finais Intercontinentais",
    comps: ["SA", "SB", "SC", "MUN", "REC"],
    description: "Brasileirão Séries A/B/C, Mundial e Recopa",
  },
};

export const SECTORS = ["G", "LD", "Z", "LE", "V", "MC", "M", "A"] as const;
export type Sector = (typeof SECTORS)[number];
export interface CareerRow { year: number; club: string; j: number; g: number }
export interface CompDiscipline {
  yellows: number;
  suspensions: number;
  banGames: number;
}
export interface SemesterClubAssignment {
  club: string;
  kind: "owned" | "loan_in" | "loan_out" | "external";
  parentClub?: string | undefined;
}
export interface NextSeasonLoanPlan {
  kind: "owned" | "loan_in" | "loan_out";
  club: string;
  renewal?: boolean | undefined;
}
export interface Player {
  id: string; name: string; paralelo: string; number: number; birthYear: number; country: string;
  sector: Sector; cmPos: string; career: CareerRow[];
  status?: "available" | "suspended" | "injured" | "unavailable";
  /** Calendar dates left for timed injuries/absences; absent on legacy players means indefinite. */
  statusDates?: number | undefined;
  /** Per-competition yellow cards, suspension count (reincidência), and remaining suspended games. */
  discipline?: Partial<Record<Comp, CompDiscipline>> | undefined;
  /** Vínculo semestral na temporada atual; ausente em backups legados equivale a Santos nos 2 semestres. */
  semesters?: Partial<Record<Semester, SemesterClubAssignment>> | undefined;
  /** Decisão antecipada para a próxima temporada quando um empréstimo termina na Data 57. */
  nextSeasonPlan?: NextSeasonLoanPlan | undefined;
  /** Metadados opcionais para o Banco Permanente de Ex-Atletas. */
  leftSeason?: number | undefined;
  leftSemester?: Semester | undefined;
  lastClub?: string | undefined;
}
// subs always means substitutes who played; legacy reports used it with that meaning.
export interface Sumula { starters: string[]; bank?: string[]; subs: string[]; goals: Record<string, number>; yellows: string[]; reds: string[]; injured?: string[] }
export const PLAYER_STATUS = { available: "Disponível", suspended: "Suspenso", injured: "Lesionado", unavailable: "Afastado" } as const;
export const REPORT_GROUPS = ["Titulares", "Reservas que entraram", "Banco não utilizado", "Disponíveis não relacionados", "Suspensos", "Lesionados", "Afastados"] as const;
export type TimedStatus = "injured" | "unavailable";

const COMP_KEYS: Comp[] = ["PAU", "EST", "LIB", "MER", "CDB", "SA", "SB", "SC", "MUN", "REC"];
const emptyDiscipline = (): CompDiscipline => ({ yellows: 0, suspensions: 0, banGames: 0 });

export function getPlayerDiscipline(p: Player, comp: Comp): CompDiscipline {
  return p.discipline?.[comp] ?? emptyDiscipline();
}

export function playerBanGames(p: Player, comp?: Comp): number {
  if (!comp) return 0;
  return p.discipline?.[comp]?.banGames ?? 0;
}

export function isPlayerSuspended(p: Player, comp?: Comp): boolean {
  return p.status === "suspended" || playerBanGames(p, comp) > 0;
}

export function isPlayerUnavailable(p: Player, comp?: Comp): boolean {
  return isPlayerSuspended(p, comp) || (!!p.status && p.status !== "available");
}

export function playerDisciplineSummaries(p: Player): { comp: Comp; yellows: number; suspensions: number; banGames: number }[] {
  if (!p.discipline) return [];
  const out: { comp: Comp; yellows: number; suspensions: number; banGames: number }[] = [];
  for (const comp of COMP_KEYS) {
    const d = p.discipline[comp];
    if (d && (d.yellows > 0 || d.suspensions > 0 || d.banGames > 0)) out.push({ comp, ...d });
  }
  return out;
}

export function setPlayerStatus(p: Player, status: NonNullable<Player["status"]>, dates?: number) {
  p.status = status;
  const n = Math.floor(Number(dates));
  if ((status === "injured" || status === "unavailable") && n > 0) p.statusDates = n;
  else delete p.statusDates;
  if ((status === "injured" || status === "unavailable") && !(n > 0)) p.status = "available";
}

/** Passes one calendar date for every timed injury/absence, releasing players at zero. */
export function tickPlayerStatuses(players: Player[]) {
  for (const p of players) {
    if ((p.status !== "injured" && p.status !== "unavailable") || p.statusDates === undefined) continue;
    p.statusDates -= 1;
    if (p.statusDates <= 0) { p.status = "available"; delete p.statusDates; }
  }
}

export function playerStatusLabel(p: Player, comp?: Comp): string | null {
  const ban = playerBanGames(p, comp);
  if (ban > 0) return `Suspenso - ${ban} ${ban === 1 ? "jogo" : "jogos"}`;
  if (!p.status || p.status === "available") return null;
  const base = PLAYER_STATUS[p.status];
  return p.statusDates ? `${base} - ${p.statusDates} ${p.statusDates === 1 ? "data" : "datas"}` : base;
}

export function normalizeSumula(sm: Partial<Sumula>): Sumula {
  const rawStarters = Array.isArray(sm.starters) ? sm.starters : [];
  const rawSubs = Array.isArray(sm.subs) ? sm.subs : [];
  const rawBank = Array.isArray(sm.bank) ? sm.bank : rawSubs;
  const rawGoals = sm.goals && typeof sm.goals === "object" ? sm.goals : {};
  const rawYellows = Array.isArray(sm.yellows) ? sm.yellows : [];
  const rawReds = Array.isArray(sm.reds) ? sm.reds : [];
  const rawInjured = Array.isArray(sm.injured) ? sm.injured : [];
  const starters = [...new Set(rawStarters)].slice(0, 11);
  const bank = [...new Set(rawBank)].filter((id) => !starters.includes(id)).slice(0, 7);
  const subs = [...new Set(rawSubs)].filter((id) => bank.includes(id)).slice(0, 3);
  const played = new Set([...starters, ...subs]);
  const injured = [...new Set(rawInjured)].filter((id) => typeof id === "string" && !played.has(id) && !bank.includes(id));
  return { starters, bank, subs,
    goals: Object.fromEntries(Object.entries(rawGoals).filter(([id, n]) => played.has(id) && Number.isInteger(n) && n > 0)),
    yellows: [...new Set(rawYellows)].filter((id) => played.has(id)),
    reds: [...new Set(rawReds)].filter((id) => played.has(id)),
    ...(injured.length > 0 ? { injured } : {}),
  };
}

export function removePlayerFromSumula(sm: Sumula, id: string): Sumula {
  return normalizeSumula({
    ...sm,
    starters: sm.starters.filter((x) => x !== id),
    bank: (sm.bank ?? sm.subs).filter((x) => x !== id),
    subs: sm.subs.filter((x) => x !== id),
  });
}

export function reportGroup(p: Player, sm: Sumula, comp?: Comp): number {
  if (isPlayerSuspended(p, comp)) return 4;
  if (p.status === "injured") return 5;
  if (p.status === "unavailable") return 6;
  if (sm.starters.includes(p.id)) return 0;
  if (sm.subs.includes(p.id)) return 1;
  if ((sm.bank ?? sm.subs).includes(p.id)) return 2;
  return 3;
}

export function sortedReportPlayers(players: Player[], sm: Sumula, comp?: Comp): Player[] {
  return [...players].sort((a, b) => reportGroup(a, sm, comp) - reportGroup(b, sm, comp)
    || SECTORS.indexOf(a.sector) - SECTORS.indexOf(b.sector) || a.number - b.number);
}

export function toggleReportPlayer(sm: Sumula, players: Player[], key: "starters" | "bank" | "subs", id: string, comp?: Comp, fixture?: Fixture): Sumula {
  const p = players.find((x) => x.id === id);
  if (!p || isPlayerUnavailable(p, comp) || (fixture && belongsToOpponent(p, fixture))) return sm;
  const d = normalizeSumula(sm);
  const list = d[key] ?? [];
  const on = list.includes(id);
  const max = key === "starters" ? 11 : key === "bank" ? 7 : 3;
  if (!on && (list.length >= max || (key === "subs" && !d.bank?.includes(id)))) return sm;
  d[key] = on ? list.filter((x) => x !== id) : [...list, id];
  if (key === "starters" && !on) { d.bank = d.bank?.filter((x) => x !== id) ?? []; d.subs = d.subs.filter((x) => x !== id); }
  if (key === "bank" && !on) d.starters = d.starters.filter((x) => x !== id);
  return normalizeSumula(d);
}

export function validSumula(sm: Sumula, hg: number, ag: number): boolean {
  const d = normalizeSumula(sm);
  return sm.starters.length === 11 && d.starters.length === 11 && (sm.bank ?? sm.subs).length <= 7
    && sm.subs.length <= 3 && d.subs.length === sm.subs.length
    && Number.isInteger(hg) && hg >= 0 && Number.isInteger(ag) && ag >= 0;
}
export interface Participants {
  pau: string[]; lib: string[]; merPre: string[]; mer: string[]; sa: string[]; sb: string[];
  scReleg: string[]; scReps: StateRep[]; europe: string; stateLeagues?: Record<string, string[]>;
}
export interface SeasonRecord { season: number; j: number; v: number; e: number; d: number; gp: number; gc: number }
export interface ArchivedPlayerStat {
  id: string; name: string; number: number; country: string; sector: Sector;
  j: number; tit: number; res: number; g: number; inj?: number; am: number; vm: number;
}
export interface ArchivedStandings {
  pau: Row[]; sa: Row[]; sb: Row[];
  saFinal: string[]; sbFinal: string[];
  lib: Record<string, Row[]>; mer: Record<string, Row[]>; sc: Record<string, Row[]>;
}
export type TransferKind =
  | "permanent_in"
  | "loan_in"
  | "loan_in_renew"
  | "loan_in_buy"
  | "permanent_out"
  | "loan_out"
  | "loan_out_renew"
  | "loan_return_in"
  | "loan_return_out";

export interface TransferRecord {
  id: string;
  season: number;
  semester: Semester;
  direction: "in" | "out";
  kind: TransferKind;
  playerId: string;
  playerName: string;
  playerNumber?: number | undefined;
  playerCountry?: string | undefined;
  playerSector?: Sector | undefined;
  club: string;
  note?: string | undefined;
  /** Optional undo baseline; older JSON records remain valid without it. */
  before?: { semesters: Partial<Record<Semester, SemesterClubAssignment>>; inRoster: boolean } | undefined;
}

export interface LoanDecisionItem {
  playerId: string;
  direction: "out" | "in";
  club: string;
  endedSemester: Semester;
  endedSeason: number;
}

export interface ArchivedSeason {
  season: number;
  participants: Participants;
  fixtures: Fixture[];
  sumulas: Record<string, Sumula>;
  standings: ArchivedStandings;
  champions: Partial<Record<Comp, string>>;
  record: SeasonRecord;
  playerStats: ArchivedPlayerStat[];
  playerStatsByComp: Partial<Record<Comp, ArchivedPlayerStat[]>>;
  technicalRanking?: string[];
  teamCountries?: Record<string, string>;
  playersSnapshot?: Player[] | undefined;
  transfers?: TransferRecord[] | undefined;
}
export interface State {
  version: 1; season: number; started: boolean; revealed: number; participants: Participants;
  fixtures: Fixture[]; players: Player[]; sumulas: Record<string, Sumula>;
  titles: { season: number; comp: Comp }[]; champions: Record<number, Partial<Record<Comp, string>>>;
  titleYears: Record<string, number>; ratings: Record<string, number>; archive: SeasonRecord[];
  history: ArchivedSeason[];
  technicalRanking: string[];
  teamCountries?: Record<string, string>;
  pendingAbsences?: Record<string, { status: TimedStatus; dates: number }>;
  exPlayers?: Player[] | undefined;
  transfers?: TransferRecord[] | undefined;
  pendingLoans?: LoanDecisionItem[] | undefined; stateTables?: Record<string, Row[]> | undefined;
}

export function teamCountry(s: Pick<State, "teamCountries">, team: string): string {
  return s.teamCountries?.[team] ?? countryOf(team);
}

export const LAST_DATE = 54;

export function initialState(): State {
  return {
    version: 1, season: 2000, started: false, revealed: 0,
    participants: {
      pau: [...PAULISTA_2000],
      lib: [LIB_2000.libChamp, LIB_2000.merChamp, ...LIB_2000.bra, ...LIB_2000.arg, ...LIB_2000.fixed, "Olimpia", "Universidad Católica"],
      merPre: [...MER_2000.pre], mer: [...MER_2000.bra, ...MER_2000.arg, ...MER_2000.fixed],
      sa: [...SERIE_A_2000], sb: [...SERIE_B_2000], scReleg: [...SERIE_C_RELEG_2000],
      scReps: STATE_REPS_2000.map((r) => ({ ...r })), europe: "Real Madrid",
    },
    fixtures: [], players: [], sumulas: {}, titles: [], champions: {},
    titleYears: { ...TITLE_YEARS_2000 }, ratings: initialRatings(), archive: [], history: [],
    technicalRanking: [...SERIE_A_2000, ...SERIE_B_2000, ...SERIE_C_RELEG_2000, ...STATE_REPS_2000.map((r) => r.team)],
  };
}

// ---------- calendário (54 datas: 1-27 1º Semestre | 28-54 2º Semestre) ----------
export const pauDate = (round: number) => estDate(round);
const GROUP_DATES = Array.of(4, 6, 8, 10, 12, 14);
const p2 = (a: number, b: number): [number, number] => [a, b];
export const KO_DATES: Record<string, Record<string, [number, number]>> = {
  CDB: { PRE: p2(1, 2), SEL: p2(53, 54), F1: p2(4, 6), F2: p2(8, 10), F3: p2(12, 14), QF: p2(16, 18), SF: p2(20, 22), F: p2(26, 27) },
  LIB: { QF: p2(16, 18), SF: p2(20, 22), F: p2(26, 27) },
  MER: { PRE: p2(1, 2), QF: p2(16, 18), SF: p2(20, 22), F: p2(26, 27) },
  SA: { QF: p2(47, 48), SF: p2(49, 50), F: p2(51, 52) },
  SB: { QF: p2(47, 48), SF: p2(49, 50), F: p2(51, 52) },
  SC: { QF: p2(48, 49), SF: p2(50, 51), F: p2(52, 53) },
  SD: { SF: p2(49, 50), SEL: p2(49, 50), F: p2(51, 52) },
};
const LEGACY_SC_DATES: Record<string, [number, number]> = { R16: p2(45, 46), QF: p2(47, 48), SF: p2(49, 50), F: p2(51, 52) };
export const isLegacySerieC = (fixtures: Fixture[]) => fixtures.some((f) => f.comp === "SC" && f.stage === "R16");
const CHAIN: Record<string, string[]> = {
  CDB: ["F1", "F2", "F3", "QF", "SF", "F"], LIB: ["QF", "SF", "F"], MER: ["QF", "SF", "F"],
  SA: ["QF", "SF", "F"], SB: ["QF", "SF", "F"], SC: ["QF", "SF", "F"],
};

export function dateSlots(d: number, fixtures: Fixture[] = []): { comp: Comp; label: string }[] {
  const out: { comp: Comp; label: string }[] = [];
  if (d <= 27) {
    const ri = [1, 2, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27].indexOf(d);
    if (ri >= 0) out.push({ comp: "PAU", label: `Rodada ${ri + 1}` });
    const gi = GROUP_DATES.indexOf(d);
    if (gi >= 0) { out.push({ comp: "LIB", label: `Grupos R${gi + 1}` }); out.push({ comp: "MER", label: `Grupos R${gi + 1}` }); }
    for (const c of ["CDB", "LIB", "MER"] as Comp[]) {
      for (const [st, [a, b]] of Object.entries(KO_DATES[c]!)) {
        if (st === "SEL") continue;
        if (a === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (ida)` });
        if (b === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (volta)` });
      }
    }
  } else if (d <= 53) {
    const r = d - 27;
    for (const c of ["SA", "SB"] as Comp[]) {
      if (r <= 19) out.push({ comp: c, label: `Rodada ${r}` });
      else for (const [st, [a, b]] of Object.entries(KO_DATES[c]!)) {
        if (a === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (ida)` });
        if (b === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (volta)` });
      }
    }
    const legacySC = isLegacySerieC(fixtures);
    if (r <= 14) out.push({ comp: "SC", label: `${legacySC ? "Grupos" : "1ª Fase"} R${r}` });
    else if (!legacySC && r <= 20) out.push({ comp: "SC", label: `2ª Fase R${r - 14}` });
    else for (const [st, [a, b]] of Object.entries(legacySC ? LEGACY_SC_DATES : KO_DATES["SC"] ?? {})) {
      if (a === d) out.push({ comp: "SC", label: `${STAGE_NAMES[st]} (ida)` });
      if (b === d) out.push({ comp: "SC", label: `${STAGE_NAMES[st]} (volta)` });
    }
    if (r <= 15) out.push({ comp: "SD", label: `1ª Fase R${r}` });
    else if (r <= 21) out.push({ comp: "SD", label: `2ª Fase R${r - 15}` });
    else if (d === 49 || d === 50) out.push({ comp: "SD", label: d === 49 ? "Semifinal / Seletiva (ida)" : "Semifinal / Seletiva (volta)" });
    else if (d === 51 || d === 52) out.push({ comp: "SD", label: d === 51 ? "Final (ida)" : "Final (volta)" });
  }
  if (d === 53) out.push({ comp: "REC", label: "Final (campo neutro)" });
  if (d === 54) out.push({ comp: "MUN", label: "Final (campo neutro)" });
  if (d === 53 || d === 54) out.push({ comp: "CDB", label: d === 53 ? "Seletiva Copa do Brasil (ida)" : "Seletiva Copa do Brasil (volta)" });
  return out;
}
// ---------- utilidades ----------
export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!]; }
  return b;
}
const HOME_PATTERNS: Record<number, string> = {
  4: "001000",
  8: "0010101010100010001010100000",
  16: "001010101010101000100110101101001010010000101110101010001010111000100000101111100000001000111110100000001101010101010101",
  20: "0010101010101010101000100001101011110100001000010010111111000000000110001111100010110011101001001000001100111010110010000001001101101100110110011010000111001010000101100011010101010101010101",
};

export function roundRobin(teams: string[]): [string, string][][] {
  const a = [...teams];
  if (a.length < 2) return [];
  if (a.length % 2) a.push("BYE");
  const n = a.length;
  const m = n / 2;
  const pattern = HOME_PATTERNS[n];
  const rounds: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pr: [string, string][] = [];
    for (let i = 0; i < m; i++) {
      const first = a[i]!;
      const second = a[n - 1 - i]!;
      if (first === "BYE" || second === "BYE") continue;
      const firstHome = pattern ? pattern[r * m + i] === "1" : (r + i) % 2 === 0;
      pr.push(firstHome ? [first, second] : [second, first]);
    }
    rounds.push(pr);
    a.splice(1, 0, a.pop()!);
  }
  return rounds;
}
function drawGroups(teams: string[], n = 4, getCountry: (t: string) => string = countryOf): string[][] {
  const size = teams.length / n;
  for (let t = 0; t < 2000; t++) {
    const s = shuffle(teams); const g: string[][] = Array.from({ length: n }, () => []);
    let ok = true;
    s.sort((a, b) => Number(getCountry(b) === "BRA") - Number(getCountry(a) === "BRA"));
    for (const team of s) {
      const opts = g.filter((x) => x.length < size && !x.some((y) => getCountry(y) === getCountry(team)));
      if (!opts.length) { ok = false; break; }
      opts[Math.floor(Math.random() * opts.length)]!.push(team);
    }
    if (ok) return g;
  }
  return Array.from({ length: n }, (_, i) => teams.slice(i * size, (i + 1) * size));
}
const fid = (c: string, st: string, h: string, a: string, d: number) => `${c}|${st}|${h}|${a}|${d}`;
const GL = ["A", "B", "C", "D"];

function addGroups(s: State, comp: Comp, groups: string[][], dates: number[], stage = "G", double = true, labels = GL) {
  groups.forEach((g, gi) => {
    const rr = roundRobin(g);
    const returnRounds = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
    const rounds = double ? [...rr, ...returnRounds] : rr;
    rounds.forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
      id: fid(comp, stage, h, a, dates[ri]!), date: dates[ri]!, comp, stage, group: labels[gi]!, round: ri + 1, home: h, away: a,
    })));
  });
}
function addTie(s: State, comp: Comp, stage: string, a: string, b: string, seed?: string) {
  const dates = comp === "SC" && isLegacySerieC(s.fixtures) ? LEGACY_SC_DATES[stage] : KO_DATES[comp]?.[stage];
  if (!dates) return;
  const [d1, d2] = dates;
  const tie = `${comp}|${stage}|${a}|${b}`;
  s.fixtures.push({ id: fid(comp, stage, a, b, d1), date: d1, comp, stage, home: a, away: b, tie, leg: 1, ...(seed ? { seed } : {}) });
  s.fixtures.push({ id: fid(comp, stage, b, a, d2), date: d2, comp, stage, home: b, away: a, tie, leg: 2, ...(seed ? { seed } : {}) });
}
function addSingle(s: State, comp: Comp, a: string, b: string, d: number) {
  s.fixtures.push({ id: fid(comp, "F", a, b, d), date: d, comp, stage: "F", home: a, away: b, tie: `${comp}|F`, leg: 0, neutral: true });
}

export const scTeams = (p: Participants) => [...p.scReleg, ...p.scReps.map((r) => r.team)];
export function cdbTeams(p: Participants): string[] {
  const cont = new Set([...p.lib, ...p.mer, ...p.merPre]);
  return [...p.sa, ...p.sb, ...scTeams(p)].filter((t) => !cont.has(t));
}

export function technicalRankOrder(s: State): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (t: string) => { if (!seen.has(t)) { seen.add(t); out.push(t); } };
  for (const t of s.technicalRanking ?? []) add(t);
  for (const t of [...s.participants.sa, ...s.participants.sb, ...scTeams(s.participants)]) add(t);
  return out;
}

export function sortByTechnicalRanking(s: State, teams: string[]): string[] {
  const order = technicalRankOrder(s);
  const rank = new Map<string, number>(order.map((t, i) => [t, i]));
  return [...teams].sort((a, b) => {
    const ra = rank.get(a);
    const rb = rank.get(b);
    if (ra != null && rb != null) return ra - rb;
    if (ra != null) return -1;
    if (rb != null) return 1;
    return (s.ratings[b] ?? 55) - (s.ratings[a] ?? 55) || a.localeCompare(b);
  });
}

export function buildCdbPairs(s: State, teams: string[]): [string, string][] {
  const sorted = sortByTechnicalRanking(s, teams);
  const pairs: [string, string][] = [];
  const half = Math.floor(sorted.length / 2);
  for (let i = 0; i < half; i++) {
    const better = sorted[i]!;
    const worse = sorted[sorted.length - 1 - i]!;
    pairs.push([worse, better]);
  }
  return pairs;
}

export function generateSeason(s: State) {
  s.fixtures = []; s.revealed = 0; s.sumulas = {};
  for (const p of s.players) delete p.discipline;
  const p = s.participants;
  if (!s.technicalRanking?.length || (s.history?.length ?? 0) === 0) {
    const stateRepOrder = shuffle(p.scReps.map((r) => r.team));
    s.technicalRanking = [...p.sa, ...p.sb, ...p.scReleg, ...stateRepOrder].filter((t, i, arr) => arr.indexOf(t) === i);
  }
  roundRobin(shuffle(p.pau)).forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
    id: fid("PAU", "L", h, a, pauDate(ri + 1)), date: pauDate(ri + 1), comp: "PAU", stage: "L", round: ri + 1, home: h, away: a,
  })));
  addGroups(s, "LIB", drawGroups(p.lib, 4, (t) => teamCountry(s, t)), GROUP_DATES);
  for (let i = 0; i < p.merPre.length; i += 2) {
    const pair: [string, string] = [p.merPre[i]!, p.merPre[i + 1]!];
    const [a, b] = Math.random() < 0.5 ? pair : [pair[1], pair[0]];
    addTie(s, "MER", "PRE", a, b);
  }
  const cdb = cdbTeams(p);
  const savedSelWinners = (p as Participants & { cdbSelWinners?: string[] }).cdbSelWinners;
  if (s.season >= 2009 && savedSelWinners && savedSelWinners.length > 0) {
    const qualified = sortByTechnicalRanking(s, [...cdb, ...savedSelWinners]).slice(0, 64);
    for (const [worse, better] of buildCdbPairs(s, qualified)) addTie(s, "CDB", "F1", worse, better);
  } else {
    const extra = cdb.length - 64;
    if (extra > 0) {
      const stateRepSet = new Set(p.scReps.map((r) => r.team));
      const drawn = shuffle(cdb.filter((t) => stateRepSet.has(t))).slice(0, extra * 2);
      for (let i = 0; i < drawn.length; i += 2) {
        const pair: [string, string] = [drawn[i]!, drawn[i + 1]!];
        const [a, b] = Math.random() < 0.5 ? pair : [pair[1], pair[0]];
        addTie(s, "CDB", "PRE", a, b);
      }
    } else {
      const qualified = sortByTechnicalRanking(s, cdb).slice(0, 64);
      for (const [worse, better] of buildCdbPairs(s, qualified)) addTie(s, "CDB", "F1", worse, better);
    }
  }
  const ld = Array.from({ length: 19 }, (_, i) => 28 + i);
  addGroups(s, "SA", [shuffle(p.sa)], ld, "L", false);
  addGroups(s, "SB", [shuffle(p.sb)], ld, "L", false);
  const scGroups = s.season >= 2008 ? buildRegionalGroups(scTeams(p), 4) : [0, 1, 2, 3].map((i) => shuffle(scTeams(p)).slice(i * 8, i * 8 + 8));
  addGroups(s, "SC", scGroups, Array.from({ length: 14 }, (_, i) => 28 + i));
  s.fixtures.forEach((f) => { if (f.comp === "SA" || f.comp === "SB") delete f.group; });
  generateStateFixtures(s);
  if (s.season >= 2008) generateSerieDFixtures(s);
  s.started = true;
  advance(s);
}

// ---------- calendário ----------
export const pauDate = (round: number) => (round < 15 ? 2 * round - 1 : 30);
const GROUP_DATES = [6, 8, 10, 12, 14, 16];
export const KO_DATES: Record<string, Record<string, [number, number]>> = {
  CDB: { PRE: [2, 4], F1: [6, 8], F2: [10, 12], F3: [14, 16], QF: [18, 20], SF: [22, 24], F: [28, 29] },
  LIB: { QF: [18, 20], SF: [22, 24], F: [28, 29] },
  MER: { PRE: [2, 4], QF: [18, 20], SF: [22, 24], F: [28, 29] },
  SA: { QF: [50, 51], SF: [52, 53], F: [54, 55] },
  SB: { QF: [50, 51], SF: [52, 53], F: [54, 55] },
  SC: { QF: [51, 52], SF: [53, 54], F: [55, 56] },
};
const LEGACY_SC_DATES: Record<string, [number, number]> = { R16: [45, 46], QF: [47, 48], SF: [49, 50], F: [51, 52] };
export const isLegacySerieC = (fixtures: Fixture[]) => fixtures.some((f) => f.comp === "SC" && f.stage === "R16");
const CHAIN: Record<string, string[]> = {
  CDB: ["F1", "F2", "F3", "QF", "SF", "F"], LIB: ["QF", "SF", "F"], MER: ["QF", "SF", "F"],
  SA: ["QF", "SF", "F"], SB: ["QF", "SF", "F"], SC: ["QF", "SF", "F"],
};

/** O que está programado em cada data (para mostrar "A definir"). */
export function dateSlots(d: number, fixtures: Fixture[] = []): { comp: Comp; label: string }[] {
  const out: { comp: Comp; label: string }[] = [];
  if (d <= 30) {
    if (d % 2 === 1 && d <= 27) out.push({ comp: "PAU", label: `Rodada ${(d + 1) / 2}` });
    if (d === 30) out.push({ comp: "PAU", label: "Rodada 15" });
    const gi = GROUP_DATES.indexOf(d);
    if (gi >= 0) { out.push({ comp: "LIB", label: `Grupos R${gi + 1}` }); out.push({ comp: "MER", label: `Grupos R${gi + 1}` }); }
    for (const c of ["CDB", "LIB", "MER"] as Comp[]) {
      for (const [st, [a, b]] of Object.entries(KO_DATES[c]!)) {
        if (a === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (ida)` });
        if (b === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (volta)` });
      }
    }
  } else if (d <= 56) {
    const r = d - 30;
    for (const c of ["SA", "SB"] as Comp[]) {
      if (r <= 19) out.push({ comp: c, label: `Rodada ${r}` });
      else for (const [st, [a, b]] of Object.entries(KO_DATES[c]!)) {
        if (a === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (ida)` });
        if (b === d) out.push({ comp: c, label: `${STAGE_NAMES[st]} (volta)` });
      }
    }
    const legacySC = isLegacySerieC(fixtures);
    if (r <= 14) out.push({ comp: "SC", label: `${legacySC ? "Grupos" : "1ª Fase"} R${r}` });
    else if (!legacySC && r <= 20) out.push({ comp: "SC", label: `2ª Fase R${r - 14}` });
    else for (const [st, [a, b]] of Object.entries(legacySC ? LEGACY_SC_DATES : KO_DATES['SC'] ?? {})) {
      if (a === d) out.push({ comp: "SC", label: `${STAGE_NAMES[st]} (ida)` });
      if (b === d) out.push({ comp: "SC", label: `${STAGE_NAMES[st]} (volta)` });
    }
  }
  if (d === 56) out.push({ comp: "REC", label: "Final (campo neutro)" });
  else if (d === 57) out.push({ comp: "MUN", label: "Final (campo neutro)" });
  return out;
}

// ---------- utilidades ----------
export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!]; }
  return b;
}
// Orientações validadas para os formatos usados: sem 3 mandos iguais seguidos,
// R1/R2 invertidas e pontas finais invertidas (o returno usa a ordem espelhada).
const HOME_PATTERNS: Record<number, string> = {
  4: "001000",
  8: "0010101010100010001010100000",
  16: "001010101010101000100110101101001010010000101110101010001010111000100000101111100000001000111110100000001101010101010101",
  20: "0010101010101010101000100001101011110100001000010010111111000000000110001111100010110011101001001000001100111010110010000001001101101100110110011010000111001010000101100011010101010101010101",
};

export function roundRobin(teams: string[]): [string, string][][] {
  const a = [...teams];
  if (a.length < 2) return [];
  if (a.length % 2) a.push("BYE");
  const n = a.length;
  const m = n / 2;
  const pattern = HOME_PATTERNS[n];
  const rounds: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pr: [string, string][] = [];
    for (let i = 0; i < m; i++) {
      const first = a[i]!;
      const second = a[n - 1 - i]!;
      if (first === "BYE" || second === "BYE") continue;
      // Formatos fora dos previstos mantêm uma orientação alternada determinística.
      const firstHome = pattern ? pattern[r * m + i] === "1" : (r + i) % 2 === 0;
      pr.push(firstHome ? [first, second] : [second, first]);
    }
    rounds.push(pr);
    a.splice(1, 0, a.pop()!);
  }
  return rounds;
}
function drawGroups(teams: string[], n = 4, getCountry: (t: string) => string = countryOf): string[][] {
  const size = teams.length / n;
  for (let t = 0; t < 2000; t++) {
    const s = shuffle(teams); const g: string[][] = Array.from({ length: n }, () => []);
    let ok = true;
    // distribui brasileiros/argentinos primeiro para facilitar
    s.sort((a, b) => Number(getCountry(b) === "BRA") - Number(getCountry(a) === "BRA"));
    for (const team of s) {
      const opts = g.filter((x) => x.length < size && !x.some((y) => getCountry(y) === getCountry(team)));
      if (!opts.length) { ok = false; break; }
      opts[Math.floor(Math.random() * opts.length)]!.push(team);
    }
    if (ok) return g;
  }
  return Array.from({ length: n }, (_, i) => teams.slice(i * size, (i + 1) * size));
}
const fid = (c: string, st: string, h: string, a: string, d: number) => `${c}|${st}|${h}|${a}|${d}`;
const GL = ["A", "B", "C", "D"];

function addGroups(s: State, comp: Comp, groups: string[][], dates: number[], stage = "G", double = true, labels = GL) {
  groups.forEach((g, gi) => {
    const rr = roundRobin(g);
    const returnRounds = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
    const rounds = double ? [...rr, ...returnRounds] : rr;
    rounds.forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
      id: fid(comp, stage, h, a, dates[ri]!), date: dates[ri]!, comp, stage, group: labels[gi]!, round: ri + 1, home: h, away: a,
    })));
  });
}
function addTie(s: State, comp: Comp, stage: string, a: string, b: string, seed?: string) {
  const dates = comp === "SC" && isLegacySerieC(s.fixtures) ? LEGACY_SC_DATES[stage] : KO_DATES[comp]?.[stage];
  if (!dates) return;
  const [d1, d2] = dates;
  const tie = `${comp}|${stage}|${a}|${b}`;
  s.fixtures.push({ id: fid(comp, stage, a, b, d1), date: d1, comp, stage, home: a, away: b, tie, leg: 1, ...(seed ? { seed } : {}) });
  s.fixtures.push({ id: fid(comp, stage, b, a, d2), date: d2, comp, stage, home: b, away: a, tie, leg: 2, ...(seed ? { seed } : {}) });
}
function addSingle(s: State, comp: Comp, a: string, b: string, d: number) {
  s.fixtures.push({ id: fid(comp, "F", a, b, d), date: d, comp, stage: "F", home: a, away: b, tie: `${comp}|F`, leg: 0, neutral: true });
}

export const scTeams = (p: Participants) => [...p.scReleg, ...p.scReps.map((r) => r.team)];
export function cdbTeams(p: Participants): string[] {
  const cont = new Set([...p.lib, ...p.mer, ...p.merPre]);
  return [...p.sa, ...p.sb, ...scTeams(p)].filter((t) => !cont.has(t));
}

export function technicalRankOrder(s: State): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (t: string) => { if (!seen.has(t)) { seen.add(t); out.push(t); } };
  for (const t of s.technicalRanking ?? []) add(t);
  for (const t of [...s.participants.sa, ...s.participants.sb, ...scTeams(s.participants)]) add(t);
  return out;
}

export function sortByTechnicalRanking(s: State, teams: string[]): string[] {
  const order = technicalRankOrder(s);
  const rank = new Map<string, number>(order.map((t, i) => [t, i]));
  return [...teams].sort((a, b) => {
    const ra = rank.get(a);
    const rb = rank.get(b);
    if (ra != null && rb != null) return ra - rb;
    if (ra != null) return -1;
    if (rb != null) return 1;
    return (s.ratings[b] ?? 55) - (s.ratings[a] ?? 55) || a.localeCompare(b);
  });
}

export function buildCdbPairs(s: State, teams: string[]): [string, string][] {
  const sorted = sortByTechnicalRanking(s, teams);
  const pairs: [string, string][] = [];
  const half = Math.floor(sorted.length / 2);
  for (let i = 0; i < half; i++) {
    const better = sorted[i]!;
    const worse = sorted[sorted.length - 1 - i]!;
    pairs.push([worse, better]);
  }
  return pairs;
}

export function generateSeason(s: State) {
  s.fixtures = []; s.revealed = 0; s.sumulas = {};
  for (const p of s.players) delete p.discipline;
  const p = s.participants;
  if (!s.technicalRanking?.length || (s.history?.length ?? 0) === 0) {
    const stateRepOrder = shuffle(p.scReps.map((r) => r.team));
    s.technicalRanking = [...p.sa, ...p.sb, ...p.scReleg, ...stateRepOrder].filter((t, i, arr) => arr.indexOf(t) === i);
  }
  roundRobin(shuffle(p.pau)).forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
    id: fid("PAU", "L", h, a, pauDate(ri + 1)), date: pauDate(ri + 1), comp: "PAU", stage: "L", round: ri + 1, home: h, away: a,
  })));
  addGroups(s, "LIB", drawGroups(p.lib, 4, (t) => teamCountry(s, t)), GROUP_DATES);
  for (let i = 0; i < p.merPre.length; i += 2) {
    const pair: [string, string] = [p.merPre[i]!, p.merPre[i + 1]!];
    const [a, b] = Math.random() < 0.5 ? pair : [pair[1], pair[0]];
    addTie(s, "MER", "PRE", a, b);
  }
  const cdb = cdbTeams(p);
  const extra = cdb.length - 64;
  if (extra > 0) {
    const stateRepSet = new Set(p.scReps.map((r) => r.team));
    const drawn = shuffle(cdb.filter((t) => stateRepSet.has(t))).slice(0, extra * 2);
    for (let i = 0; i < drawn.length; i += 2) {
      const pair: [string, string] = [drawn[i]!, drawn[i + 1]!];
      const [a, b] = Math.random() < 0.5 ? pair : [pair[1], pair[0]];
      addTie(s, "CDB", "PRE", a, b);
    }
  } else {
    const qualified = sortByTechnicalRanking(s, cdb).slice(0, 64);
    for (const [worse, better] of buildCdbPairs(s, qualified)) addTie(s, "CDB", "F1", worse, better);
  }
  const ld = Array.from({ length: 19 }, (_, i) => 31 + i);
  addGroups(s, "SA", [shuffle(p.sa)], ld, "L", false);
  addGroups(s, "SB", [shuffle(p.sb)], ld, "L", false);
  const sc = shuffle(scTeams(p));
  addGroups(s, "SC", [0, 1, 2, 3].map((i) => sc.slice(i * 8, i * 8 + 8)), Array.from({ length: 14 }, (_, i) => 31 + i));
  s.fixtures.forEach((f) => { if (f.comp === "SA" || f.comp === "SB") delete f.group; }); generateStateFixtures(s);
  s.started = true;
  advance(s);
}

// ---------- tabelas ----------
export interface Row { team: string; j: number; v: number; e: number; d: number; gp: number; gc: number; pts: number }
export function table(teams: string[], fx: Fixture[]): Row[] {
  const m = new Map<string, Row>(teams.map((t) => [t, { team: t, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }]));
  for (const f of fx) {
    if (!f.played || f.hg == null || f.ag == null) continue;
    const h = m.get(f.home), a = m.get(f.away);
    if (!h || !a) continue;
    h.j++; a.j++; h.gp += f.hg; h.gc += f.ag; a.gp += f.ag; a.gc += f.hg;
    if (f.hg > f.ag) { h.v++; h.pts += 3; a.d++; } else if (f.hg < f.ag) { a.v++; a.pts += 3; h.d++; } else { h.e++; a.e++; h.pts++; a.pts++; }
  }
  return [...m.values()].sort((x, y) => y.pts - x.pts || y.v - x.v || (y.gp - y.gc) - (x.gp - x.gc) || y.gp - x.gp || x.team.localeCompare(y.team));
}
export function leagueTable(s: State, comp: "PAU" | "SA" | "SB"): Row[] {
  const teams = comp === "PAU" ? s.participants.pau : comp === "SA" ? s.participants.sa : s.participants.sb;
  return table(teams, s.fixtures.filter((f) => f.comp === comp && f.stage === "L"));
}
export function groupTables(s: State, comp: Comp, stage = "G"): Record<string, Row[]> {
  const fx = s.fixtures.filter((f) => f.comp === comp && f.stage === stage);
  const out: Record<string, Row[]> = {};
  for (const g of comp === "SC" && stage === "G2" ? ["1", "2", "3", "4"] : GL) {
    const gf = fx.filter((f) => f.group === g);
    if (!gf.length) continue;
    out[g] = table([...new Set(gf.flatMap((f) => [f.home, f.away]))], gf);
  }
  return out;
}

/** Posição ao entra em campo: rodada anterior antes do jogo e posição da própria rodada após jogá-lo. */
export function fixturePositions(s: State, f: Fixture): { home: number; away: number } | null {
  const isLeague = f.stage === "L" && (f.comp === "PAU" || f.comp === "SA" || f.comp === "SB");
  const isGroup = (f.stage === "G" && (f.comp === "LIB" || f.comp === "MER" || f.comp === "SC")) || (f.comp === "SC" && f.stage === "G2");
  if (!isLeague && !isGroup) return null;
  const sameTable = s.fixtures.filter((x) => x.comp === f.comp && x.stage === f.stage && (isLeague || x.group === f.group));
  const teams = isGroup
    ? [...new Set(sameTable.flatMap((x) => [x.home, x.away]))]
    : f.comp === "PAU" ? s.participants.pau : f.comp === "SA" ? s.participants.sa : s.participants.sb;
  const included = sameTable.filter((x) => {
    if (!x.played) return false;
    if (f.round != null && x.round != null) return f.played ? x.round <= f.round : x.round < f.round;
    return f.played ? x.date <= f.date : x.date < f.date;
  });
  const rows = table(teams, included);
  const home = rows.findIndex((r) => r.team === f.home);
  const away = rows.findIndex((r) => r.team === f.away);
  return home < 0 || away < 0 ? null : { home: home + 1, away: away + 1 };
}

/** Reconhece quem ficou fora por lesão na última partida do Santos e está apto a retornar. */
export function returnedFromInjury(s: State, f: Fixture, playerId: string): boolean {
  const previous = s.fixtures
    .filter((x) => x.played && !x.skipped && x.date < f.date && (x.home === SANTOS || x.away === SANTOS))
    .sort((a, b) => b.date - a.date || b.id.localeCompare(a.id))[0];
  const sm = previous ? s.sumulas[previous.id] : undefined;
  return sm ? normalizeSumula(sm).injured?.includes(playerId) ?? false : false;
}

// ---------- mata-mata ----------
export function tiesOf(fx: Fixture[], comp: Comp, stage: string): Fixture[][] {
  const m = new Map<string, Fixture[]>();
  for (const f of fx) if (f.comp === comp && f.stage === stage && f.tie) {
    if (!m.has(f.tie)) m.set(f.tie, []);
    m.get(f.tie)!.push(f);
  }
  return [...m.values()];
}
export function tieWinner(legs: Fixture[]): string | null {
  const l1 = legs.find((l) => l.leg === 1) ?? legs[0];
  const l2 = legs.find((l) => l.leg === 2);
  if (!l1 || !l1.played) return null;
  if (!l2) {
    if (l1.hg! > l1.ag!) return l1.home;
    if (l1.ag! > l1.hg!) return l1.away;
    if (l1.ph != null && l1.pa != null && l1.ph !== l1.pa) return l1.ph > l1.pa ? l1.home : l1.away;
    return null;
  }
  const A = l1.home, B = l1.away;
  if (l2.skipped) return B;
  if (!l2.played) return null;
  const a = l1.hg! + l2.ag!, b = l1.ag! + l2.hg!;
  if (a > b) return A;
  if (b > a) return B;
  if (l2.seed) return l2.seed;
  if (l1.comp === "CDB") {
    if (l2.ag! > l1.ag!) return A;
    if (l1.ag! > l2.ag!) return B;
  }
  if (l2.ph != null && l2.pa != null && l2.ph !== l2.pa) return l2.ph > l2.pa ? B : A;
  return null;
}
/** Precisa de pênaltis se este jogo decide um confronto sem vantagem e o agregado está empatado. */
export function needsPens(s: State, f: Fixture, hg: number, ag: number): boolean {
  if (!f.tie || f.seed || f.leg === 1) return false;
  if (f.leg === 0) return hg === ag;
  const l1 = s.fixtures.find((x) => x.tie === f.tie && x.leg === 1);
  if (!l1?.played) return false;
  if (f.comp === "CDB") return l1.hg! + ag === l1.ag! + hg && ag === l1.ag!;
  return l1.hg! + ag === l1.ag! + hg;
}

function poisson(l: number) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
export function simFixture(s: State, f: Fixture) {
  const real = REAL_2000[`${f.home} x ${f.away}`];
  const dh = REAL_DIV_2000[f.home], da = REAL_DIV_2000[f.away];
  if (real && dh && dh === da && dh !== "X") { [f.hg, f.ag] = real; }
  else {
    const rh = s.ratings[f.home] ?? 55, ra = s.ratings[f.away] ?? 55;
    const d = (rh - ra) / 22;
    f.hg = poisson(1.2 * Math.exp(d * 0.6) + (f.neutral ? 0 : 0.3));
    f.ag = poisson(1.0 * Math.exp(-d * 0.6));
  }
  f.played = true;
  if (needsPens(s, f, f.hg, f.ag)) {
    let ph = 0, pa = 0;
    while (ph === pa) { ph = 2 + Math.floor(Math.random() * 4); pa = 2 + Math.floor(Math.random() * 4); }
    f.ph = ph; f.pa = pa;
  } else { delete f.ph; delete f.pa; }
}

export function suggestedOpponentScore(s: State, f: Fixture): number {
  const existing = f.home === SANTOS ? f.ag : f.hg;
  if (existing != null) return existing;
  const preview = { ...f };
  simFixture(s, preview);
  return (f.home === SANTOS ? preview.ag : preview.hg) ?? 0;
}

/** Copa do Brasil 1ª e 2ª fases: visitante que vence a ida por 2+ gols elimina a volta. */
export function applySkips(s: State) {
  for (const st of ["F1", "F2"]) for (const t of tiesOf(s.fixtures, "CDB", st)) {
    const l1 = t.find((x) => x.leg === 1), l2 = t.find((x) => x.leg === 2);
    if (!l1 || !l2) continue;
    const skip = !!l1.played && l1.ag! - l1.hg! >= 2;
    if (skip && !l2.skipped) { l2.skipped = true; l2.played = false; delete l2.hg; delete l2.ag; delete l2.ph; delete l2.pa; }
    if (!skip && l2.skipped) l2.skipped = false;
  }
}

export function champion(s: State, c: Comp): string | null {
  if (c === "PAU") {
    const fx = s.fixtures.filter((f) => f.comp === "PAU");
    return fx.length && fx.every((f) => f.played) ? leagueTable(s, "PAU")[0]!.team : null;
  }
  const t = tiesOf(s.fixtures, c, "F")[0];
  return t ? tieWinner(t) : null;
}

export function serieCCampaign(s: State): Row[] {
  // Calculate against the entire field before selecting survivors: games against eliminated clubs still count.
  return table(scTeams(s.participants), s.fixtures.filter((f) => f.comp === "SC" && (f.stage === "G" || f.stage === "G2")));
}

function scRanking(s: State): string[] {
  return serieCCampaign(s).map((r) => r.team);
}

function campaignTable(s: State, comp: Comp, teams: string[]): Row[] {
  const fx = s.fixtures.filter((f) => f.comp === comp && f.played && !f.skipped && f.stage !== "PRE");
  return table(teams, fx);
}

function sortByCampaign(s: State, comp: Comp, teams: string[], fallbackComp?: Comp): string[] {
  const rows = campaignTable(s, comp, teams);
  if (!fallbackComp) return rows.map((r) => r.team);
  const fbMap = new Map(campaignTable(s, fallbackComp, teams).map((r, i) => [r.team, i]));
  return rows
    .sort((x, y) => {
      const cmp = y.pts - x.pts || y.v - x.v || (y.gp - y.gc) - (x.gp - x.gc) || y.gp - x.gp;
      if (cmp !== 0) return cmp;
      if (x.j === 0 && y.j === 0) return (fbMap.get(x.team) ?? 999) - (fbMap.get(y.team) ?? 999);
      return x.team.localeCompare(y.team);
    })
    .map((r) => r.team);
}

function olympicPairs(ranked: string[]): [string, string][] {
  const pairs: [string, string][] = [];
  const half = Math.floor(ranked.length / 2);
  for (let i = 0; i < half; i++) {
    const better = ranked[i]!;
    const worse = ranked[ranked.length - 1 - i]!;
    pairs.push([worse, better]);
  }
  return pairs;
}

export function advance(s: State) {
  let changed = true;
  while (changed) {
    changed = advanceStateFixtures(s) || advanceSerieDFixtures(s);
    const has = (c: Comp, st: string) => s.fixtures.some((f) => f.comp === c && f.stage === st);
    const stageDone = (c: Comp, st: string) => { const t = tiesOf(s.fixtures, c, st); return t.length > 0 && t.every((x) => tieWinner(x) !== null); };
    const winners = (c: Comp, st: string) => tiesOf(s.fixtures, c, st).map((t) => tieWinner(t)!);
    const done = (c: Comp, st: string) => { const g = s.fixtures.filter((f) => f.comp === c && f.stage === st); return g.length > 0 && g.every((f) => f.played); };
    const rankOf = (c: Comp): ((t: string) => number) => {
      const order = c === "SC" ? scRanking(s) : leagueTable(s, c as "SA").map((r) => r.team);
      return (t) => order.indexOf(t);
    };
    const koStage = (c: Comp, st: string, pairs: [string, string][], seeded: boolean) => {
      const rk = seeded ? rankOf(c) : null;
      for (let [a, b] of pairs) {
        if (rk && rk(a) < rk(b)) [a, b] = [b, a];
        addTie(s, c, st, a, b, rk ? b : undefined);
      }
    };

    if (!has("MER", "G") && stageDone("MER", "PRE")) {
      addGroups(s, "MER", drawGroups([...s.participants.mer, ...winners("MER", "PRE")], 4, (t) => teamCountry(s, t)), GROUP_DATES); changed = true;
    }
    if (!has("CDB", "F1") && stageDone("CDB", "PRE")) {
      const pre = new Set(tiesOf(s.fixtures, "CDB", "PRE").flat().flatMap((f) => [f.home, f.away]));
      const teams = [...cdbTeams(s.participants).filter((t) => !pre.has(t)), ...winners("CDB", "PRE")].slice(0, 64);
      koStage("CDB", "F1", buildCdbPairs(s, teams), false); changed = true;
    }
    const groupsFull = (g: Record<string, { team: string }[]>, n: number) => GL.every((k) => (g[k]?.length ?? 0) >= n);
    if (!has("LIB", "QF") && done("LIB", "G") && groupsFull(groupTables(s, "LIB"), 2)) {
      const g = groupTables(s, "LIB");
      const qualifiers = GL.flatMap((k) => [g[k]![0]!.team, g[k]![1]!.team]);
      koStage("LIB", "QF", olympicPairs(sortByCampaign(s, "LIB", qualifiers)), false); changed = true;
    }
    if (!has("MER", "QF") && done("MER", "G") && done("LIB", "G") && groupsFull(groupTables(s, "MER"), 1) && groupsFull(groupTables(s, "LIB"), 3)) {
      const m = groupTables(s, "MER"), l = groupTables(s, "LIB");
      const qualifiers = [...GL.map((k) => m[k]![0]!.team), ...GL.map((k) => l[k]![2]!.team)];
      koStage("MER", "QF", olympicPairs(sortByCampaign(s, "MER", qualifiers, "LIB")), false);
      changed = true;
    }
    for (const c of ["SA", "SB"] as Comp[]) if (!has(c, "QF") && done(c, "L")) {
      const t = leagueTable(s, c as "SA").map((r) => r.team);
      koStage(c, "QF", [[t[7]!, t[0]!], [t[4]!, t[3]!], [t[6]!, t[1]!], [t[5]!, t[2]!]], true); changed = true;
    }
    const legacySC = isLegacySerieC(s.fixtures);
    if (!legacySC && !has("SC", "G2") && done("SC", "G") && groupsFull(groupTables(s, "SC"), 4)) {
      const g = groupTables(s, "SC");
      const crossed = GL.map((_, offset) => GL.flatMap((__, position) => {
        const key = GL[(offset + position) % 4];
        const row = key ? g[key]?.[position] : undefined;
        return row ? [row.team] : [];
      }));
      addGroups(s, "SC", crossed, [42, 43, 44, 45, 46, 47], "G2", true, ["1", "2", "3", "4"]);
      changed = true;
    }
    if (!legacySC && !has("SC", "QF") && done("SC", "G2")) {
      const g = groupTables(s, "SC", "G2");
      if (["1", "2", "3", "4"].every((k) => (g[k]?.length ?? 0) === 4)) {
        const qualifiers = new Set(Object.values(g).flatMap((rows) => rows.slice(0, 2).map((r) => r.team)));
        koStage("SC", "QF", olympicPairs(scRanking(s).filter((t) => qualifiers.has(t))), false);
        changed = true;
      }
    }
    for (const c of Object.keys(CHAIN) as Comp[]) {
      const ch = c === "SC" && legacySC ? ["R16", "QF", "SF", "F"] : CHAIN[c] ?? [];
      for (let i = 0; i < ch.length - 1; i++) if (stageDone(c, ch[i]!) && !has(c, ch[i + 1]!)) {
        const w = winners(c, ch[i]!);
        const pairs: [string, string][] = c === "CDB"
          ? buildCdbPairs(s, w)
          : c === "LIB" || c === "MER"
            ? olympicPairs(sortByCampaign(s, c, w))
            : c === "SC" && !legacySC
              ? olympicPairs(scRanking(s).filter((t) => w.includes(t)))
              : Array.from({ length: Math.floor(w.length / 2) }, (_, k) => [w[k * 2]!, w[k * 2 + 1]!] as [string, string]);
        koStage(c, ch[i + 1]!, pairs, c === "SA" || c === "SB" || (c === "SC" && legacySC)); changed = true;
      }
    }
        const lc = champion(s, "LIB");
    if (lc && !has("MUN", "F")) { addSingle(s, "MUN", lc, s.participants.europe, 54); changed = true; }
    const ac = champion(s, "SA"), cc = champion(s, "CDB");
    if (ac && cc && !has("REC", "F")) {
      let opp = cc;
      if (cc === ac) { const f = tiesOf(s.fixtures, "SA", "F")[0]![0]!; opp = f.home === ac ? f.away : f.home; }
      addSingle(s, "REC", ac, opp, 53); changed = true;
    }
    if (s.season >= 2008 && !has("CDB", "SEL") && s.revealed >= 52) {
      const used = new Set([...s.participants.sa, ...s.participants.sb, ...scTeams(s.participants), ...s.participants.lib, ...s.participants.mer, ...s.participants.merPre]);
      const sdPools = s.fixtures.filter((f) => f.comp === "SD").flatMap((f) => [f.home, f.away]);
      const pool = shuffle([...new Set(sdPools.filter((t) => !used.has(t)))]);
      const needPairs = Math.max(0, 64 - cdbTeams(s.participants).length);
      for (let i = 0; i + 1 < pool.length && i < needPairs * 2; i += 2) {
        addTie(s, "CDB", "SEL", pool[i]!, pool[i + 1]!);
      }
      if (needPairs > 0) changed = true;
    }

  }
}

// ---------- ações ----------
export const santosFixture = (s: State, d: number) =>
  s.fixtures.find((f) => f.date === d && !f.skipped && (f.home === SANTOS || f.away === SANTOS));

/** Simula as partidas não jogadas de uma data sem avançar o calendário nem gerar fases seguintes. */
export function simulateRound(s: State, date = s.revealed + 1) {
  if (date < 1 || date > LAST_DATE) return;
  for (const f of s.fixtures) if (f.date === date && !f.played && !f.skipped) simFixture(s, f);
  applySkips(s);
}

/** Confirma a rodada pendente (s.revealed + 1), avança o calendário, aplica ausências e gera próximas fases. */
export function confirmRound(s: State) {
  const d = s.revealed + 1;
  if (d > LAST_DATE) return;
  simulateRound(s, d);
  s.revealed = d;
  tickPlayerStatuses(s.players);
  if (s.pendingAbsences) {
    for (const [id, a] of Object.entries(s.pendingAbsences)) {
      const p = s.players.find((x) => x.id === id);
      if (p) setPlayerStatus(p, a.status, a.dates);
    }
    delete s.pendingAbsences;
  }
  applySkips(s);
  advance(s);
  syncDiscipline(s);
  if (d === LAST_FIRST_SEMESTER_DATE) processMidSeasonTurn(s);
  if (d === LAST_DATE) processEndOfSeasonLoanAlerts(s);
}

export function revealNext(s: State) {
  confirmRound(s);
}

export function setScore(
  s: State, id: string, hg: number, ag: number, ph?: number, pa?: number,
  options?: { skipAdvance?: boolean },
) {
  const f = s.fixtures.find((x) => x.id === id);
  if (!f) return;
  f.hg = hg; f.ag = ag; f.played = true;
  if (ph != null && pa != null && needsPens(s, f, hg, ag)) { f.ph = ph; f.pa = pa; } else { delete f.ph; delete f.pa; }
  applySkips(s);
  if (!options?.skipAdvance) advance(s);
  syncDiscipline(s);
}

export function computeDisciplineByPlayer(
  s: Pick<State, "fixtures" | "sumulas" | "players">,
  stopBeforeFixtureId?: string,
): Record<string, Partial<Record<Comp, CompDiscipline>>> {
  const map: Record<string, Partial<Record<Comp, CompDiscipline>>> = {};
  const ids = new Set<string>(s.players.map((p) => p.id));
  for (const raw of Object.values(s.sumulas)) {
    const sm = normalizeSumula(raw);
    for (const id of [...sm.starters, ...sm.subs, ...sm.yellows, ...sm.reds]) ids.add(id);
  }
  for (const id of ids) map[id] = {};

  const santosPlayed = s.fixtures
    .filter((f) => f.played && !f.skipped && (f.home === SANTOS || f.away === SANTOS))
    .sort((a, b) => a.date - b.date || a.id.localeCompare(b.id));

  for (const f of santosPlayed) {
    if (stopBeforeFixtureId && f.id === stopBeforeFixtureId) break;
    const rawSm = s.sumulas[f.id];
    const sm = rawSm ? normalizeSumula(rawSm) : null;
    const played = new Set(sm ? [...sm.starters, ...sm.subs] : []);

    for (const pid of ids) {
      const compMap = map[pid];
      const cur = compMap?.[f.comp];
      if (cur && cur.banGames > 0 && !played.has(pid)) {
        cur.banGames -= 1;
        if (cur.banGames === 0) cur.yellows = 0;
      }
    }

    if (!sm) continue;
    for (const pid of played) {
      const gotYellow = sm.yellows.includes(pid);
      const gotRed = sm.reds.includes(pid);
      if (!gotYellow && !gotRed) continue;
      let compMap = map[pid];
      if (!compMap) { compMap = {}; map[pid] = compMap; }
      let cur = compMap[f.comp];
      if (!cur) { cur = emptyDiscipline(); compMap[f.comp] = cur; }
      if (gotYellow) cur.yellows += 1;
      if (gotRed || (gotYellow && cur.yellows >= 3 && cur.yellows % 3 === 0)) {
        cur.suspensions += 1;
        cur.banGames += cur.suspensions;
      }
    }
  }

  for (const pid of Object.keys(map)) {
    const compMap = map[pid]!;
    for (const comp of COMP_KEYS) {
      const d = compMap[comp];
      if (d && d.yellows === 0 && d.suspensions === 0 && d.banGames === 0) delete compMap[comp];
    }
  }
  return map;
}

export function syncDiscipline(s: State) {
  const map = computeDisciplineByPlayer(s);
  for (const p of s.players) {
    const disc = map[p.id];
    if (disc && Object.keys(disc).length > 0) p.discipline = disc;
    else delete p.discipline;
  }
}

export function semesterOfComp(comp: Comp): Semester {
  return comp === "PAU" || comp === "CDB" || comp === "LIB" || comp === "MER" ? 1 : 2;
}

export function semesterOfDate(date: number): Semester {
  return date <= LAST_FIRST_SEMESTER_DATE ? 1 : 2;
}

export function currentSemester(s: Pick<State, "revealed">): Semester {
  return s.revealed >= LAST_FIRST_SEMESTER_DATE ? 2 : 1;
}

export function playerAge(birthYear: number, season: number, semester: Semester): number {
  return semester === 1 ? season - birthYear - 1 : season - birthYear;
}

export function formatLoanClub(club: string, parentClub: string): string {
  const cleanClub = club.trim();
  const cleanParent = parentClub.trim();
  if (!cleanClub) return "";
  if (/\(emp\s+[^)]+\)/i.test(cleanClub)) return cleanClub;
  return cleanParent ? `${cleanClub} (emp ${cleanParent})` : cleanClub;
}

export function parseLoanClub(club: string): { club: string; parentClub: string } | null {
  const m = club.trim().match(/^(.+?)\s*\(emp\s+([^)]+)\)\s*$/i);
  if (!m) return null;
  return { club: m[1]!.trim(), parentClub: m[2]!.trim() };
}

export function sortCareerRows(rows: CareerRow[]): CareerRow[] {
  return [...rows].sort((a, b) => b.year - a.year);
}

export function moveCareerRow(rows: CareerRow[], index: number, direction: "up" | "down"): CareerRow[] {
  if (index < 0 || index >= rows.length) return rows;
  const cur = rows[index]!;
  // Troca com a linha mais próxima do mesmo ano na direção pedida (linhas de outros anos não mudam de lugar).
  let target = -1;
  if (direction === "up") { for (let k = index - 1; k >= 0; k--) if (rows[k]!.year === cur.year) { target = k; break; } }
  else { for (let k = index + 1; k < rows.length; k++) if (rows[k]!.year === cur.year) { target = k; break; } }
  if (target < 0) return rows;
  const adj = rows[target]!;
  const next = [...rows];
  next[index] = adj;
  next[target] = cur;
  return next;
}

export const MAX_CLUBS_PER_YEAR = 2;

/** Anos da Tabela de Carreira com mais clubes do que o permitido (máximo de 2 por ano). */
export function careerYearsOverLimit(rows: CareerRow[]): number[] {
  const n = new Map<number, number>();
  for (const r of rows) n.set(r.year, (n.get(r.year) ?? 0) + 1);
  return [...n].filter(([, c]) => c > MAX_CLUBS_PER_YEAR).map(([y]) => y).sort((a, b) => b - a);
}

function parseOgolInt(token: string): number | null {
  const t = token.trim();
  if (t === "-" || t === "–" || t === "—") return 0;
  if (/^\d+$/.test(t)) return Number(t);
  return null;
}

function parseOgolYear(token: string): number | null {
  const m = token.trim().match(/^(\d{4})(?:\s*[/-]\s*\d{2,4})?$/);
  if (!m) return null;
  const yr = Number(m[1]);
  return yr >= 1900 && yr <= 2100 ? yr : null;
}

/** Extrai linhas de histórico coladas do Ogol (Ano, Clube, Jogos e Gols), ordenando por ano decrescente. */
export function parseOgolCareerText(text: string): CareerRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const rows: CareerRow[] = [];
  const isHeaderOrTotal = (line: string) =>
    /^(?:época|epoca|ano|temporada|clube|equipa|time|total|totais|resumo|competição|jogos|gols|golos)\b/i.test(line);

  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (isHeaderOrTotal(line)) {
      i++;
      continue;
    }

    // Caso 1: Tabela separada por TAB (cópia direta de tabela HTML no navegador)
    if (line.includes("\t")) {
      const cells = line.split("\t").map((c) => c.trim()).filter((c) => c.length > 0);
      const yr = cells[0] ? parseOgolYear(cells[0]) : null;
      if (yr !== null && cells.length >= 2) {
        const club = cells[1] ?? "";
        if (club && !isHeaderOrTotal(club)) {
          const nums = cells.slice(2).map(parseOgolInt).filter((n): n is number => n !== null);
          rows.push({ year: yr, club: club.replace(/\s+/g, " "), j: nums[0] ?? 0, g: nums[1] ?? 0 });
        }
        i++;
        continue;
      }
    }

    // Caso 2: Linha única separada por espaços (ex: "2003 Santos 45 12" ou "2000/01 Urawa Reds (emp Santos) 15 3")
    const singleMatch = line.match(/^(\d{4}(?:\s*[/-]\s*\d{2,4})?)\s+(.+)$/);
    if (singleMatch) {
      const yr = parseOgolYear(singleMatch[1]!);
      const rest = singleMatch[2]!.trim();
      if (yr !== null && rest) {
        const parts = rest.split(/\s+/);
        const trailingNums: number[] = [];
        while (parts.length > 1) {
          const last = parts[parts.length - 1]!;
          const num = parseOgolInt(last);
          if (num === null) break;
          trailingNums.unshift(num);
          parts.pop();
        }
        const club = parts.join(" ").trim();
        if (club && !isHeaderOrTotal(club)) {
          rows.push({ year: yr, club, j: trailingNums[0] ?? 0, g: trailingNums[1] ?? 0 });
          i++;
          continue;
        }
      }
    }

    // Caso 3: Células em linhas separadas (Ano em uma linha, Clube na seguinte, J e G nas próximas)
    const yrOnly = parseOgolYear(line);
    if (yrOnly !== null && i + 1 < lines.length) {
      const clubLine = lines[i + 1]!;
      if (!isHeaderOrTotal(clubLine) && parseOgolYear(clubLine) === null && parseOgolInt(clubLine) === null) {
        let jVal = 0;
        let gVal = 0;
        let advanceBy = 2;
        if (i + 2 < lines.length) {
          const maybeJ = parseOgolInt(lines[i + 2]!);
          if (maybeJ !== null) {
            jVal = maybeJ;
            advanceBy = 3;
            if (i + 3 < lines.length) {
              const maybeG = parseOgolInt(lines[i + 3]!);
              if (maybeG !== null) {
                gVal = maybeG;
                advanceBy = 4;
              }
            }
          }
        }
        rows.push({ year: yrOnly, club: clubLine.replace(/\s+/g, " "), j: jVal, g: gVal });
        i += advanceBy;
        continue;
      }
    }

    i++;
  }

  return sortCareerRows(rows);
}

export function getPlayerSemesterAssignment(p: Player, semester: Semester): SemesterClubAssignment | undefined {
  if (!p.semesters) return { club: SANTOS, kind: "owned" };
  return p.semesters[semester];
}

export function ensurePlayerSemesters(p: Player): Partial<Record<Semester, SemesterClubAssignment>> {
  if (p.semesters) return { ...p.semesters };
  return {
    1: { club: SANTOS, kind: "owned" },
    2: { club: SANTOS, kind: "owned" },
  };
}

export function isPlayerActiveAtSantos(p: Player, semester: Semester): boolean {
  const a = getPlayerSemesterAssignment(p, semester);
  return Boolean(a && a.club === SANTOS && (a.kind === "owned" || a.kind === "loan_in"));
}

export function isPlayerLoanedOut(p: Player, semester: Semester): SemesterClubAssignment | null {
  const a = getPlayerSemesterAssignment(p, semester);
  return a && a.kind === "loan_out" ? a : null;
}

export function isPlayerLoanedIn(p: Player, semester: Semester): SemesterClubAssignment | null {
  const a = getPlayerSemesterAssignment(p, semester);
  return a && a.kind === "loan_in" ? a : null;
}

export function belongsToOpponent(p: Player, f: Fixture): boolean {
  const loan = isPlayerLoanedIn(p, semesterOfComp(f.comp));
  const opponent = f.home === SANTOS ? f.away : f.away === SANTOS ? f.home : undefined;
  return Boolean(loan?.parentClub && opponent && baseClubName(loan.parentClub) === baseClubName(opponent));
}

/** Departure records override stale legacy assignments without changing stored reports. */
function rosterSeasonPlayer(s: State, season: number, p: Player): Player {
  const records = seasonTransfers(s, season).filter((tr) => tr.playerId === p.id);
  const departure = [...records].reverse().find((tr) => tr.semester === 1 && tr.direction === "out" && (tr.kind === "permanent_out" || tr.kind === "loan_out" || tr.kind === "loan_out_renew"));
  const legacyDeparture = !departure && p.leftSeason === season && p.leftSemester === 1;
  if (!departure && !legacyDeparture) return p;
  const returned = records.some((tr) => tr.semester === 2 && tr.direction === "in");
  const club = departure?.club ?? p.lastClub ?? "Outro clube";
  const isLoan = departure?.kind === "loan_out" || departure?.kind === "loan_out_renew";
  const sem2: SemesterClubAssignment = returned
    ? { club: SANTOS, kind: "owned" }
    : isLoan
      ? { club, kind: "loan_out", parentClub: SANTOS }
      : { club, kind: "external" };
  return {
    ...p,
    semesters: {
      1: isLoan ? { club, kind: "loan_out", parentClub: SANTOS } : { club, kind: "external" },
      2: sem2,
    },
  };
}

/** Only Santos spells and outgoing loans belong on the semester roster. */
export function semesterRoster(s: State, season: number, semester: Semester): Player[] {
  const source = season === s.season
    ? [...s.players, ...(s.exPlayers ?? []).filter((p) => p.leftSeason === season)]
    : historicalRoster(s, season);
  const unique = new Map(source.map((p) => [p.id, p]));
  return [...unique.values()].map((p) => rosterSeasonPlayer(s, season, p)).filter((p) => isPlayerActiveAtSantos(p, semester) || isPlayerLoanedOut(p, semester));
}

export function playerSemesterBadge(p: Player, semester: Semester): string | null {
  const a = getPlayerSemesterAssignment(p, semester);
  if (!a) return null;
  if (a.kind === "loan_out") return `Emprestado ao ${a.club}`;
  if (a.kind === "loan_in") return `Emprestado pelo ${a.parentClub ?? "Outro clube"}`;
  if (a.kind === "external") return `Atuou por ${a.club}`;
  return null;
}

function baseClubName(club: string): string {
  const parsed = parseLoanClub(club);
  return (parsed ? parsed.club : club).trim().toLowerCase();
}

export function playerDistinctClubsInYear(
  p: Player,
  season: number,
  override?: { semester: Semester; club: string },
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (raw: string | undefined) => {
    const clean = raw?.trim();
    if (!clean) return;
    const parsed = parseLoanClub(clean);
    const display = (parsed ? parsed.club : clean).trim();
    const key = display.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(display);
    }
  };
  for (const sem of [1, 2] as Semester[]) {
    if (override && override.semester === sem) {
      push(override.club);
    } else {
      push(getPlayerSemesterAssignment(p, sem)?.club);
    }
  }
  for (const c of p.career) {
    if (c.year === season) push(c.club);
  }
  return out;
}

export function hasPlayedForSantosInSemester(
  s: Pick<State, "fixtures" | "sumulas">,
  playerId: string,
  semester: Semester,
): boolean {
  const fixtureById = new Map(s.fixtures.map((f) => [f.id, f]));
  for (const [fid, raw] of Object.entries(s.sumulas)) {
    const f = fixtureById.get(fid);
    const sem: Semester = f ? semesterOfComp(f.comp) : 1;
    if (sem !== semester) continue;
    const sm = normalizeSumula(raw);
    if (sm.starters.includes(playerId) || sm.subs.includes(playerId)) return true;
  }
  return false;
}

export function canAssignPlayerToSemester(
  s: Pick<State, "season" | "fixtures" | "sumulas">,
  p: Player,
  semester: Semester,
  targetClub: string,
): { ok: boolean; reason?: string } {
  const cleanTarget = targetClub.trim();
  if (!cleanTarget) return { ok: false, reason: "Informe o nome do clube." };
  const targetIsSantos = baseClubName(cleanTarget) === SANTOS.toLowerCase();

  if (!targetIsSantos && hasPlayedForSantosInSemester(s, p.id, semester)) {
    return {
      ok: false,
      reason: `${p.name || "Atleta"} já atuou pelo Santos no ${semester}º Semestre. Pela regra de 1 clube por semestre, a transferência só pode ocorrer no ${semester === 1 ? "2º Semestre" : "próximo ano"}.`,
    };
  }

  const current = p.semesters?.[semester];
  if (targetIsSantos && current && baseClubName(current.club) !== SANTOS.toLowerCase()) {
    return {
      ok: false,
      reason: `${p.name || "Atleta"} já possui vínculo com ${current.club} no ${semester}º Semestre (máximo de 1 clube por semestre).`,
    };
  }

  const clubs = playerDistinctClubsInYear(p, s.season, { semester, club: cleanTarget });
  if (clubs.length > 2) {
    return {
      ok: false,
      reason: `Limite anual excedido: um atleta pode atuar por no máximo 2 clubes distintos no ano inteiro (${clubs.join(", ")}).`,
    };
  }

  return { ok: true };
}

export function playersForFixture(s: State, f: Fixture): Player[] {
  const sem = semesterOfComp(f.comp);
  const map = computeDisciplineByPlayer(s, f.played ? f.id : undefined);
  const sm = s.sumulas[f.id] ? normalizeSumula(s.sumulas[f.id]!) : null;
  const smIds = new Set(sm ? [...sm.starters, ...(sm.bank ?? []), ...sm.subs, ...(sm.injured ?? [])] : []);

  const active = s.players.map((p) => rosterSeasonPlayer(s, s.season, p)).filter((p) => isPlayerActiveAtSantos(p, sem) || (f.played && smIds.has(p.id)));
  const includedIds = new Set(active.map((p) => p.id));
  const archivedFromEx = (s.exPlayers ?? []).map((p) => rosterSeasonPlayer(s, s.season, p)).filter(
    (p) => !includedIds.has(p.id) && ((f.played && smIds.has(p.id)) || (p.leftSeason === s.season && isPlayerActiveAtSantos(p, sem))),
  );

  return [...active, ...archivedFromEx].map((p) => {
    const disc = map[p.id];
    const { discipline: _old, ...rest } = p;
    return disc && Object.keys(disc).length > 0 ? { ...rest, discipline: disc } : rest;
  });
}

export interface PlayerStatRow {
  j: number; tit: number; res: number; g: number; inj: number; am: number; vm: number;
}

export function playerSeasonStats(s: State, comp?: Comp, semester?: Semester): Record<string, PlayerStatRow> {
  const m: Record<string, PlayerStatRow> = {};
  const get = (id: string) => (m[id] ??= { j: 0, tit: 0, res: 0, g: 0, inj: 0, am: 0, vm: 0 });
  const byId = new Map([...(s.exPlayers ?? []), ...s.players].map((p) => [p.id, p]));
  const fixtureById = new Map(s.fixtures.map((f) => [f.id, f]));
  for (const [fixtureId, report] of Object.entries(s.sumulas)) {
    const f = fixtureById.get(fixtureId);
    if (comp && f?.comp !== comp) continue;
    if (semester !== undefined) {
      const fSem: Semester = f ? semesterOfComp(f.comp) : 1;
      if (fSem !== semester) continue;
    }
    const sm = normalizeSumula(report);
    const gc = f?.played && f.hg != null && f.ag != null
      ? (f.home === SANTOS ? f.ag : f.away === SANTOS ? f.hg : 0)
      : 0;
    sm.starters.forEach((id) => {
      get(id).j++;
      get(id).tit++;
      if (gc > 0 && byId.get(id)?.sector === "G") get(id).g -= gc;
    });
    sm.subs.forEach((id) => {
      get(id).j++;
      get(id).res++;
      if (gc > 0 && byId.get(id)?.sector === "G") get(id).g -= gc;
    });
    Object.entries(sm.goals).forEach(([id, n]) => (get(id).g += n));
    (sm.injured ?? []).forEach((id) => get(id).inj++);
    sm.yellows.forEach((id) => get(id).am++);
    sm.reds.forEach((id) => get(id).vm++);
  }
  return m;
}
export function santosRecord(s: State): SeasonRecord {
  const r: SeasonRecord = { season: s.season, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  for (const f of s.fixtures) {
    if (!f.played || (f.home !== SANTOS && f.away !== SANTOS)) continue;
    const gf = f.home === SANTOS ? f.hg! : f.ag!, ga = f.home === SANTOS ? f.ag! : f.hg!;
    r.j++; r.gp += gf; r.gc += ga;
    if (gf > ga) r.v++; else if (gf < ga) r.d++; else r.e++;
  }
  return r;
}

export const seasonFinished = (s: State) => s.started && s.revealed >= LAST_DATE;

/** Ranking final da Série A ou B (campeão, vice, semifinalistas, quartas, resto por pontos). */
export function finalRanking(s: State, c: "SA" | "SB"): string[] {
  const tbl = leagueTable(s, c).map((r) => r.team);
  const pos = (t: string) => tbl.indexOf(t);
  const out: string[] = [];
  const champ = champion(s, c);
  if (champ) out.push(champ);
  for (const st of ["F", "SF", "QF"]) {
    const losers = tiesOf(s.fixtures, c, st).map((t) => { const w = tieWinner(t); const f = t[0]!; return w === f.home ? f.away : f.home; });
    out.push(...losers.filter((x) => !out.includes(x)).sort((a, b) => pos(a) - pos(b)));
  }
  out.push(...tbl.filter((x) => !out.includes(x)));
  return out;
}

/** Ranking final da Série C (campeão, vice, semis, quartas, oitavas, resto por pontos). */
export function finalRankingC(s: State): string[] {
  const tbl = scRanking(s);
  const pos = (t: string) => {
    const i = tbl.indexOf(t);
    return i >= 0 ? i : 999;
  };
  const out: string[] = [];
  const champ = champion(s, "SC");
  if (champ) out.push(champ);
  for (const st of ["F", "SF", "QF", "R16"]) {
    const losers = tiesOf(s.fixtures, "SC", st)
      .map((t) => { const w = tieWinner(t); if (!w) return null; const f = t[0]!; return w === f.home ? f.away : f.home; })
      .filter((x): x is string => x !== null);
    out.push(...losers.filter((x) => !out.includes(x)).sort((a, b) => pos(a) - pos(b)));
  }
  out.push(...tbl.filter((x) => !out.includes(x)));
  for (const t of scTeams(s.participants)) if (!out.includes(t)) out.push(t);
  return out;
}

/** Ranking Técnico anual: 1º-20º Série A (1-20), 1º-20º Série B (21-40), Série C (41+). */
export function computeTechnicalRanking(s: State, nextScReps?: StateRep[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (t: string) => { if (!seen.has(t)) { seen.add(t); out.push(t); } };
  for (const t of finalRanking(s, "SA")) add(t);
  for (const t of finalRanking(s, "SB")) add(t);
  for (const t of finalRankingC(s)) add(t);
  if (nextScReps) {
    const extra = nextScReps.map((r) => r.team).filter((t) => !seen.has(t));
    for (const t of shuffle(extra)) add(t);
  }
  return out;
}

export interface ContinentalSlot {
  team: string;
  country: string;
  label: string;
  auto?: boolean;
}
export interface Transition {
  relA: string[]; upB: string[]; relB: string[]; upC: string[]; relPau: string[];
  lib: string[]; merPre: string[]; mer: string[];
  libSlots: ContinentalSlot[]; merSlots: ContinentalSlot[]; merPreSlots: ContinentalSlot[];
  champs: Partial<Record<Comp, string>>; titleYears: Record<string, number>; autoScReps?: StateRep[]; statePromoSuggestions?: Record<string, string[]>;
}
export function computeTransition(s: State): Transition {
  const champs: Partial<Record<Comp, string>> = {};
  (Object.keys(COMP_NAMES) as Comp[]).forEach((c) => { const w = champion(s, c); if (w) champs[c] = w; });
  const aTbl = leagueTable(s, "SA").map((r) => r.team), bTbl = leagueTable(s, "SB").map((r) => r.team);
  const relA = aTbl.slice(-2);
  const fB = tiesOf(s.fixtures, "SB", "F")[0];
  const upB = fB ? [fB[0]!.home, fB[0]!.away] : bTbl.slice(0, 2);
  const relB = bTbl.filter((t) => !upB.includes(t)).slice(-5);
  const scSF = tiesOf(s.fixtures, "SC", "SF").flat().flatMap((f) => [f.home, f.away]);
  const upC = [...new Set(scSF)];
  const scR = scRanking(s);
  const qfLosers = tiesOf(s.fixtures, "SC", "QF").map((t) => { const w = tieWinner(t); const f = t[0]!; return w === f.home ? f.away : f.home; });
  const best = qfLosers.sort((a, b) => scR.indexOf(a) - scR.indexOf(b))[0];
  if (best) upC.push(best);
  const relPau = leagueTable(s, "PAU").map((r) => r.team).slice(-2); const nextSA = [...s.participants.sa.filter((x) => !relA.includes(x)), ...upB]; const nextSB = [...s.participants.sb.filter((x) => !upB.includes(x) && !relB.includes(x)), ...relA, ...upC]; const autoScReps = computeAutoSerieCReps(s, nextSA, nextSB); const statePromoSuggestions = suggestStatePromotions(s);

  const titleYears = { ...s.titleYears };
  for (const c of ["LIB", "MER"] as Comp[]) {
    const w = champs[c]; if (w) { const k = teamCountry(s, w); if (k in LIB_EXTRA_BY_COUNTRY) titleYears[k] = s.season; }
  }
  const aRank = finalRanking(s, "SA");
  const braCand = [champs.SA, champs.CDB, ...aRank].filter(Boolean) as string[];

  const libSlots: ContinentalSlot[] = [];
  const libSet = new Set<string>();
  const pushLib = (team: string | undefined, country: string, label: string, auto?: boolean) => {
    if (!team || libSet.has(team)) return false;
    libSet.add(team);
    libSlots.push({ team, country, label, ...(auto ? { auto: true } : {}) });
    return true;
  };
  const libHolder = champs.LIB ?? s.participants.lib[0];
  if (libHolder) pushLib(libHolder, teamCountry(s, libHolder), "Campeão Libertadores", true);
  const merHolder = champs.MER ?? s.participants.lib[1];
  if (!pushLib(merHolder, merHolder ? teamCountry(s, merHolder) : "BRA", "Campeão Mercosul", true)) {
    const fallbackBra = braCand.find((t) => !libSet.has(t));
    if (fallbackBra) pushLib(fallbackBra, "BRA", "Brasil (vaga extra)", true);
  }
  let braCount = 0;
  for (const t of braCand) {
    if (braCount >= 2) break;
    if (pushLib(t, "BRA", `Brasil ${braCount + 1}`, true)) braCount++;
  }
  let argCount = 0;
  for (const t of ARG_POOL) {
    if (argCount >= 2) break;
    if (pushLib(t, "ARG", `Argentina ${argCount + 1}`)) argCount++;
  }
  CONMEBOL_OTHER_COUNTRIES.forEach((c, idx) => {
    const pool = [LIB_2000.fixed[idx], ...(CONMEBOL_COUNTRY_POOLS[c] ?? [])].filter(Boolean) as string[];
    const chosen = pool.find((t) => !libSet.has(t)) ?? `${c} 1`;
    pushLib(chosen, c, `Fixo ${c === "ECU" ? "EQU" : c}`);
  });
  const extraOrder = [
    ...Object.entries(titleYears).sort((a, b) => a[1] - b[1]).map(([k]) => k),
    ...CONMEBOL_OTHER_COUNTRIES,
  ];
  let extraIdx = 0;
  for (const k of extraOrder) {
    if (libSlots.length >= 16) break;
    const pool = [LIB_EXTRA_BY_COUNTRY[k], ...(CONMEBOL_COUNTRY_POOLS[k] ?? [])].filter(Boolean) as string[];
    const chosen = pool.find((t) => !libSet.has(t));
    if (chosen && pushLib(chosen, k, `Extra Jejum ${++extraIdx} (${k === "ECU" ? "EQU" : k})`)) {
      // added
    }
  }

  const merSlots: ContinentalSlot[] = [];
  const merSet = new Set<string>();
  const pushMer = (team: string | undefined, country: string, label: string, auto?: boolean) => {
    if (!team || libSet.has(team) || merSet.has(team)) return false;
    merSet.add(team);
    merSlots.push({ team, country, label, ...(auto ? { auto: true } : {}) });
    return true;
  };
  let merBra = 0;
  for (const t of [...aRank.slice(1), ...aRank, ...s.participants.sa]) {
    if (merBra >= 2) break;
    if (pushMer(t, "BRA", `Brasil ${merBra + 1}`, true)) merBra++;
  }
  let merArg = 0;
  for (const t of ARG_POOL) {
    if (merArg >= 2) break;
    if (pushMer(t, "ARG", `Argentina ${merArg + 1}`)) merArg++;
  }
  CONMEBOL_OTHER_COUNTRIES.forEach((c, idx) => {
    const pool = [MER_2000.fixed[idx], ...(CONMEBOL_COUNTRY_POOLS[c] ?? [])].filter(Boolean) as string[];
    const chosen = pool.find((t) => !libSet.has(t) && !merSet.has(t)) ?? `${c} (Mer)`;
    pushMer(chosen, c, `Direto ${c === "ECU" ? "EQU" : c}`);
  });

  const merPreSlots: ContinentalSlot[] = [];
  const preSet = new Set<string>();
  CONMEBOL_OTHER_COUNTRIES.forEach((c, idx) => {
    const pool = [MER_2000.pre[idx], ...(CONMEBOL_COUNTRY_POOLS[c] ?? [])].filter(Boolean) as string[];
    const chosen = pool.find((t) => !libSet.has(t) && !merSet.has(t) && !preSet.has(t)) ?? `${c} (Pré)`;
    preSet.add(chosen);
    merPreSlots.push({ team: chosen, country: c, label: `Preliminar ${c === "ECU" ? "EQU" : c}` });
  });

  return {
    relA, upB, relB, upC, relPau,
    lib: libSlots.map((x) => x.team),
    mer: merSlots.map((x) => x.team),
    merPre: merPreSlots.map((x) => x.team),
    libSlots, merSlots, merPreSlots,
    champs, titleYears, autoScReps, statePromoSuggestions,
  };
}

export function livePlayerStatsList(s: State, comp?: Comp): ArchivedPlayerStat[] {
  const st = playerSeasonStats(s, comp);
  const byId = new Map([...(s.exPlayers ?? []), ...s.players].map((p) => [p.id, p]));
  const ids = comp ? Object.keys(st) : [...new Set([...s.players.map((p) => p.id), ...Object.keys(st)])];
  return ids.map((id) => {
    const p = byId.get(id);
    const row = st[id] ?? { j: 0, tit: 0, res: 0, g: 0, inj: 0, am: 0, vm: 0 };
    return {
      id,
      name: p?.name ?? id,
      number: p?.number ?? 0,
      country: p?.country ?? "BRA",
      sector: p?.sector ?? "MC",
      ...row,
    };
  });
}

function upsertCareerForSeason(
  p: Player,
  season: number,
  statsAll: PlayerStatRow | undefined,
  statsS1: PlayerStatRow | undefined,
  statsS2: PlayerStatRow | undefined,
): CareerRow[] {
  const s1 = getPlayerSemesterAssignment(p, 1);
  const s2 = getPlayerSemesterAssignment(p, 2);

  const labelForSantosSpell = (a: SemesterClubAssignment | undefined): string | null => {
    if (!a || a.club !== SANTOS) return null;
    if (a.kind === "loan_in") return formatLoanClub(SANTOS, a.parentClub ?? "Outro clube");
    if (a.kind === "owned") return SANTOS;
    return null;
  };
  const labelForLoanOut = (a: SemesterClubAssignment | undefined): string | null => {
    if (!a || a.kind !== "loan_out") return null;
    return formatLoanClub(a.club, SANTOS);
  };

  const s1Santos = labelForSantosSpell(s1);
  const s2Santos = labelForSantosSpell(s2);
  const s1LoanOut = labelForLoanOut(s1);
  const s2LoanOut = labelForLoanOut(s2);

  const existingSeasonRows = p.career.filter((c) => c.year === season);
  const otherYearRows = p.career.filter((c) => c.year !== season);

  const isSantosSpellClub = (club: string) => {
    const clean = club.trim().toLowerCase();
    return clean === SANTOS.toLowerCase() || clean.startsWith(`${SANTOS.toLowerCase()} (emp `);
  };

  const seasonRows: CareerRow[] = [];

  if (s1Santos && s2Santos && s1Santos === s2Santos) {
    // Atuou apenas pelo Santos (ou mesmo empréstimo ao Santos) nos 2 semestres
    seasonRows.push({ year: season, club: s1Santos, j: statsAll?.j ?? 0, g: statsAll?.g ?? 0 });
    for (const c of existingSeasonRows) {
      if (!isSantosSpellClub(c.club)) seasonRows.push(c);
    }
  } else {
    // Passagens distintas entre 1º e 2º semestre (ordem mais recente no topo: 2º semestre antes do 1º)
    const handledClubs = new Set<string>();
    const pushLoanOut = (clubName: string) => {
      const key = clubName.toLowerCase();
      if (handledClubs.has(key)) return;
      handledClubs.add(key);
      const prev = existingSeasonRows.find((c) => c.club.trim().toLowerCase() === key);
      seasonRows.push({ year: season, club: clubName, j: prev?.j ?? 0, g: prev?.g ?? 0 });
    };

    if (s2Santos) {
      handledClubs.add(s2Santos.toLowerCase());
      seasonRows.push({ year: season, club: s2Santos, j: statsS2?.j ?? 0, g: statsS2?.g ?? 0 });
    } else if (s2LoanOut) {
      pushLoanOut(s2LoanOut);
    }

    if (s1Santos) {
      const key = s1Santos.toLowerCase();
      if (!handledClubs.has(key)) {
        handledClubs.add(key);
        seasonRows.push({ year: season, club: s1Santos, j: statsS1?.j ?? 0, g: statsS1?.g ?? 0 });
      }
    } else if (s1LoanOut) {
      pushLoanOut(s1LoanOut);
    }

    for (const c of existingSeasonRows) {
      const key = c.club.trim().toLowerCase();
      if (!handledClubs.has(key) && !isSantosSpellClub(c.club)) {
        seasonRows.push(c);
      }
    }
  }

  return sortCareerRows([...otherYearRows, ...seasonRows]);
}

function recordTransfer(
  s: State,
  tr: Omit<TransferRecord, "id">,
) {
  const list = s.transfers ?? [];
  list.push({ id: crypto.randomUUID(), ...tr });
  s.transfers = list;
}

function transferBaseline(p: Player, inRoster: boolean): NonNullable<TransferRecord["before"]> {
  return { semesters: structuredClone(ensurePlayerSemesters(p)), inRoster };
}

function transferAssignment(tr: TransferRecord): SemesterClubAssignment {
  if (tr.direction === "in") return tr.kind === "loan_in" || tr.kind === "loan_in_renew"
    ? { club: SANTOS, kind: "loan_in", parentClub: tr.club }
    : { club: SANTOS, kind: "owned" };
  return tr.kind === "loan_out" || tr.kind === "loan_out_renew"
    ? { club: tr.club, kind: "loan_out", parentClub: SANTOS }
    : { club: tr.club, kind: "external" };
}

function applyTransferAssignment(p: Player, tr: TransferRecord) {
  const semesters = ensurePlayerSemesters(p);
  semesters[tr.semester] = transferAssignment(tr);
  if (tr.semester === 1 && (tr.kind === "permanent_in" || tr.kind === "loan_return_in") && !semesters[2]) semesters[2] = { club: SANTOS, kind: "owned" };
  if (tr.semester === 1 && (tr.kind === "permanent_out" || tr.kind === "loan_return_out")) {
    semesters[1] = tr.before?.semesters[1]?.club === SANTOS ? tr.before.semesters[1] : { club: SANTOS, kind: "owned" };
    semesters[2] = { club: tr.club, kind: "external" };
  }
  p.semesters = semesters;
}

export function seasonTransfers(s: State, season: number): TransferRecord[] {
  const records = new Map<string, TransferRecord>();
  for (const tr of [...(s.transfers ?? []), ...(s.history.find((h) => h.season === season)?.transfers ?? [])]) {
    if (tr.season === season) records.set(tr.id, tr);
  }
  return [...records.values()];
}

function writeSeasonTransfers(s: State, season: number, records: TransferRecord[]) {
  s.transfers = [...(s.transfers ?? []).filter((tr) => tr.season !== season), ...records];
  for (const h of s.history) if (h.season === season) h.transfers = structuredClone(records);
}

/** Corrects only assignments; existing reports, scores, statistics and careers are never deleted. */
export function changeTransfer(s: State, id: string, changes?: { semester: Semester; club: string }): { ok: true } | { ok: false; error: string } {
  const tr = [...(s.transfers ?? []), ...s.history.flatMap((h) => h.transfers ?? [])].find((t) => t.id === id);
  if (!tr) return { ok: false, error: "Transferência não encontrada." };
  if (changes && (!changes.club.trim() || (changes.semester !== 1 && changes.semester !== 2))) return { ok: false, error: "Informe semestre e clube válidos." };
  const records = structuredClone(seasonTransfers(s, tr.season));
  const playerRecords = records.filter((t) => t.playerId === tr.playerId);
  const p = tr.season === s.season
    ? s.players.find((p) => p.id === tr.playerId) ?? s.exPlayers?.find((p) => p.id === tr.playerId)
    : historicalRoster(s, tr.season).find((p) => p.id === tr.playerId);
  if (!p) return { ok: false, error: "Ficha do atleta não encontrada." };
  const draft = structuredClone(p);
  const first = playerRecords[0];
  if (first?.before) draft.semesters = structuredClone(first.before.semesters);
  else {
    // Legacy records: undo the affected spell, retaining the other semester.
    draft.semesters = ensurePlayerSemesters(draft);
    if (tr.direction === "in") {
      delete draft.semesters[tr.semester];
      if (tr.semester === 1 && tr.kind === "permanent_in") delete draft.semesters[2];
    } else {
      draft.semesters[tr.semester] = { club: SANTOS, kind: "owned" };
      if (tr.semester === 1 && tr.kind === "permanent_out") draft.semesters[2] = { club: SANTOS, kind: "owned" };
    }
  }
  const next = records.flatMap((t) => t.id !== id ? [t] : changes ? [{ ...t, semester: changes.semester, club: changes.club.trim() }] : []);
  for (const t of next.filter((t) => t.playerId === tr.playerId).sort((a, b) => a.semester - b.semester)) {
    t.before = transferBaseline(draft, true);
    applyTransferAssignment(draft, t);
  }
  if (changes && playerDistinctClubsInYear(draft, tr.season).length > MAX_CLUBS_PER_YEAR) return { ok: false, error: "Limite anual excedido: no máximo 2 clubes por ano." };
  writeSeasonTransfers(s, tr.season, next);
  if (tr.season === s.season) {
    s.players = s.players.filter((p) => p.id !== draft.id);
    s.exPlayers = (s.exPlayers ?? []).filter((p) => p.id !== draft.id);
    if (isPlayerActiveAtSantos(draft, 1) || isPlayerActiveAtSantos(draft, 2) || isPlayerLoanedOut(draft, 1) || isPlayerLoanedOut(draft, 2)) {
      delete draft.leftSeason; delete draft.leftSemester; delete draft.lastClub;
      s.players.push(draft);
    } else upsertExPlayer(s, { ...draft, leftSeason: tr.season, leftSemester: tr.semester, lastClub: tr.club });
    clearPendingLoan(s, draft.id);
  } else editArchivedPlayer(s, tr.season, draft.id, (p) => { p.semesters = draft.semesters; });
  return { ok: true };
}

/** Removes current membership and its orphan records, retaining historical identities and reports. */
export function deleteRosterPlayer(s: State, playerId: string) {
  const p = s.players.find((p) => p.id === playerId) ?? s.exPlayers?.find((p) => p.id === playerId && p.leftSeason === s.season);
  if (!p) return;
  upsertExPlayer(s, { ...p, semesters: {}, leftSeason: s.season, leftSemester: currentSemester(s) });
  s.players = s.players.filter((p) => p.id !== playerId);
  writeSeasonTransfers(s, s.season, seasonTransfers(s, s.season).filter((tr) => tr.playerId !== playerId));
  clearPendingLoan(s, playerId);
}

export function registerHistoricalTransfer(s: State, input: { season: number; semester: Semester; direction: "in" | "out"; player: Player; club: string; loan: boolean; kind?: TransferKind }): { ok: true } | { ok: false; error: string } {
  const h = s.history.find((h) => h.season === input.season);
  if (!h || input.season === s.season) return { ok: false, error: "Temporada histórica não encontrada." };
  if (!input.club.trim()) return { ok: false, error: "Informe o clube." };
  const full = completeArchivedSnapshot(h, [...s.players, ...(s.exPlayers ?? [])]);
  const p = structuredClone(full.playersSnapshot?.find((p) => p.id === input.player.id) ?? input.player);
  const before = transferBaseline(p, true);
  if (input.direction === "in" && !seasonTransfers(s, input.season).some((tr) => tr.playerId === p.id)) p.semesters = {};
  const tr: TransferRecord = { id: crypto.randomUUID(), season: input.season, semester: input.semester, direction: input.direction,
    kind: input.kind ?? (input.direction === "in" ? (input.loan ? "loan_in" : "permanent_in") : (input.loan ? "loan_out" : "permanent_out")),
    playerId: p.id, playerName: p.name, playerNumber: p.number, playerCountry: p.country, playerSector: p.sector, club: input.club.trim(),
    before: input.direction === "in" ? transferBaseline(p, true) : before };
  applyTransferAssignment(p, tr);
  if (playerDistinctClubsInYear(p, input.season).length > MAX_CLUBS_PER_YEAR) return { ok: false, error: "Limite anual excedido: no máximo 2 clubes por ano." };
  full.playersSnapshot = [...(full.playersSnapshot ?? []).filter((x) => x.id !== p.id), p];
  if (input.direction === "out") {
    p.leftSeason = input.season; p.leftSemester = input.semester; p.lastClub = input.club.trim();
    if (!s.players.some((x) => x.id === p.id)) {
      const known = s.exPlayers?.find((x) => x.id === p.id);
      if (!known?.leftSeason || known.leftSeason <= input.season) upsertExPlayer(s, { ...p, ...(known ? { career: known.career } : {}) });
    }
  }
  s.history = s.history.map((x) => x.season === input.season ? full : x);
  writeSeasonTransfers(s, input.season, [...seasonTransfers(s, input.season), tr]);
  return { ok: true };
}

function clearPendingLoan(s: State, playerId: string) {
  if (!s.pendingLoans?.length) return;
  const next = s.pendingLoans.filter((x) => x.playerId !== playerId);
  if (next.length > 0) s.pendingLoans = next;
  else delete s.pendingLoans;
}

function upsertExPlayer(s: State, player: Player) {
  const list = s.exPlayers ? [...s.exPlayers] : [];
  const idx = list.findIndex((x) => x.id === player.id);
  const { discipline: _d, nextSeasonPlan: _n, ...clean } = player;
  if (idx >= 0) list[idx] = clean;
  else list.push(clean);
  s.exPlayers = list;
}

export function moveToExPlayers(
  s: State,
  player: Player,
  season: number,
  semester: Semester,
  lastClub?: string,
) {
  const statsAll = playerSeasonStats(s);
  const statsS1 = playerSeasonStats(s, undefined, 1);
  const statsS2 = playerSeasonStats(s, undefined, 2);
  const updatedCareer = upsertCareerForSeason(player, season, statsAll[player.id], statsS1[player.id], statsS2[player.id]);
  const { discipline: _d, nextSeasonPlan: _n, ...rest } = player;
  const ex: Player = {
    ...rest,
    career: updatedCareer,
    leftSeason: season,
    leftSemester: semester,
    ...(lastClub ? { lastClub } : {}),
  };
  upsertExPlayer(s, ex);
  s.players = s.players.filter((x) => x.id !== player.id);
  clearPendingLoan(s, player.id);
}

export function processMidSeasonTurn(s: State) {
  const alerts: LoanDecisionItem[] = [];
  for (const p of [...s.players]) {
    const s1 = getPlayerSemesterAssignment(p, 1);
    const s2Explicit = p.semesters?.[2];

    if (s2Explicit?.kind === "external") {
      moveToExPlayers(s, p, s.season, 2, s2Explicit.club);
      continue;
    }

    if (s1?.kind === "loan_out") {
      if (!p.semesters) p.semesters = ensurePlayerSemesters(p);
      if (!p.semesters[2]) {
        p.semesters[2] = { club: SANTOS, kind: "owned" };
      }
      if (p.semesters[2]?.club === SANTOS && p.semesters[2]?.kind === "owned") {
        alerts.push({
          playerId: p.id,
          direction: "out",
          club: s1.club,
          endedSemester: 1,
          endedSeason: s.season,
        });
      }
    } else if (s1?.kind === "loan_in") {
      if (!s2Explicit) {
        alerts.push({
          playerId: p.id,
          direction: "in",
          club: s1.parentClub ?? s1.club,
          endedSemester: 1,
          endedSeason: s.season,
        });
      }
    }
  }
  if (alerts.length > 0) s.pendingLoans = alerts;
  else delete s.pendingLoans;
}

export function processEndOfSeasonLoanAlerts(s: State) {
  const alerts: LoanDecisionItem[] = [];
  for (const p of s.players) {
    const s2 = getPlayerSemesterAssignment(p, 2);
    if (s2?.kind === "loan_out") {
      alerts.push({
        playerId: p.id,
        direction: "out",
        club: s2.club,
        endedSemester: 2,
        endedSeason: s.season,
      });
    } else if (s2?.kind === "loan_in") {
      alerts.push({
        playerId: p.id,
        direction: "in",
        club: s2.parentClub ?? s2.club,
        endedSemester: 2,
        endedSeason: s.season,
      });
    }
  }
  if (alerts.length > 0) s.pendingLoans = alerts;
  else delete s.pendingLoans;
}

export function registerTransferIn(
  s: State,
  input: {
    mode: "new" | "rehire";
    player?: Omit<Player, "id"> & { id?: string };
    exPlayerId?: string;
    semester: Semester;
    transferType: "permanent" | "loan" | "loan_return_in";
    originClub: string;
    priorClubSameYear?: string;
    priorSemesterPlayed?: Semester;
  },
): { ok: true; player: Player } | { ok: false; error: string } {
  const origin = input.originClub.trim() || "Sem clube";
  if (input.priorSemesterPlayed && input.priorSemesterPlayed === input.semester) {
    return {
      ok: false,
      error: `Pela regra de 1 clube por semestre, o atleta já atuou por ${input.priorClubSameYear?.trim() || "outro clube"} no ${input.semester}º Semestre e só pode ser inscrito pelo Santos no ${input.semester === 1 ? "2º Semestre" : "próximo ano"}.`,
    };
  }

  let base: Player;
  if (input.mode === "rehire") {
    const found = (s.exPlayers ?? []).find((x) => x.id === input.exPlayerId);
    if (!found) return { ok: false, error: "Ex-atleta não encontrado no Banco." };
    const { leftSeason: _ls, leftSemester: _lsem, lastClub: _lc, semesters: _oldSem, nextSeasonPlan: _nsp, ...rest } = found;
    base = {
      ...rest,
      ...(input.player
        ? {
            name: input.player.name.trim() || found.name,
            paralelo: input.player.paralelo,
            number: input.player.number,
            birthYear: input.player.birthYear,
            country: input.player.country,
            sector: input.player.sector,
            cmPos: input.player.cmPos,
            career: input.player.career.length ? sortCareerRows(input.player.career) : found.career,
          }
        : {}),
      status: "available",
    };
    delete base.statusDates;
    // Se saiu nesta mesma temporada e já atuou pelo Santos neste semestre, preserva o histórico
    if (found.leftSeason === s.season && found.semesters) {
      base.semesters = { ...found.semesters };
    }
  } else {
    if (!input.player || !input.player.name.trim()) {
      return { ok: false, error: "Informe o nome do atleta." };
    }
    base = {
      id: input.player.id ?? crypto.randomUUID(),
      name: input.player.name.trim(),
      paralelo: input.player.paralelo.trim(),
      number: input.player.number,
      birthYear: input.player.birthYear,
      country: input.player.country,
      sector: input.player.sector,
      cmPos: input.player.cmPos,
      career: sortCareerRows(input.player.career),
      status: input.player.status ?? "available",
      ...(input.player.statusDates ? { statusDates: input.player.statusDates } : {}),
    };
  }

  const before = { semesters: structuredClone(base.semesters ?? {}), inRoster: false };
  const semesters: Partial<Record<Semester, SemesterClubAssignment>> = { ...(base.semesters ?? {}) };
  if (input.mode === "rehire") {
    const former = s.exPlayers?.find((p) => p.id === base.id);
    if (former?.leftSeason === s.season && (former.leftSemester ?? 2) < input.semester && !hasPlayedForSantosInSemester(s, base.id, input.semester)) delete semesters[input.semester];
  }
  if (input.priorClubSameYear?.trim() && input.priorSemesterPlayed && input.priorSemesterPlayed !== input.semester) {
    semesters[input.priorSemesterPlayed] = { club: input.priorClubSameYear.trim(), kind: "external" };
  }

  const checkPlayer: Player = { ...base, semesters };
  const validation = canAssignPlayerToSemester(s, checkPlayer, input.semester, SANTOS);
  if (!validation.ok) {
    return { ok: false, error: validation.reason ?? "Vínculo inválido para este semestre." };
  }

  if (input.transferType === "loan") {
    semesters[input.semester] = { club: SANTOS, kind: "loan_in", parentClub: origin };
  } else {
    semesters[input.semester] = { club: SANTOS, kind: "owned" };
    if (input.semester === 1 && !semesters[2]) {
      semesters[2] = { club: SANTOS, kind: "owned" };
    }
  }

  base.semesters = semesters;
  s.exPlayers = (s.exPlayers ?? []).filter((x) => x.id !== base.id);
  const existingIdx = s.players.findIndex((x) => x.id === base.id);
  if (existingIdx >= 0) s.players[existingIdx] = base;
  else s.players = [...s.players, base];

  recordTransfer(s, {
    season: s.season,
    semester: input.semester,
    direction: "in",
    kind: input.transferType === "loan" ? "loan_in" : input.transferType === "loan_return_in" ? "loan_return_in" : "permanent_in",
    playerId: base.id,
    playerName: base.name,
    playerNumber: base.number,
    playerCountry: base.country,
    playerSector: base.sector,
    club: origin,
    before,
    ...(input.mode === "rehire" ? { note: "Recontratado do Banco" } : {}),
  });

  return { ok: true, player: base };
}

export function registerLoanOut(
  s: State,
  input: { playerId: string; semester: Semester; targetClub: string; isRenewal?: boolean; retroactive?: boolean },
): { ok: true } | { ok: false; error: string } {
  const p = s.players.find((x) => x.id === input.playerId);
  if (!p) return { ok: false, error: "Atleta não encontrado no elenco." };
  const club = input.targetClub.trim();
  if (!club) return { ok: false, error: "Informe o clube de destino do empréstimo." };

  const validation = canAssignPlayerToSemester(input.retroactive ? { ...s, sumulas: {} } : s, p, input.semester, club);
  if (!validation.ok) return { ok: false, error: validation.reason ?? "Empréstimo inválido." };

  const before = transferBaseline(p, true);
  const semesters = ensurePlayerSemesters(p);
  semesters[input.semester] = { club, kind: "loan_out", parentClub: SANTOS };
  if (input.semester === 1 && !semesters[2]) {
    semesters[2] = { club: SANTOS, kind: "owned" };
  }
  p.semesters = semesters;

  clearPendingLoan(s, p.id);
  recordTransfer(s, {
    season: s.season,
    semester: input.semester,
    direction: "out",
    kind: input.isRenewal ? "loan_out_renew" : "loan_out",
    playerId: p.id,
    playerName: p.name,
    playerNumber: p.number,
    playerCountry: p.country,
    playerSector: p.sector,
    club,
    note: "Empréstimo 6 meses",
    before,
  });
  return { ok: true };
}

export function registerPermanentExit(
  s: State,
  input: { playerId: string; semester: Semester; targetClub: string; retroactive?: boolean; kind?: "permanent_out" | "loan_return_out" },
): { ok: true } | { ok: false; error: string } {
  const p = s.players.find((x) => x.id === input.playerId);
  if (!p) return { ok: false, error: "Atleta não encontrado no elenco." };
  const club = input.targetClub.trim() || "Sem clube";

  const validation = canAssignPlayerToSemester(input.retroactive ? { ...s, sumulas: {} } : s, p, input.semester, club);
  if (!validation.ok) return { ok: false, error: validation.reason ?? "Saída inválida." };

  const before = transferBaseline(p, true);
  const semesters = ensurePlayerSemesters(p);
  semesters[input.semester] = { club, kind: "external" };
  if (input.semester === 1) semesters[2] = { club, kind: "external" };
  p.semesters = semesters;

  recordTransfer(s, {
    season: s.season,
    semester: input.semester,
    direction: "out",
    kind: input.kind ?? "permanent_out",
    playerId: p.id,
    playerName: p.name,
    playerNumber: p.number,
    playerCountry: p.country,
    playerSector: p.sector,
    club,
    before,
  });

  if (input.semester === 1 || s.revealed >= LAST_FIRST_SEMESTER_DATE) {
    moveToExPlayers(s, p, s.season, input.semester, club);
  } else {
    clearPendingLoan(s, p.id);
  }
  return { ok: true };
}

export function resolvePendingLoan(
  s: State,
  input: {
    playerId: string;
    action: "renew" | "buy" | "other_club" | "return_origin" | "exit_permanent" | "keep";
    club?: string;
  },
): { ok: true } | { ok: false; error: string } {
  const p = s.players.find((x) => x.id === input.playerId);
  if (!p) {
    clearPendingLoan(s, input.playerId);
    return { ok: false, error: "Atleta não encontrado." };
  }
  const item = s.pendingLoans?.find((x) => x.playerId === input.playerId);
  const endedSemester: Semester = item?.endedSemester ?? (s.revealed >= LAST_DATE ? 2 : 1);
  const direction = item?.direction ?? (getPlayerSemesterAssignment(p, endedSemester)?.kind === "loan_in" ? "in" : "out");
  const prevClub = item?.club ?? getPlayerSemesterAssignment(p, endedSemester)?.parentClub ?? getPlayerSemesterAssignment(p, endedSemester)?.club ?? "";
  const targetSeason = endedSemester === 1 ? s.season : (item?.endedSeason ?? s.season) + 1;
  const targetSemester: Semester = endedSemester === 1 ? 2 : 1;
  const applyToCurrentSeason = targetSeason === s.season;

  if (direction === "in") {
    if (input.action === "return_origin") {
      if (endedSemester === 1) {
        const sem = ensurePlayerSemesters(p);
        sem[2] = { club: prevClub || "Clube de origem", kind: "external" };
        p.semesters = sem;
      }
      recordTransfer(s, {
        season: targetSeason,
        semester: targetSemester,
        direction: "out",
        kind: "loan_return_out",
        playerId: p.id,
        playerName: p.name,
        playerNumber: p.number,
        playerCountry: p.country,
        playerSector: p.sector,
        club: prevClub || "Clube de origem",
        note: "Fim de empréstimo",
      });
      moveToExPlayers(s, p, s.season, endedSemester, prevClub || "Clube de origem");
      return { ok: true };
    }
    if (input.action === "renew") {
      if (endedSemester === 1) {
        const sem = ensurePlayerSemesters(p);
        sem[2] = { club: SANTOS, kind: "loan_in", parentClub: prevClub };
        p.semesters = sem;
        recordTransfer(s, {
          season: s.season,
          semester: 2,
          direction: "in",
          kind: "loan_in_renew",
          playerId: p.id,
          playerName: p.name,
          playerNumber: p.number,
          playerCountry: p.country,
          playerSector: p.sector,
          club: prevClub,
          note: "Renovação (+6 meses)",
        });
      } else {
        p.nextSeasonPlan = { kind: "loan_in", club: prevClub };
      }
      clearPendingLoan(s, p.id);
      return { ok: true };
    }
    if (input.action === "buy") {
      if (endedSemester === 1) {
        const sem = ensurePlayerSemesters(p);
        sem[2] = { club: SANTOS, kind: "owned" };
        p.semesters = sem;
        recordTransfer(s, {
          season: s.season,
          semester: 2,
          direction: "in",
          kind: "loan_in_buy",
          playerId: p.id,
          playerName: p.name,
          playerNumber: p.number,
          playerCountry: p.country,
          playerSector: p.sector,
          club: prevClub,
          note: "Contratação definitiva",
        });
      } else {
        p.nextSeasonPlan = { kind: "owned", club: SANTOS };
      }
      clearPendingLoan(s, p.id);
      return { ok: true };
    }
    clearPendingLoan(s, p.id);
    return { ok: true };
  }

  // direction === "out"
  if (input.action === "keep") {
    recordTransfer(s, {
      season: targetSeason,
      semester: targetSemester,
      direction: "in",
      kind: "loan_return_in",
      playerId: p.id,
      playerName: p.name,
      playerNumber: p.number,
      playerCountry: p.country,
      playerSector: p.sector,
      club: prevClub,
      note: "Retorno após empréstimo de 6 meses",
    });
    if (!applyToCurrentSeason && endedSemester === 2) p.nextSeasonPlan = { kind: "owned", club: SANTOS };
    clearPendingLoan(s, p.id);
    return { ok: true };
  }
  if (input.action === "renew") {
    if (applyToCurrentSeason) {
      return registerLoanOut(s, { playerId: p.id, semester: targetSemester, targetClub: prevClub, isRenewal: true });
    }
    p.nextSeasonPlan = { kind: "loan_out", club: prevClub, renewal: true };
    clearPendingLoan(s, p.id);
    return { ok: true };
  }
  if (input.action === "other_club") {
    const newClub = input.club?.trim() ?? "";
    if (!newClub) return { ok: false, error: "Informe o novo clube para empréstimo." };
    if (applyToCurrentSeason) {
      return registerLoanOut(s, { playerId: p.id, semester: targetSemester, targetClub: newClub });
    }
    p.nextSeasonPlan = { kind: "loan_out", club: newClub, renewal: false };
    clearPendingLoan(s, p.id);
    return { ok: true };
  }
  if (input.action === "exit_permanent") {
    const targetClub = input.club?.trim() || prevClub || "Sem clube";
    if (!applyToCurrentSeason) {
      recordTransfer(s, {
        season: targetSeason,
        semester: targetSemester,
        direction: "out",
        kind: input.kind ?? "permanent_out",
        playerId: p.id,
        playerName: p.name,
        playerNumber: p.number,
        playerCountry: p.country,
        playerSector: p.sector,
        club: targetClub,
      });
      moveToExPlayers(s, p, s.season, 2, targetClub);
      return { ok: true };
    }
    return registerPermanentExit(s, { playerId: p.id, semester: targetSemester, targetClub });
  }
  clearPendingLoan(s, p.id);
  return { ok: true };
}

export function archiveSeason(s: State, champs?: Partial<Record<Comp, string>>): ArchivedSeason {
  const resolvedChamps: Partial<Record<Comp, string>> = champs ? { ...champs } : {};
  if (!champs) {
    for (const c of COMP_KEYS) {
      const w = champion(s, c);
      if (w) resolvedChamps[c] = w;
    }
  }
  const playerStatsByComp: Partial<Record<Comp, ArchivedPlayerStat[]>> = {};
  for (const c of COMP_KEYS) {
    if (s.fixtures.some((f) => f.comp === c && Boolean(s.sumulas[f.id]))) {
      playerStatsByComp[c] = livePlayerStatsList(s, c);
    }
  }
  const sumulas: Record<string, Sumula> = {};
  for (const [k, v] of Object.entries(s.sumulas)) sumulas[k] = normalizeSumula(v);
  const seasonTransfers = (s.transfers ?? []).filter((t) => t.season === s.season);
  const snapshotMap = new Map<string, Player>();
  for (const ex of s.exPlayers ?? []) {
    if (ex.leftSeason === s.season || Object.keys(s.sumulas).some((fid) => {
      const sm = s.sumulas[fid];
      return sm && (sm.starters.includes(ex.id) || (sm.bank ?? sm.subs).includes(ex.id) || sm.subs.includes(ex.id));
    })) {
      const { discipline: _d, ...clean } = ex;
      snapshotMap.set(ex.id, structuredClone(clean));
    }
  }
  for (const p of s.players) {
    const { discipline: _d, ...clean } = p;
    snapshotMap.set(p.id, structuredClone(clean));
  }

  return {
    season: s.season,
    participants: structuredClone(s.participants),
    fixtures: structuredClone(s.fixtures),
    sumulas,
    standings: {
      pau: leagueTable(s, "PAU"),
      sa: leagueTable(s, "SA"),
      sb: leagueTable(s, "SB"),
      saFinal: finalRanking(s, "SA"),
      sbFinal: finalRanking(s, "SB"),
      lib: groupTables(s, "LIB"),
      mer: groupTables(s, "MER"),
      sc: groupTables(s, "SC"),
    },
    champions: resolvedChamps,
    record: santosRecord(s),
    playerStats: livePlayerStatsList(s),
    playerStatsByComp,
    technicalRanking: technicalRankOrder(s),
    ...(s.teamCountries && Object.keys(s.teamCountries).length > 0 ? { teamCountries: { ...s.teamCountries } } : {}),
    ...(snapshotMap.size > 0 ? { playersSnapshot: [...snapshotMap.values()] } : {}),
    ...(seasonTransfers.length > 0 ? { transfers: structuredClone(seasonTransfers) } : {}),
  };
}

export function archivedSeasonAsState(h: ArchivedSeason): State {
  const base = initialState();
  const snapById = new Map((h.playersSnapshot ?? []).map((p) => [p.id, p]));
  const players: Player[] = h.playerStats.map((ps) => {
    const snap = snapById.get(ps.id);
    if (snap) return structuredClone(snap);
    return {
      id: ps.id,
      name: ps.name,
      paralelo: "",
      number: ps.number,
      birthYear: h.season - 22,
      country: ps.country,
      sector: ps.sector,
      cmPos: "",
      career: [],
    };
  });
  for (const snap of h.playersSnapshot ?? []) {
    if (!players.some((p) => p.id === snap.id)) players.push(structuredClone(snap));
  }
  return {
    ...base,
    season: h.season,
    started: true,
    revealed: LAST_DATE,
    participants: h.participants,
    fixtures: h.fixtures,
    sumulas: h.sumulas,
    players,
    champions: { [h.season]: h.champions },
    archive: [h.record],
    history: [],
    technicalRanking: h.technicalRanking ? [...h.technicalRanking] : [...h.participants.sa, ...h.participants.sb, ...scTeams(h.participants)],
    ...(h.teamCountries ? { teamCountries: { ...h.teamCountries } } : {}),
    ...(h.transfers ? { transfers: structuredClone(h.transfers) } : {}),
  };
}

export function archivedPlayerStatsFor(h: ArchivedSeason, comp?: Comp): ArchivedPlayerStat[] {
  const metaById = new Map([...h.playerStats, ...(h.playersSnapshot ?? [])].map((ps) => [ps.id, ps]));
  if (Object.keys(h.sumulas).length > 0) {
    const temp = archivedSeasonAsState(h);
    const st = playerSeasonStats(temp, comp);
    const baseList = comp ? Object.keys(st) : [...new Set([...h.playerStats.map((ps) => ps.id), ...Object.keys(st)])];
    return baseList.map((id) => {
      const meta = metaById.get(id);
      const row = st[id] ?? h.playerStats.find((p) => p.id === id) ?? { j: 0, tit: 0, res: 0, g: 0, inj: 0, am: 0, vm: 0 };
      return {
        id,
        name: meta?.name ?? id,
        number: meta?.number ?? 0,
        country: meta?.country ?? "BRA",
        sector: meta?.sector ?? "MC",
        ...row,
      };
    });
  }
  const source = comp ? (h.playerStatsByComp[comp] ?? []) : h.playerStats;
  return source.map((ps) => ({ ...ps, inj: ps.inj ?? 0 }));
}

export function aggregateAllTimePlayerStats(s: State, comp?: Comp): ArchivedPlayerStat[] {
  const byId = new Map<string, ArchivedPlayerStat>();
  const addRow = (ps: ArchivedPlayerStat, preferMeta = false) => {
    const cur = byId.get(ps.id);
    if (!cur) {
      byId.set(ps.id, { ...ps, inj: ps.inj ?? 0 });
      return;
    }
    if (preferMeta) {
      cur.name = ps.name;
      cur.number = ps.number;
      cur.country = ps.country;
      cur.sector = ps.sector;
    }
    cur.j += ps.j;
    cur.tit += ps.tit;
    cur.res += ps.res;
    cur.g += ps.g;
    cur.inj = (cur.inj ?? 0) + (ps.inj ?? 0);
    cur.am += ps.am;
    cur.vm += ps.vm;
  };
  for (const h of [...s.history].sort((a, b) => a.season - b.season)) {
    if (h.season === s.season) continue;
    for (const ps of archivedPlayerStatsFor(h, comp)) addRow(ps);
  }
  const curById = new Set([...s.players, ...(s.exPlayers ?? [])].map((p) => p.id));
  for (const row of livePlayerStatsList(s, comp)) {
    addRow(row, curById.has(row.id));
  }
  return [...byId.values()];
}

export function playerStatsList(s: State, season: number | "all", comp?: Comp): ArchivedPlayerStat[] {
  if (season === "all") return aggregateAllTimePlayerStats(s, comp);
  const h = season === s.season ? undefined : s.history.find((x) => x.season === season);
  if (season !== s.season && !h) return [];
  const base = h ? archivedPlayerStatsFor(h, comp) : livePlayerStatsList(s, comp);
  // Elenco completo do semestre da competição (mesmo com 0 jogos); atletas exclusivos do outro semestre ficam de fora.
  const roster = h ? historicalRoster(s, season) : s.players;
  const sem = comp ? semesterOfComp(comp) : undefined;
  const have = new Set(base.map((r) => r.id));
  for (const p of roster) {
    if (have.has(p.id)) continue;
    if (sem !== undefined ? !isPlayerActiveAtSantos(p, sem) : !(isPlayerActiveAtSantos(p, 1) || isPlayerActiveAtSantos(p, 2))) continue;
    base.push({ id: p.id, name: p.name, number: p.number, country: p.country, sector: p.sector, j: 0, tit: 0, res: 0, g: 0, inj: 0, am: 0, vm: 0 });
  }
  return base;
}

export interface NewSeasonInput {
  paulistaUp: string[];
  scReps: StateRep[];
  europe: string;
  lib?: string[];
  mer?: string[];
  merPre?: string[];
  teamCountries?: Record<string, string>;
}

/** Participantes da próxima temporada conforme a virada; usado por newSeason e pela prévia do editor de forças. */
export function nextParticipants(s: State, t: Transition, input: NewSeasonInput): Participants {
  const p = s.participants;
  return {
    pau: [...p.pau.filter((x) => !t.relPau.includes(x)), ...input.paulistaUp], stateLeagues: Object.fromEntries(Object.entries(ensureStateLeagues(p)).map(([uf, list]) => [uf, [...list.filter((x) => !stateRelegated(s, uf).includes(x)), ...(input.stateUp?.[uf] ?? suggestStatePromotions(s)[uf] ?? [])]])),
    lib: input.lib ?? t.lib,
    mer: input.mer ?? t.mer,
    merPre: input.merPre ?? t.merPre,
    sa: [...p.sa.filter((x) => !t.relA.includes(x)), ...t.upB],
    sb: [...p.sb.filter((x) => !t.upB.includes(x) && !t.relB.includes(x)), ...t.relA, ...t.upC],
    scReleg: t.relB, scReps: input.scReps, europe: input.europe,
  };
}

export function newSeason(s: State, input: NewSeasonInput): State {
  const t = computeTransition(s);
  const archived = archiveSeason(s, t.champs);
  const nextTechnicalRanking = computeTechnicalRanking(s, input.scReps);
  const statsAll = playerSeasonStats(s);
  const statsS1 = playerSeasonStats(s, undefined, 1);
  const statsS2 = playerSeasonStats(s, undefined, 2);

  const nextSeasonNum = s.season + 1;
  const transfers = [...(s.transfers ?? [])];
  const exPlayers = (s.exPlayers ?? []).map((ex) => {
    if (ex.leftSeason !== s.season) return ex;
    return {
      ...ex,
      career: upsertCareerForSeason(ex, s.season, statsAll[ex.id], statsS1[ex.id], statsS2[ex.id]),
    };
  });
  const nextPlayers: Player[] = [];
  const nextPendingLoans: LoanDecisionItem[] = [];

  for (const p of s.players) {
    const { discipline: _disc, nextSeasonPlan, ...rest } = p;
    const career = upsertCareerForSeason(p, s.season, statsAll[p.id], statsS1[p.id], statsS2[p.id]);
    const s2 = getPlayerSemesterAssignment(p, 2);

    if (nextSeasonPlan?.kind === "owned") {
      if (s2?.kind === "loan_in") {
        transfers.push({
          id: crypto.randomUUID(),
          season: nextSeasonNum,
          semester: 1,
          direction: "in",
          kind: "loan_in_buy",
          playerId: p.id,
          playerName: p.name,
          playerNumber: p.number,
          playerCountry: p.country,
          playerSector: p.sector,
          club: s2.parentClub ?? "Outro clube",
          note: "Contratação definitiva",
        });
      } else if (s2?.kind === "loan_out") {
        transfers.push({
          id: crypto.randomUUID(),
          season: nextSeasonNum,
          semester: 1,
          direction: "in",
          kind: "loan_return_in",
          playerId: p.id,
          playerName: p.name,
          playerNumber: p.number,
          playerCountry: p.country,
          playerSector: p.sector,
          club: s2.club,
          note: "Retorno após empréstimo de 6 meses",
        });
      }
      nextPlayers.push({
        ...rest,
        career,
        semesters: { 1: { club: SANTOS, kind: "owned" }, 2: { club: SANTOS, kind: "owned" } },
      });
    } else if (nextSeasonPlan?.kind === "loan_in") {
      transfers.push({
        id: crypto.randomUUID(),
        season: nextSeasonNum,
        semester: 1,
        direction: "in",
        kind: "loan_in_renew",
        playerId: p.id,
        playerName: p.name,
        playerNumber: p.number,
        playerCountry: p.country,
        playerSector: p.sector,
        club: nextSeasonPlan.club,
        note: "Renovação (+6 meses)",
      });
      nextPlayers.push({
        ...rest,
        career,
        semesters: { 1: { club: SANTOS, kind: "loan_in", parentClub: nextSeasonPlan.club } },
      });
    } else if (nextSeasonPlan?.kind === "loan_out") {
      transfers.push({
        id: crypto.randomUUID(),
        season: nextSeasonNum,
        semester: 1,
        direction: "out",
        kind: nextSeasonPlan.renewal === false ? "loan_out" : "loan_out_renew",
        playerId: p.id,
        playerName: p.name,
        playerNumber: p.number,
        playerCountry: p.country,
        playerSector: p.sector,
        club: nextSeasonPlan.club,
        note: nextSeasonPlan.renewal === false ? "Empréstimo 6 meses" : "Renovação (+6 meses)",
      });
      nextPlayers.push({
        ...rest,
        career,
        semesters: {
          1: { club: nextSeasonPlan.club, kind: "loan_out", parentClub: SANTOS },
          2: { club: SANTOS, kind: "owned" },
        },
      });
    } else if (s2?.kind === "loan_in") {
      // Empréstimo ao Santos de 6 meses expirou na virada de temporada -> retorna ao clube de origem (Banco de Ex-Atletas)
      const origin = s2.parentClub ?? s2.club;
      transfers.push({
        id: crypto.randomUUID(),
        season: nextSeasonNum,
        semester: 1,
        direction: "out",
        kind: "loan_return_out",
        playerId: p.id,
        playerName: p.name,
        playerNumber: p.number,
        playerCountry: p.country,
        playerSector: p.sector,
        club: origin,
        note: "Fim de empréstimo",
      });
      const existingExIdx = exPlayers.findIndex((x) => x.id === p.id);
      const exRecord: Player = {
        ...rest,
        career,
        leftSeason: s.season,
        leftSemester: 2,
        lastClub: origin,
      };
      if (existingExIdx >= 0) exPlayers[existingExIdx] = exRecord;
      else exPlayers.push(exRecord);
    } else if (s2?.kind === "external") {
      const existingExIdx = exPlayers.findIndex((x) => x.id === p.id);
      const exRecord: Player = {
        ...rest,
        career,
        leftSeason: s.season,
        leftSemester: 2,
        lastClub: s2.club,
      };
      if (existingExIdx >= 0) exPlayers[existingExIdx] = exRecord;
      else exPlayers.push(exRecord);
    } else if (s2?.kind === "loan_out") {
      // Emprestado do Santos retorna automaticamente ao elenco ativo com opções rápidas na virada
      nextPendingLoans.push({
        playerId: p.id,
        direction: "out",
        club: s2.club,
        endedSemester: 2,
        endedSeason: s.season,
      });
      nextPlayers.push({
        ...rest,
        career,
        semesters: { 1: { club: SANTOS, kind: "owned" }, 2: { club: SANTOS, kind: "owned" } },
      });
    } else {
      nextPlayers.push({
        ...rest,
        career,
        semesters: { 1: { club: SANTOS, kind: "owned" }, 2: { club: SANTOS, kind: "owned" } },
      });
    }
  }

  const titles = [...s.titles];
  (Object.entries(t.champs) as [Comp, string][]).forEach(([c, w]) => { if (w === SANTOS) titles.push({ season: s.season, comp: c }); });
  const teamCountries: Record<string, string> = { ...(s.teamCountries ?? {}) };
  const ratings = { ...s.ratings };
  if (input.teamCountries) {
    for (const [team, c] of Object.entries(input.teamCountries)) {
      const name = team.trim();
      if (!name || !c) continue;
      teamCountries[name] = c;
      if (ratings[name] == null) ratings[name] = COUNTRY_DEFAULT_RATING[c] ?? 65;
    }
  }
  const ns: State = {
    ...s,
    season: nextSeasonNum,
    players: nextPlayers,
    ...(exPlayers.length > 0 ? { exPlayers } : {}),
    ...(transfers.length > 0 ? { transfers } : {}),
    ...(nextPendingLoans.length > 0 ? { pendingLoans: nextPendingLoans } : {}),
    titles,
    champions: { ...s.champions, [s.season]: t.champs },
    titleYears: t.titleYears,
    ratings,
    ...(Object.keys(teamCountries).length > 0 ? { teamCountries } : {}),
    archive: [...(s.archive ?? []).filter((a) => a.season !== s.season), archived.record],
    history: [...(s.history ?? []).filter((h) => h.season !== s.season), archived],
    technicalRanking: nextTechnicalRanking,
    participants: nextParticipants(s, t, input),
  };
  delete ns.pendingAbsences;
  if (nextPendingLoans.length === 0) delete ns.pendingLoans;
  if (exPlayers.length === 0) delete ns.exPlayers;
  generateSeason(ns);
  return ns;
}

function mergeCareerRows(a: CareerRow[], b: CareerRow[]): CareerRow[] {
  const seen = new Set<string>();
  const out: CareerRow[] = [];
  for (const row of [...a, ...b]) {
    const key = `${row.year}|${row.club.trim().toLowerCase()}|${row.j}|${row.g}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...row });
  }
  return sortCareerRows(out);
}

/** Importa um backup JSON de temporada encerrada para o arquivo histórico sem sobrescrever a temporada atual. */
export function importHistoricalBackup(s: State, raw: unknown): { state: State; importedSeasons: number[] } {
  const candidates: ArchivedSeason[] = [];
  const historicalPlayers: Player[] = [];
  const historicalTransfers: TransferRecord[] = [];

  if (isRecord(raw) && typeof raw["season"] === "number" && isRecord(raw["participants"]) && Array.isArray(raw["players"])) {
    const parsed = normalizeState(raw);
    for (const h of parsed.history) {
      if (h.season !== s.season) candidates.push(h);
    }
    if (parsed.season !== s.season && parsed.started && parsed.fixtures.some((f) => f.played)) {
      candidates.push(archiveSeason(parsed));
    } else if (parsed.season !== s.season && parsed.started) {
      const previous = s.history.find((h) => h.season === parsed.season);
      candidates.push(previous ? completeArchivedSnapshot(previous, parsed.players) : archiveSeason(parsed));
    }
    if (parsed.season !== s.season) {
      const statsAll = playerSeasonStats(parsed);
      const statsS1 = playerSeasonStats(parsed, undefined, 1);
      const statsS2 = playerSeasonStats(parsed, undefined, 2);
      for (const p of parsed.players) {
        const { discipline: _d, semesters: _sem, nextSeasonPlan: _nsp, ...rest } = p;
        const enrichedCareer = upsertCareerForSeason(p, parsed.season, statsAll[p.id], statsS1[p.id], statsS2[p.id]);
        historicalPlayers.push({
          ...rest,
          career: enrichedCareer,
          leftSeason: p.leftSeason ?? parsed.season,
        });
      }
    }
    for (const ex of parsed.exPlayers ?? []) {
      const { discipline: _d, ...clean } = ex;
      historicalPlayers.push(clean);
    }
    for (const tr of parsed.transfers ?? []) {
      if (tr.season !== s.season) historicalTransfers.push(tr);
    }
  } else {
    const single = normalizeArchivedSeason(raw, s.participants);
    if (single && single.season !== s.season) candidates.push(single);
  }

  if (candidates.length === 0) {
    throw new Error("Nenhuma temporada histórica anterior válida encontrada neste arquivo (a temporada atual não é sobrescrita).");
  }

  for (const h of candidates) {
    const recovered = completeArchivedSnapshot(h, [...recoveryProfiles(h.season), ...historicalPlayers, ...s.players, ...(s.exPlayers ?? [])]);
    h.playersSnapshot = recovered.playersSnapshot;
    const snapMap = new Map((h.playersSnapshot ?? []).map((p) => [p.id, p]));
    // Estatísticas recalculadas pelas súmulas: goleiros recebem os gols sofridos como saldo negativo.
    const computed = new Map(archivedPlayerStatsFor(h).map((r) => [r.id, r]));
    for (const raw of h.playerStats) {
      const ps = computed.get(raw.id) ?? raw;
      const snap = snapMap.get(ps.id);
      if (snap) {
        const hasSeasonRow = snap.career.some((c) => c.year === h.season);
        const fixedCareer = ps.sector === "G" && ps.g < 0
          ? snap.career.map((c) => (c.year === h.season && c.club.trim().toLowerCase() === SANTOS.toLowerCase() && c.g >= 0 ? { ...c, g: ps.g } : c))
          : snap.career;
        historicalPlayers.push({
          ...snap,
          career: hasSeasonRow ? fixedCareer : sortCareerRows([...snap.career, { year: h.season, club: SANTOS, j: ps.j, g: ps.g }]),
          leftSeason: snap.leftSeason ?? h.season,
        });
      } else {
        historicalPlayers.push({
          id: ps.id,
          name: ps.name,
          paralelo: "",
          number: ps.number,
          birthYear: h.season - 22,
          country: ps.country,
          sector: ps.sector,
          cmPos: "",
          career: [{ year: h.season, club: SANTOS, j: ps.j, g: ps.g }],
          leftSeason: h.season,
        });
      }
    }
    for (const tr of h.transfers ?? []) {
      if (tr.season !== s.season) historicalTransfers.push(tr);
    }
  }

  const historyMap = new Map<number, ArchivedSeason>(s.history.map((h) => [h.season, h]));
  const archiveMap = new Map<number, SeasonRecord>(s.archive.map((a) => [a.season, a]));
  const champions = { ...s.champions };
  const titleSet = new Set(s.titles.map((t) => `${t.season}|${t.comp}`));
  const titles = [...s.titles];
  const importedSeasons: number[] = [];

  for (const raw of candidates) {
    const prev = historyMap.get(raw.season);
    const ownIds = new Set((raw.playersSnapshot ?? []).map((p) => p.id));
    const withPrev = prev?.playersSnapshot
      ? { ...raw, playersSnapshot: [...(raw.playersSnapshot ?? []), ...prev.playersSnapshot.filter((p) => !ownIds.has(p.id))] }
      : raw;
    const h = completeArchivedSnapshot(withPrev, historicalPlayers);
    historyMap.set(h.season, h);
    archiveMap.set(h.season, h.record);
    champions[h.season] = { ...(champions[h.season] ?? {}), ...h.champions };
    for (const [c, w] of Object.entries(h.champions) as [Comp, string][]) {
      if (w === SANTOS && !titleSet.has(`${h.season}|${c}`)) {
        titleSet.add(`${h.season}|${c}`);
        titles.push({ season: h.season, comp: c });
      }
    }
    if (!importedSeasons.includes(h.season)) importedSeasons.push(h.season);
  }

  // Adiciona atletas não presentes no elenco atual ao Banco Permanente de Ex-Atletas
  const activeIds = new Set(s.players.map((p) => p.id));
  const activeNameBirth = new Set(
    s.players.map((p) => `${p.name.trim().toLowerCase()}|${p.birthYear}`),
  );
  const exMap = new Map<string, Player>((s.exPlayers ?? []).map((ex) => [ex.id, structuredClone(ex)]));

  for (const hp of historicalPlayers) {
    const nameKey = `${hp.name.trim().toLowerCase()}|${hp.birthYear}`;
    if (activeIds.has(hp.id) || (hp.name.trim() && activeNameBirth.has(nameKey))) continue;
    const existing =
      exMap.get(hp.id) ??
      [...exMap.values()].find((x) => hp.name.trim() && `${x.name.trim().toLowerCase()}|${x.birthYear}` === nameKey);
    if (existing) {
      exMap.set(existing.id, {
        ...existing,
        paralelo: existing.paralelo || hp.paralelo,
        cmPos: existing.cmPos || hp.cmPos,
        number: existing.number || hp.number,
        career: mergeCareerRows(existing.career, hp.career),
        leftSeason: Math.max(existing.leftSeason ?? 0, hp.leftSeason ?? 0) || undefined,
      });
    } else {
      const { discipline: _d, semesters: _sem, nextSeasonPlan: _nsp, ...clean } = hp;
      exMap.set(hp.id, { ...clean, career: sortCareerRows(hp.career) });
    }
  }

  const transferMap = new Map<string, TransferRecord>((s.transfers ?? []).map((t) => [t.id, t]));
  for (const tr of historicalTransfers) {
    if (!transferMap.has(tr.id)) transferMap.set(tr.id, tr);
  }

  const exPlayers = [...exMap.values()];
  const transfers = [...transferMap.values()];
  const players = s.players.map((p) => {
    const recovered = historicalPlayers.filter((hp) => hp.id === p.id);
    let career = p.career;
    for (const hp of recovered) career = mergeRecoveredCareer(career, hp.career);
    return repairHistoricalGoalkeeperCareer({ ...p, career }, [...historyMap.values()]);
  });

  importedSeasons.sort((a, b) => a - b);
  return {
    importedSeasons,
    state: {
      ...s,
      players,
      history: [...historyMap.values()].sort((a, b) => a.season - b.season),
      archive: [...archiveMap.values()].sort((a, b) => a.season - b.season),
      champions,
      titles: titles.sort((a, b) => a.season - b.season),
      ...(exPlayers.length > 0 ? { exPlayers } : {}),
      ...(transfers.length > 0 ? { transfers } : {}),
    },
  };
}

function csvCell(val: string | number): string {
  const str = String(val);
  return /[;"\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

const csvRow = (cells: (string | number)[]) => cells.map(csvCell).join(";");

/** Gera planilha CSV (separador ; e UTF-8 com BOM) com jogos do Santos, estatísticas e classificações/campeões. */
export function buildSeasonCsv(s: State, options: { season: number | "all"; comp: Comp | "all" }): string {
  const lines: string[] = [];
  const seasons: State[] = options.season === "all"
    ? [...[...s.history].sort((a, b) => a.season - b.season).filter((h) => h.season !== s.season).map(archivedSeasonAsState), s]
    : [options.season === s.season
        ? s
        : archivedSeasonAsState(s.history.find((h) => h.season === options.season) ?? archiveSeason(s))];

  lines.push(csvRow(["JOGOS DO SANTOS"]));
  lines.push(csvRow(["Nº Jogo", "Data", "Competição", "Mando", "Placar", "Adversário", "Autores dos Gols"]));
  let matchNo = 0;
  for (const st of seasons) {
    const byId = new Map(st.players.map((p) => [p.id, p]));
    const santosMatches = st.fixtures
      .filter((f) => f.played && !f.skipped && (f.home === SANTOS || f.away === SANTOS) && (options.comp === "all" || f.comp === options.comp))
      .sort((a, b) => a.date - b.date || a.id.localeCompare(b.id));
    for (const f of santosMatches) {
      matchNo++;
      const santosHome = f.home === SANTOS;
      const mando = f.neutral ? "Neutro" : santosHome ? "Casa" : "Fora";
      const sg = santosHome ? f.hg! : f.ag!;
      const og = santosHome ? f.ag! : f.hg!;
      const pens = f.ph != null && f.pa != null
        ? ` (${santosHome ? f.ph : f.pa}-${santosHome ? f.pa : f.ph} p)`
        : "";
      const opp = santosHome ? f.away : f.home;
      const sm = st.sumulas[f.id] ? normalizeSumula(st.sumulas[f.id]!) : null;
      const scorers = sm
        ? Object.entries(sm.goals)
            .sort((a, b) => b[1] - a[1])
            .map(([id, n]) => {
              const name = byId.get(id)?.name ?? id;
              return n > 1 ? `${name} (${n})` : name;
            })
            .join(", ")
        : "";
      lines.push(csvRow([
        matchNo,
        options.season === "all" ? `${st.season} - Data ${f.date}` : `Data ${f.date}`,
        COMP_NAMES[f.comp],
        mando,
        `${sg} x ${og}${pens}`,
        opp,
        scorers || "—",
      ]));
    }
  }

  lines.push("");
  lines.push(csvRow(["ESTATÍSTICAS DO ELENCO"]));
  lines.push(csvRow(["Camisa", "Atleta", "País", "Setor", "Jogos", "Titular", "Reserva", "Gols", "Lesões (J)", "Amarelos", "Vermelhos"]));
  const compFilter = options.comp === "all" ? undefined : options.comp;
  const statRows = playerStatsList(s, options.season, compFilter);
  statRows.sort((a, b) => b.j - a.j || a.number - b.number);
  for (const r of statRows) {
    lines.push(csvRow([r.number, r.name, r.country === "ECU" ? "EQU" : r.country, r.sector, r.j, r.tit, r.res, r.g, r.inj ?? 0, r.am, r.vm]));
  }

  lines.push("");
  lines.push(csvRow(["CAMPEÕES E CLASSIFICAÇÕES DA TEMPORADA"]));
  for (const st of seasons) {
    lines.push(csvRow([`CAMPEÕES ${st.season}`]));
    lines.push(csvRow(["Competição", "Campeão"]));
    for (const c of COMP_KEYS) {
      const w = champion(st, c) ?? st.champions[st.season]?.[c];
      if (w) lines.push(csvRow([COMP_NAMES[c], w]));
    }
    const pushTable = (title: string, rows: Row[]) => {
      if (!rows.length) return;
      lines.push("");
      lines.push(csvRow([`${title} (${st.season})`]));
      lines.push(csvRow(["#", "Clube", "P", "J", "V", "E", "D", "GP", "GC", "SG"]));
      rows.forEach((r, idx) => lines.push(csvRow([idx + 1, r.team, r.pts, r.j, r.v, r.e, r.d, r.gp, r.gc, r.gp - r.gc])));
    };
    pushTable("Paulista", leagueTable(st, "PAU"));
    pushTable("Série A", leagueTable(st, "SA"));
    pushTable("Série B", leagueTable(st, "SB"));
    for (const [g, rows] of Object.entries(groupTables(st, "LIB"))) pushTable(`Libertadores - Grupo ${g}`, rows);
    for (const [g, rows] of Object.entries(groupTables(st, "MER"))) pushTable(`Mercosul - Grupo ${g}`, rows);
    for (const [g, rows] of Object.entries(groupTables(st, "SC"))) pushTable(`Série C - Grupo ${g}`, rows);
  }

  return "\uFEFF" + lines.join("\r\n");
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isComp = (v: unknown): v is Comp => typeof v === "string" && (COMP_KEYS as string[]).includes(v);
const isSector = (v: unknown): v is Sector => typeof v === "string" && (SECTORS as readonly string[]).includes(v);
const isStatus = (v: unknown): v is NonNullable<Player["status"]> =>
  v === "available" || v === "suspended" || v === "injured" || v === "unavailable";

function normalizeParticipants(raw: unknown, fallback: Participants): Participants {
  if (!isRecord(raw)) return structuredClone(fallback);
  const strArr = (v: unknown, fb: string[]) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [...fb]);
  const scReps = Array.isArray(raw["scReps"])
    ? raw["scReps"]
        .filter((r): r is Record<string, unknown> => isRecord(r) && typeof r["uf"] === "string" && typeof r["team"] === "string")
        .map((r) => ({ uf: r["uf"] as string, team: r["team"] as string }))
    : fallback.scReps.map((r) => ({ ...r }));
  return {
    pau: strArr(raw["pau"], fallback.pau),
    lib: strArr(raw["lib"], fallback.lib),
    merPre: strArr(raw["merPre"], fallback.merPre),
    mer: strArr(raw["mer"], fallback.mer),
    sa: strArr(raw["sa"], fallback.sa),
    sb: strArr(raw["sb"], fallback.sb),
    scReleg: strArr(raw["scReleg"], fallback.scReleg),
    scReps: scReps.length ? scReps : fallback.scReps.map((r) => ({ ...r })),
    europe: typeof raw["europe"] === "string" ? raw["europe"] : fallback.europe, ...(isRecord(raw["stateLeagues"]) ? { stateLeagues: Object.fromEntries(Object.entries(raw["stateLeagues"]).map(([k, v]) => [k, strArr(v, [])])) } : {}),
  };
}

function normalizeFixtures(raw: unknown): Fixture[] {
  if (!Array.isArray(raw)) return [];
  const out: Fixture[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const id = item["id"], date = item["date"], comp = item["comp"], stage = item["stage"], home = item["home"], away = item["away"];
    if (typeof id !== "string" || typeof date !== "number" || !isComp(comp) || typeof stage !== "string" || typeof home !== "string" || typeof away !== "string") continue;
    const legVal = item["leg"];
    const f: Fixture = {
      id, date, comp, stage, home, away,
      ...(typeof item["group"] === "string" ? { group: item["group"] } : {}),
      ...(typeof item["round"] === "number" ? { round: item["round"] } : {}),
      ...(typeof item["hg"] === "number" ? { hg: item["hg"] } : {}),
      ...(typeof item["ag"] === "number" ? { ag: item["ag"] } : {}),
      ...(typeof item["ph"] === "number" ? { ph: item["ph"] } : {}),
      ...(typeof item["pa"] === "number" ? { pa: item["pa"] } : {}),
      ...(typeof item["played"] === "boolean" ? { played: item["played"] } : {}),
      ...(typeof item["skipped"] === "boolean" ? { skipped: item["skipped"] } : {}),
      ...(typeof item["tie"] === "string" ? { tie: item["tie"] } : {}),
      ...(legVal === 0 || legVal === 1 || legVal === 2 ? { leg: legVal } : {}),
      ...(typeof item["seed"] === "string" ? { seed: item["seed"] } : {}),
      ...(typeof item["neutral"] === "boolean" ? { neutral: item["neutral"] } : {}),
    };
    out.push(f);
  }
  return out;
}

function normalizeSemesters(raw: unknown): Player["semesters"] {
  if (!isRecord(raw)) return undefined;
  const out: Partial<Record<Semester, SemesterClubAssignment>> = {};
  for (const semester of [1, 2] as Semester[]) {
    const value = raw[String(semester)];
    if (!isRecord(value) || typeof value["club"] !== "string") continue;
    const kind = value["kind"];
    if (kind !== "owned" && kind !== "loan_in" && kind !== "loan_out" && kind !== "external") continue;
    out[semester] = {
      club: value["club"],
      kind,
      ...(typeof value["parentClub"] === "string" ? { parentClub: value["parentClub"] } : {}),
    };
  }
  return out;
}

function normalizeNextSeasonPlan(raw: unknown): Player["nextSeasonPlan"] {
  if (!isRecord(raw) || typeof raw["club"] !== "string") return undefined;
  const kind = raw["kind"];
  return kind === "owned" || kind === "loan_in" || kind === "loan_out"
    ? { kind, club: raw["club"], ...(typeof raw["renewal"] === "boolean" ? { renewal: raw["renewal"] } : {}) }
    : undefined;
}

const TRANSFER_KINDS: TransferKind[] = [
  "permanent_in", "loan_in", "loan_in_renew", "loan_in_buy", "permanent_out",
  "loan_out", "loan_out_renew", "loan_return_in", "loan_return_out",
];

function normalizeTransfers(raw: unknown): TransferRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: TransferRecord[] = [];
  for (const item of raw) {
    if (!isRecord(item) || typeof item["id"] !== "string" || typeof item["season"] !== "number") continue;
    const semester = item["semester"];
    const direction = item["direction"];
    const kind = item["kind"];
    if ((semester !== 1 && semester !== 2) || (direction !== "in" && direction !== "out")) continue;
    if (typeof kind !== "string" || !TRANSFER_KINDS.includes(kind as TransferKind)) continue;
    if (typeof item["playerId"] !== "string" || typeof item["playerName"] !== "string" || typeof item["club"] !== "string") continue;
    out.push({
      id: item["id"],
      season: Math.floor(item["season"]),
      semester,
      direction,
      kind: kind as TransferKind,
      playerId: item["playerId"],
      playerName: item["playerName"],
      ...(typeof item["playerNumber"] === "number" ? { playerNumber: item["playerNumber"] } : {}),
      ...(typeof item["playerCountry"] === "string" ? { playerCountry: item["playerCountry"] } : {}),
      ...(isSector(item["playerSector"]) ? { playerSector: item["playerSector"] } : {}),
      club: item["club"],
      ...(typeof item["note"] === "string" ? { note: item["note"] } : {}),
      ...(isRecord(item["before"]) && isRecord(item["before"]["semesters"]) ? { before: { semesters: normalizeSemesters(item["before"]["semesters"]) ?? {}, inRoster: Boolean(item["before"]["inRoster"]) } } : {}),
    });
  }
  return out;
}

function normalizePendingLoans(raw: unknown): LoanDecisionItem[] {
  if (!Array.isArray(raw)) return [];
  const out: LoanDecisionItem[] = [];
  for (const item of raw) {
    if (!isRecord(item) || typeof item["playerId"] !== "string" || typeof item["club"] !== "string") continue;
    const direction = item["direction"];
    const endedSemester = item["endedSemester"];
    if ((direction !== "in" && direction !== "out") || (endedSemester !== 1 && endedSemester !== 2) || typeof item["endedSeason"] !== "number") continue;
    out.push({ playerId: item["playerId"], direction, club: item["club"], endedSemester, endedSeason: Math.floor(item["endedSeason"]) });
  }
  return out;
}

function normalizePlayers(raw: unknown, defaultBirthYear: number): Player[] {
  if (!Array.isArray(raw)) return [];
  const out: Player[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const career: CareerRow[] = Array.isArray(item["career"])
      ? item["career"]
          .filter((c): c is Record<string, unknown> => isRecord(c))
          .map((c) => ({
            year: typeof c["year"] === "number" ? c["year"] : defaultBirthYear + 20,
            club: typeof c["club"] === "string" ? c["club"] : "",
            j: typeof c["j"] === "number" ? c["j"] : 0,
            g: typeof c["g"] === "number" ? c["g"] : 0,
          }))
      : [];
    let discipline: Partial<Record<Comp, CompDiscipline>> | undefined;
    if (isRecord(item["discipline"])) {
      const parsed: Partial<Record<Comp, CompDiscipline>> = {};
      for (const comp of COMP_KEYS) {
        const entry = item["discipline"][comp];
        if (!isRecord(entry)) continue;
        const yellows = typeof entry["yellows"] === "number" && entry["yellows"] >= 0 ? Math.floor(entry["yellows"]) : 0;
        const suspensions = typeof entry["suspensions"] === "number" && entry["suspensions"] >= 0 ? Math.floor(entry["suspensions"]) : 0;
        const banGames = typeof entry["banGames"] === "number" && entry["banGames"] >= 0 ? Math.floor(entry["banGames"]) : 0;
        if (yellows > 0 || suspensions > 0 || banGames > 0) parsed[comp] = { yellows, suspensions, banGames };
      }
      if (Object.keys(parsed).length > 0) discipline = parsed;
    }
    const rawStatus = item["status"];
    const rawDates = item["statusDates"];
    const semesters = normalizeSemesters(item["semesters"]);
    const nextSeasonPlan = normalizeNextSeasonPlan(item["nextSeasonPlan"]);
    const leftSemester = item["leftSemester"];
    const p: Player = {
      id: typeof item["id"] === "string" ? item["id"] : crypto.randomUUID(),
      name: typeof item["name"] === "string" ? item["name"] : "",
      paralelo: typeof item["paralelo"] === "string" ? item["paralelo"] : "",
      number: typeof item["number"] === "number" ? item["number"] : 0,
      birthYear: typeof item["birthYear"] === "number" ? item["birthYear"] : defaultBirthYear,
      country: typeof item["country"] === "string" ? item["country"] : "BRA",
      sector: isSector(item["sector"]) ? item["sector"] : "MC",
      cmPos: typeof item["cmPos"] === "string" ? item["cmPos"] : "",
      career,
      ...(isStatus(rawStatus) ? { status: rawStatus } : {}),
      ...(typeof rawDates === "number" && Number.isFinite(rawDates) && rawDates > 0 ? { statusDates: Math.floor(rawDates) } : {}),
      ...(discipline ? { discipline } : {}),
      ...(semesters ? { semesters } : {}),
      ...(nextSeasonPlan ? { nextSeasonPlan } : {}),
      ...(typeof item["leftSeason"] === "number" ? { leftSeason: Math.floor(item["leftSeason"]) } : {}),
      ...(leftSemester === 1 || leftSemester === 2 ? { leftSemester } : {}),
      ...(typeof item["lastClub"] === "string" ? { lastClub: item["lastClub"] } : {}),
    };
    out.push(p);
  }
  return out;
}

function normalizeSumulas(raw: unknown): Record<string, Sumula> {
  const out: Record<string, Sumula> = {};
  if (!isRecord(raw)) return out;
  for (const [id, val] of Object.entries(raw)) {
    if (isRecord(val)) out[id] = normalizeSumula(val as Partial<Sumula>);
  }
  return out;
}

function normalizeArchivedSeason(raw: unknown, baseParticipants: Participants): ArchivedSeason | null {
  if (!isRecord(raw) || typeof raw["season"] !== "number" || !Number.isFinite(raw["season"])) return null;
  const season = Math.floor(raw["season"]);
  const participants = normalizeParticipants(raw["participants"], baseParticipants);
  const fixtures = normalizeFixtures(raw["fixtures"]);
  const sumulas = normalizeSumulas(raw["sumulas"]);
  const champsRaw = isRecord(raw["champions"]) ? raw["champions"] : {};
  const champions: Partial<Record<Comp, string>> = {};
  for (const c of COMP_KEYS) if (typeof champsRaw[c] === "string") champions[c] = champsRaw[c] as string;

  const rawStats = Array.isArray(raw["playerStats"]) ? raw["playerStats"] : null;
  const parseStatList = (list: unknown[]): ArchivedPlayerStat[] =>
    list
      .filter((x): x is Record<string, unknown> => isRecord(x) && typeof x["id"] === "string")
      .map((x) => ({
        id: x["id"] as string,
        name: typeof x["name"] === "string" ? x["name"] : (x["id"] as string),
        number: typeof x["number"] === "number" ? x["number"] : 0,
        country: typeof x["country"] === "string" ? x["country"] : "BRA",
        sector: isSector(x["sector"]) ? x["sector"] : "MC",
        j: typeof x["j"] === "number" ? x["j"] : 0,
        tit: typeof x["tit"] === "number" ? x["tit"] : 0,
        res: typeof x["res"] === "number" ? x["res"] : 0,
        g: typeof x["g"] === "number" ? x["g"] : 0,
        ...(typeof x["inj"] === "number" ? { inj: x["inj"] } : {}),
        am: typeof x["am"] === "number" ? x["am"] : 0,
        vm: typeof x["vm"] === "number" ? x["vm"] : 0,
      }));

  const parsedStats = rawStats ? parseStatList(rawStats) : null;
  const tempState: State = {
    ...initialState(),
    season,
    started: true,
    revealed: LAST_DATE,
    participants,
    fixtures,
    sumulas,
    players: parsedStats
      ? parsedStats.map((ps) => ({
          id: ps.id, name: ps.name, paralelo: "", number: ps.number, birthYear: season - 22,
          country: ps.country, sector: ps.sector, cmPos: "", career: [],
        }))
      : [],
  };

  const fallbackArchived = archiveSeason(tempState, Object.keys(champions).length ? champions : undefined);
  const playerStats = parsedStats ?? fallbackArchived.playerStats;
  const playerStatsByComp: Partial<Record<Comp, ArchivedPlayerStat[]>> = { ...fallbackArchived.playerStatsByComp };
  if (isRecord(raw["playerStatsByComp"])) {
    for (const c of COMP_KEYS) {
      const list = raw["playerStatsByComp"][c];
      if (Array.isArray(list)) playerStatsByComp[c] = parseStatList(list);
    }
  }

  const rawStandings = isRecord(raw["standings"]) ? raw["standings"] : null;
  const standings: ArchivedStandings = rawStandings
    ? {
        pau: Array.isArray(rawStandings["pau"]) ? (rawStandings["pau"] as Row[]) : fallbackArchived.standings.pau,
        sa: Array.isArray(rawStandings["sa"]) ? (rawStandings["sa"] as Row[]) : fallbackArchived.standings.sa,
        sb: Array.isArray(rawStandings["sb"]) ? (rawStandings["sb"] as Row[]) : fallbackArchived.standings.sb,
        saFinal: Array.isArray(rawStandings["saFinal"]) ? (rawStandings["saFinal"] as string[]) : fallbackArchived.standings.saFinal,
        sbFinal: Array.isArray(rawStandings["sbFinal"]) ? (rawStandings["sbFinal"] as string[]) : fallbackArchived.standings.sbFinal,
        lib: isRecord(rawStandings["lib"]) ? (rawStandings["lib"] as Record<string, Row[]>) : fallbackArchived.standings.lib,
        mer: isRecord(rawStandings["mer"]) ? (rawStandings["mer"] as Record<string, Row[]>) : fallbackArchived.standings.mer,
        sc: isRecord(rawStandings["sc"]) ? (rawStandings["sc"] as Record<string, Row[]>) : fallbackArchived.standings.sc,
      }
    : fallbackArchived.standings;

  const rawRec = isRecord(raw["record"]) ? raw["record"] : null;
  const record: SeasonRecord = rawRec
    ? {
        season,
        j: typeof rawRec["j"] === "number" ? rawRec["j"] : fallbackArchived.record.j,
        v: typeof rawRec["v"] === "number" ? rawRec["v"] : fallbackArchived.record.v,
        e: typeof rawRec["e"] === "number" ? rawRec["e"] : fallbackArchived.record.e,
        d: typeof rawRec["d"] === "number" ? rawRec["d"] : fallbackArchived.record.d,
        gp: typeof rawRec["gp"] === "number" ? rawRec["gp"] : fallbackArchived.record.gp,
        gc: typeof rawRec["gc"] === "number" ? rawRec["gc"] : fallbackArchived.record.gc,
      }
    : fallbackArchived.record;

  const rawTech = Array.isArray(raw["technicalRanking"])
    ? raw["technicalRanking"].filter((x): x is string => typeof x === "string")
    : undefined;
  const teamCountries: Record<string, string> = {};
  if (isRecord(raw["teamCountries"])) {
    for (const [k, v] of Object.entries(raw["teamCountries"])) if (typeof v === "string") teamCountries[k] = v;
  }
  const playersSnapshot = normalizePlayers(raw["playersSnapshot"] ?? raw["players"], season - 22);
  const transfers = normalizeTransfers(raw["transfers"]);

  return {
    season,
    participants,
    fixtures,
    sumulas,
    standings,
    champions: Object.keys(champions).length ? champions : fallbackArchived.champions,
    record,
    playerStats,
    playerStatsByComp,
    ...(rawTech ? { technicalRanking: rawTech } : {}),
    ...(Object.keys(teamCountries).length > 0 ? { teamCountries } : {}),
    ...(playersSnapshot.length > 0 ? { playersSnapshot } : {}),
    ...(transfers.length > 0 ? { transfers } : {}),
  };
}

/** Normaliza e migra backups/estados de versões anteriores garantindo compatibilidade total. */
export function normalizeState(raw: unknown): State {
  if (!isRecord(raw) || typeof raw["season"] !== "number" || !Number.isFinite(raw["season"]) || !isRecord(raw["participants"])) {
    throw new Error("Arquivo de backup inválido.");
  }
  const base = initialState();
  const season = Math.floor(raw["season"]);
  const participants = normalizeParticipants(raw["participants"], base.participants);
  const fixtures = normalizeFixtures(raw["fixtures"]);
  const players = normalizePlayers(raw["players"], season - 22);
  const sumulas = normalizeSumulas(raw["sumulas"]);

  const titles: { season: number; comp: Comp }[] = Array.isArray(raw["titles"])
    ? raw["titles"]
        .filter((t): t is Record<string, unknown> => isRecord(t) && typeof t["season"] === "number" && isComp(t["comp"]))
        .map((t) => ({ season: t["season"] as number, comp: t["comp"] as Comp }))
    : [];

  const champions: Record<number, Partial<Record<Comp, string>>> = {};
  if (isRecord(raw["champions"])) {
    for (const [yr, map] of Object.entries(raw["champions"])) {
      const nYr = Number(yr);
      if (!Number.isFinite(nYr) || !isRecord(map)) continue;
      const entry: Partial<Record<Comp, string>> = {};
      for (const c of COMP_KEYS) if (typeof map[c] === "string") entry[c] = map[c] as string;
      champions[nYr] = entry;
    }
  }

  const titleYears: Record<string, number> = { ...base.titleYears };
  if (isRecord(raw["titleYears"])) {
    for (const [k, v] of Object.entries(raw["titleYears"])) if (typeof v === "number" && Number.isFinite(v)) titleYears[k] = v;
  }

  const ratings: Record<string, number> = { ...base.ratings };
  if (isRecord(raw["ratings"])) {
    for (const [k, v] of Object.entries(raw["ratings"])) if (typeof v === "number" && Number.isFinite(v)) ratings[k] = v;
  }

  const archive: SeasonRecord[] = Array.isArray(raw["archive"])
    ? raw["archive"]
        .filter((a): a is Record<string, unknown> => isRecord(a) && typeof a["season"] === "number")
        .map((a) => ({
          season: a["season"] as number,
          j: typeof a["j"] === "number" ? a["j"] : 0,
          v: typeof a["v"] === "number" ? a["v"] : 0,
          e: typeof a["e"] === "number" ? a["e"] : 0,
          d: typeof a["d"] === "number" ? a["d"] : 0,
          gp: typeof a["gp"] === "number" ? a["gp"] : 0,
          gc: typeof a["gc"] === "number" ? a["gc"] : 0,
        }))
    : [];

  const history: ArchivedSeason[] = Array.isArray(raw["history"])
    ? raw["history"]
        .map((h) => normalizeArchivedSeason(h, participants))
        .filter((h): h is ArchivedSeason => h !== null)
    : [];

  let technicalRanking: string[];
  if (Array.isArray(raw["technicalRanking"])) {
    technicalRanking = raw["technicalRanking"].filter((x): x is string => typeof x === "string");
  } else if (history.length > 0) {
    const latest = [...history].sort((a, b) => b.season - a.season)[0]!;
    technicalRanking = computeTechnicalRanking(archivedSeasonAsState(latest), participants.scReps);
  } else {
    technicalRanking = [...participants.sa, ...participants.sb, ...scTeams(participants)].filter(
      (t, i, arr) => arr.indexOf(t) === i,
    );
  }

  const teamCountries: Record<string, string> = {};
  if (isRecord(raw["teamCountries"])) {
    for (const [k, v] of Object.entries(raw["teamCountries"])) if (typeof v === "string") teamCountries[k] = v;
  }
  const pendingAbsences: Record<string, { status: TimedStatus; dates: number }> = {};
  if (isRecord(raw["pendingAbsences"])) {
    for (const [id, v] of Object.entries(raw["pendingAbsences"])) {
      if (!isRecord(v)) continue;
      const st = v["status"];
      const dt = v["dates"];
      if ((st === "injured" || st === "unavailable") && typeof dt === "number" && Number.isFinite(dt) && dt >= 0) {
        pendingAbsences[id] = { status: st, dates: Math.floor(dt) };
      }
    }
  }

  const exPlayers = normalizePlayers(raw["exPlayers"], season - 22);
  const transfers = normalizeTransfers(raw["transfers"]);
  const pendingLoans = normalizePendingLoans(raw["pendingLoans"]);

  const revealedRaw = typeof raw["revealed"] === "number" && Number.isFinite(raw["revealed"]) ? Math.floor(raw["revealed"]) : 0;
  // Migra somente finais ainda não jogadas; histórico encerrado e súmulas permanecem intactos.
  if (revealedRaw < 56) {
    for (const f of fixtures) {
      if (f.played) continue;
      if (f.comp === "MUN" && f.stage === "F" && f.date === 56) f.date = 57;
      else if (f.comp === "REC" && f.stage === "F" && f.date === 57) f.date = 56;
    }
  }
  const state: State = {
    version: 1,
    season,
    started: Boolean(raw["started"]),
    revealed: Math.max(0, Math.min(LAST_DATE, revealedRaw)),
    participants,
    fixtures,
    players,
    sumulas,
    titles,
    champions,
    titleYears,
    ratings,
    archive,
    history,
    technicalRanking,
    ...(Object.keys(teamCountries).length > 0 ? { teamCountries } : {}),
    ...(Object.keys(pendingAbsences).length > 0 ? { pendingAbsences } : {}),
    ...(exPlayers.length > 0 ? { exPlayers } : {}),
    ...(transfers.length > 0 ? { transfers } : {}),
    ...(pendingLoans.length > 0 ? { pendingLoans } : {}), ...(isRecord(raw["stateTables"]) ? { stateTables: raw["stateTables"] as Record<string, Row[]> } : {}),
  };
  // Only replace unplayed legacy knockouts; never erase an already played match or archived season.
  const legacyKnockouts = state.fixtures.filter((f) => f.comp === "SC" && f.tie);
  if (isLegacySerieC(state.fixtures) && !legacyKnockouts.some((f) => f.played) && state.revealed < 45) {
    state.fixtures = state.fixtures.filter((f) => f.comp !== "SC" || !f.tie);
    advance(state);
  }
  syncDiscipline(state);
  state.history = state.history.map((h) => completeArchivedSnapshot(h, [...recoveryProfiles(h.season), ...players, ...exPlayers]));
  state.players = state.players.map((p) => repairHistoricalGoalkeeperCareer(p, state.history));
  if (state.exPlayers) state.exPlayers = state.exPlayers.map((p) => repairHistoricalGoalkeeperCareer(p, state.history));
  return state;
}

export const RATING_GROUPS = ["São Paulo", "Brasil (Séries A, B e C)", "América do Sul", "Mundo"] as const;
export type RatingGroup = (typeof RATING_GROUPS)[number];
const SOUTH_AMERICA = new Set(["ARG", "URU", "PAR", "CHI", "COL", "PER", "ECU", "BOL", "VEN"]);

/** Agrupa todos os clubes conhecidos (forças salvas + participantes) para o editor da pré-temporada. */
export interface RatingPreview { participants: Participants; teamCountries?: Record<string, string> }

function previewCountry(s: State, team: string, preview?: RatingPreview): string {
  return preview?.teamCountries?.[team] ?? teamCountry(s, team);
}

/**
 * Agrupa os clubes para o editor de forças. Com `preview`, lista apenas os participantes da próxima temporada
 * (o Campeão Europeu sempre em "Mundo"); sem ela, todos os clubes conhecidos.
 */
export function ratingGroups(s: State, preview?: RatingPreview): Record<RatingGroup, string[]> {
  const p = preview?.participants ?? s.participants;
  const known = preview ? [] : Object.keys(s.ratings);
  const all = new Set<string>([...known, ...p.pau, ...p.sa, ...p.sb, ...p.scReleg, ...p.scReps.map((r) => r.team), ...p.lib, ...p.merPre, ...p.mer, p.europe]);
  const sp = new Set(p.pau);
  const out: Record<RatingGroup, string[]> = { "São Paulo": [], "Brasil (Séries A, B e C)": [], "América do Sul": [], Mundo: [] };
  for (const t of all) {
    if (!t.trim()) continue;
    const c = previewCountry(s, t, preview);
    const g: RatingGroup = sp.has(t) ? "São Paulo" : t === p.europe && c === "BRA" ? "Mundo" : c === "BRA" ? "Brasil (Séries A, B e C)" : SOUTH_AMERICA.has(c) ? "América do Sul" : "Mundo";
    out[g].push(t);
  }
  for (const g of RATING_GROUPS) out[g].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return out;
}

/** Força atual de um clube, com o mesmo padrão (55) usado pelo motor de simulação. */
export function clubRating(s: State, team: string, preview?: RatingPreview): number {
  const r = s.ratings[team];
  if (r != null) return r;
  const c = previewCountry(s, team, preview);
  return c !== "BRA" && preview?.teamCountries?.[team] ? COUNTRY_DEFAULT_RATING[c] ?? 65 : 55;
}

/** Define a força de um clube (inteiro entre 1 e 99). Permitido na pré-temporada ou na virada (temporada encerrada). */
export function setClubRating(s: State, team: string, value: number) {
  if ((s.started && !seasonFinished(s)) || !Number.isFinite(value)) return;
  s.ratings[team] = Math.max(1, Math.min(99, Math.round(value)));
}

// ---------- saneamento histórico ----------
export type SeasonPresence = "full" | "s1" | "s2";
export const SEASON_PRESENCE_LABELS: Record<SeasonPresence, string> = { full: "Ano Todo", s1: "Apenas 1º Semestre", s2: "Apenas 2º Semestre" };

function sumulaPlayerIds(sumulas: Record<string, Sumula>): Set<string> {
  const ids = new Set<string>();
  for (const raw of Object.values(sumulas)) {
    const sm = normalizeSumula(raw);
    for (const id of [...sm.starters, ...(sm.bank ?? []), ...sm.subs, ...Object.keys(sm.goals), ...sm.yellows, ...sm.reds, ...(sm.injured ?? [])]) ids.add(id);
  }
  return ids;
}

/** Garante que o elenco arquivado traga todos os atletas que aparecem nas estatísticas ou súmulas do ano. */
export function completeArchivedSnapshot(h: ArchivedSeason, pool: Player[] = []): ArchivedSeason {
  const snap = new Map((h.playersSnapshot ?? []).map((p) => [p.id, structuredClone(p)]));
  const poolById = new Map([...recoveryProfiles(h.season), ...pool].map((p) => [p.id, p]));
  const statById = new Map(h.playerStats.map((p) => [p.id, p]));
  const ids = [...h.playerStats.map((p) => p.id), ...sumulaPlayerIds(h.sumulas)];
  for (const id of ids) {
    const fromPool = poolById.get(id);
    const stat = statById.get(id);
    const existing = snap.get(id);
    if (existing) {
      if (fromPool) snap.set(id, { ...existing,
        name: existing.name === id || !existing.name ? fromPool.name : existing.name,
        paralelo: existing.paralelo || fromPool.paralelo,
        cmPos: existing.cmPos || fromPool.cmPos,
        birthYear: existing.birthYear === h.season - 22 ? fromPool.birthYear : existing.birthYear,
        career: mergeRecoveredCareer(existing.career, fromPool.career),
      });
      continue;
    }
    if (fromPool) {
      const { discipline: _d, nextSeasonPlan: _n, semesters: _s, leftSeason: _ls, leftSemester: _lsem, lastClub: _lc, ...clean } = fromPool;
      snap.set(id, { ...structuredClone(clean), ...(stat ? { number: stat.number, country: stat.country, sector: stat.sector } : {}) });
    } else if (stat) {
      snap.set(id, { id, name: stat.name, paralelo: "", number: stat.number, birthYear: h.season - 22, country: stat.country, sector: stat.sector, cmPos: "", career: [] });
    }
  }
  if (snap.size === 0) return h;
  const full = { ...h, playersSnapshot: [...snap.values()] };
  const stats = new Map(archivedPlayerStatsFor(full).map((p) => [p.id, p]));
  for (const p of full.playersSnapshot) {
    const st = stats.get(p.id);
    if (!st) continue;
    const rows = p.career.filter((c) => c.year === h.season && baseClubName(c.club) === SANTOS.toLowerCase());
    if (rows.length === 0) p.career = sortCareerRows([...p.career, { year: h.season, club: SANTOS, j: st.j, g: st.g }]);
    else if (p.sector === "G" && st.g < 0 && rows.length === 1) p.career = p.career.map((c) => c === rows[0] ? { ...c, g: st.g } : c);
  }
  full.playersSnapshot = full.playersSnapshot.map((p) => repairHistoricalGoalkeeperCareer(p, [full]));
  return full;
}

function recoveryProfiles(season: number): Player[] {
  const data = historicalRecovery as { profiles: Record<string, unknown> };
  return normalizePlayers(data.profiles[String(season)], season - 22);
}

function mergeRecoveredCareer(existing: CareerRow[], recovered: CareerRow[]): CareerRow[] {
  const rows = existing.map((c) => ({ ...c }));
  for (const row of recovered) {
    const old = rows.find((c) => c.year === row.year && c.club.trim().toLowerCase() === row.club.trim().toLowerCase());
    if (!old) rows.push({ ...row });
    else if (row.g < 0 && old.g >= 0 && old.j === row.j) old.g = row.g;
  }
  return sortCareerRows(rows);
}

function repairHistoricalGoalkeeperCareer(p: Player, history: ArchivedSeason[]): Player {
  if (p.sector !== "G") return p;
  const data = historicalRecovery as { goalkeepers: Record<string, Record<string, { j: number; g: number }>> };
  return { ...p, career: p.career.map((row) => {
    if (row.g < 0 || baseClubName(row.club) !== SANTOS.toLowerCase()) return row;
    const h = history.find((h) => h.season === row.year);
    const stat = h && Object.keys(h.sumulas).length > 0
      ? archivedPlayerStatsFor(h).find((st) => st.id === p.id)
      : data.goalkeepers[String(row.year)]?.[p.id];
    return stat && stat.g < 0 && stat.j === row.j ? { ...row, g: stat.g } : row;
  }) };
}

export function historicalRoster(s: State, season: number): Player[] {
  const h = s.history.find((x) => x.season === season);
  return h ? (completeArchivedSnapshot(h, [...s.players, ...(s.exPlayers ?? [])]).playersSnapshot ?? []).map((p) => rosterSeasonPlayer(s, season, p)) : [];
}

export function seasonPresenceOf(p: Player): SeasonPresence {
  if (!p.semesters) return "full";
  const s1 = isPlayerActiveAtSantos(p, 1);
  const s2 = isPlayerActiveAtSantos(p, 2);
  return s1 && !s2 ? "s1" : s2 && !s1 ? "s2" : "full";
}

function editArchivedPlayer(s: State, season: number, playerId: string, fn: (p: Player) => void): boolean {
  const idx = s.history.findIndex((x) => x.season === season);
  const h = s.history[idx];
  if (!h) return false;
  const full = completeArchivedSnapshot(h, [...s.players, ...(s.exPlayers ?? [])]);
  const p = full.playersSnapshot?.find((x) => x.id === playerId);
  if (!p) return false;
  fn(p);
  s.history[idx] = full;
  return true;
}

/** Corrige o semestre em que o atleta esteve no Santos numa temporada encerrada; súmulas e estatísticas não mudam. */
export function setArchivedSeasonPresence(s: State, season: number, playerId: string, presence: SeasonPresence): boolean {
  return editArchivedPlayer(s, season, playerId, (p) => applySeasonPresence(p, presence));
}

/** Altera o vínculo semestral de um atleta na temporada atual sem apagar a ficha. */
export function setCurrentSeasonPresence(s: State, playerId: string, presence: SeasonPresence): boolean {
  const p = s.players.find((x) => x.id === playerId) ?? (s.exPlayers ?? []).find((x) => x.id === playerId && x.leftSeason === s.season);
  if (!p) return false;
  applySeasonPresence(p, presence);
  return true;
}

/** Salva a ficha editada onde ela existir (elenco atual e/ou banco de ex-atletas); a carreira também é refletida nos elencos arquivados. */
export function savePlayerProfile(s: State, saved: Player): void {
  let found = false;
  s.players = s.players.map((p) => (p.id === saved.id ? ((found = true), { ...p, ...saved }) : p));
  if (s.exPlayers?.some((p) => p.id === saved.id)) {
    found = true;
    s.exPlayers = s.exPlayers.map((p) => (p.id === saved.id ? { ...p, ...saved, semesters: p.semesters } : p));
  }
  const inHistory = s.history.some((h) => (h.playersSnapshot ?? []).some((p) => p.id === saved.id) || h.playerStats.some((p) => p.id === saved.id));
  if (!found && inHistory) {
    const { semesters: _s, discipline: _d, nextSeasonPlan: _n, status: _st, statusDates: _sd, ...clean } = saved;
    s.exPlayers = [...(s.exPlayers ?? []), clean];
  }
  s.history = s.history.map((h) => h.playersSnapshot?.some((p) => p.id === saved.id)
    ? { ...h, playersSnapshot: h.playersSnapshot.map((p) => (p.id === saved.id ? { ...p, name: saved.name, paralelo: saved.paralelo, birthYear: saved.birthYear, country: saved.country, cmPos: saved.cmPos, career: structuredClone(saved.career) } : p)) }
    : h);
}

/** Todos os atletas que já passaram pelo Santos: ex-atletas e fichas resgatadas dos elencos arquivados, sem os do elenco atual. */
export function allFormerPlayers(s: State): Player[] {
  const current = new Set(s.players.map((p) => p.id));
  const out = new Map<string, Player>();
  for (const p of s.players) {
    const records = seasonTransfers(s, s.season).filter((tr) => tr.playerId === p.id);
    const exit = [...records].reverse().find((tr) => tr.direction === "out");
    if (exit && !records.some((tr) => tr.direction === "in" && tr.semester > exit.semester)) out.set(p.id, { ...p, leftSeason: exit.season, leftSemester: exit.semester, lastClub: exit.club });
  }
  for (const p of s.exPlayers ?? []) if (!current.has(p.id)) out.set(p.id, p);
  for (const h of [...s.history].sort((a, b) => b.season - a.season)) {
    for (const p of historicalRoster(s, h.season)) {
      if (current.has(p.id) || out.has(p.id)) continue;
      const { semesters: _s, ...clean } = p;
      out.set(p.id, { ...clean, leftSeason: p.leftSeason ?? h.season });
    }
  }
  return [...out.values()];
}

function applySeasonPresence(p: Player, presence: SeasonPresence) {
  {
    const keep = (sem: Semester) => {
      const a = p.semesters?.[sem];
      return a && a.club === SANTOS ? a : { club: SANTOS, kind: "owned" as const };
    };
    const away = (sem: Semester) => {
      const a = p.semesters?.[sem];
      return a && a.club !== SANTOS ? a : undefined;
    };
    const next: Partial<Record<Semester, SemesterClubAssignment>> = {};
    for (const sem of [1, 2] as Semester[]) {
      const active = presence === "full" || (presence === "s1" ? sem === 1 : sem === 2);
      const a = active ? keep(sem) : away(sem);
      if (a) next[sem] = a;
    }
    p.semesters = next;
  }
}

/** Limpa marcações de lesão/afastamento da ficha arquivada (as súmulas continuam intactas). */
export function clearArchivedAbsence(s: State, season: number, playerId: string): boolean {
  return editArchivedPlayer(s, season, playerId, (p) => {
    delete p.status;
    delete p.statusDates;
  });
}

// ---------- unificação de atletas ----------
const uniq = (ids: string[]) => [...new Set(ids)];

function remapSumula(sm: Sumula, from: string, to: string): Sumula {
  const n = normalizeSumula(sm);
  const r = (ids: string[]) => uniq(ids.map((id) => (id === from ? to : id)));
  const goals: Record<string, number> = {};
  for (const [id, g] of Object.entries(n.goals)) {
    const k = id === from ? to : id;
    goals[k] = (goals[k] ?? 0) + g;
  }
  const out: Sumula = { starters: r(n.starters), subs: r(n.subs).filter((id) => !r(n.starters).includes(id)), goals, yellows: r(n.yellows), reds: r(n.reds) };
  if (n.bank) out.bank = r(n.bank).filter((id) => !out.starters.includes(id));
  if (n.injured) out.injured = r(n.injured);
  return normalizeSumula(out);
}

function remapSumulas(all: Record<string, Sumula>, from: string, to: string): Record<string, Sumula> {
  const out: Record<string, Sumula> = {};
  for (const [k, v] of Object.entries(all)) out[k] = remapSumula(v, from, to);
  return out;
}

function mergeStatRows(rows: ArchivedPlayerStat[], from: string, to: Player): ArchivedPlayerStat[] {
  const a = rows.find((r) => r.id === to.id);
  const b = rows.find((r) => r.id === from);
  if (!b) return rows;
  const base = a ?? { ...b, id: to.id, name: to.name, number: to.number, country: to.country, sector: to.sector };
  const merged: ArchivedPlayerStat = a
    ? { ...a, j: a.j + b.j, tit: a.tit + b.tit, res: a.res + b.res, g: a.g + b.g, am: a.am + b.am, vm: a.vm + b.vm, ...(a.inj !== undefined || b.inj !== undefined ? { inj: (a.inj ?? 0) + (b.inj ?? 0) } : {}) }
    : base;
  return rows.filter((r) => r.id !== from && r.id !== to.id).concat(merged);
}

function mergedProfile(primary: Player, secondary: Player): Player {
  const out: Player = { ...structuredClone(primary), id: primary.id, career: mergeCareerRows(primary.career, secondary.career) };
  if ((out.status ?? "available") === "available" && secondary.status && secondary.status !== "available") {
    out.status = secondary.status;
    if (secondary.statusDates !== undefined) out.statusDates = secondary.statusDates;
  }
  if (!out.semesters && secondary.semesters) out.semesters = structuredClone(secondary.semesters);
  return out;
}

export interface MergeResult { ok: boolean; error?: string }

/** Une duas fichas: jogos, súmulas, gols, cartões, lesões e carreira da secundária passam para a principal. */
export function mergePlayers(s: State, primaryId: string, secondaryId: string): MergeResult {
  if (primaryId === secondaryId) return { ok: false, error: "Escolha dois cadastros diferentes." };
  const find = (id: string) => s.players.find((p) => p.id === id) ?? s.exPlayers?.find((p) => p.id === id) ?? [...s.history].sort((a, b) => b.season - a.season).flatMap((h) => h.playersSnapshot ?? []).find((p) => p.id === id);
  const primary = find(primaryId);
  const secondary = find(secondaryId);
  if (!primary || !secondary) return { ok: false, error: "Cadastro não encontrado." };
  const primaryActive = s.players.some((p) => p.id === primaryId);
  const secondaryActive = s.players.some((p) => p.id === secondaryId);
  const merged = mergedProfile(primary, secondary);
  if (!primaryActive && secondaryActive) {
    merged.semesters = secondary.semesters ? structuredClone(secondary.semesters) : undefined;
    if (!merged.semesters) delete merged.semesters;
    delete merged.leftSeason; delete merged.leftSemester; delete merged.lastClub;
  }

  const others = s.players.filter((p) => p.id !== primaryId && p.id !== secondaryId);
  if (primaryActive || secondaryActive) {
    const pos = s.players.findIndex((p) => p.id === (primaryActive ? primaryId : secondaryId));
    others.splice(Math.min(pos, others.length), 0, merged);
  }
  s.players = others;
  const ex = (s.exPlayers ?? []).filter((p) => p.id !== primaryId && p.id !== secondaryId);
  if (!primaryActive && !secondaryActive) ex.push(merged);
  if (ex.length > 0) s.exPlayers = ex; else delete s.exPlayers;

  s.sumulas = remapSumulas(s.sumulas, secondaryId, primaryId);
  s.history = s.history.map((h) => {
    const snap = h.playersSnapshot;
    let playersSnapshot = snap;
    if (snap) {
      const a = snap.find((p) => p.id === primaryId);
      const b = snap.find((p) => p.id === secondaryId);
      if (b) {
        const combined = a ? mergedProfile(a, b) : { ...structuredClone(b), id: primaryId, name: merged.name, paralelo: merged.paralelo, birthYear: merged.birthYear, country: merged.country, career: merged.career };
        playersSnapshot = snap.filter((p) => p.id !== primaryId && p.id !== secondaryId).concat(combined);
      }
    }
    const byComp: Partial<Record<Comp, ArchivedPlayerStat[]>> = {};
    for (const [c, rows] of Object.entries(h.playerStatsByComp) as [Comp, ArchivedPlayerStat[]][]) byComp[c] = mergeStatRows(rows, secondaryId, merged);
    return {
      ...h,
      sumulas: remapSumulas(h.sumulas, secondaryId, primaryId),
      playerStats: mergeStatRows(h.playerStats, secondaryId, merged),
      playerStatsByComp: byComp,
      ...(playersSnapshot ? { playersSnapshot } : {}),
      ...(h.transfers ? { transfers: h.transfers.map((t) => (t.playerId === secondaryId ? { ...t, playerId: primaryId, playerName: merged.name } : t)) } : {}),
    };
  });
  if (s.transfers) s.transfers = s.transfers.map((t) => (t.playerId === secondaryId ? { ...t, playerId: primaryId, playerName: merged.name } : t));
  if (s.pendingLoans) s.pendingLoans = s.pendingLoans.filter((l) => l.playerId !== secondaryId || !s.pendingLoans?.some((x) => x.playerId === primaryId)).map((l) => (l.playerId === secondaryId ? { ...l, playerId: primaryId } : l));
  if (s.pendingAbsences?.[secondaryId]) {
    const abs = s.pendingAbsences[secondaryId];
    delete s.pendingAbsences[secondaryId];
    if (abs && !s.pendingAbsences[primaryId]) s.pendingAbsences[primaryId] = abs;
  }
  syncDiscipline(s);
  return { ok: true };
}
