import {
  ALL_FOREIGN_LEAGUES, FOREIGN_LEAGUE_MAP, INITIAL_UEFA_RANKING, UEFA_2007_SEED,
  defaultForeignRating, foreignCountryOf,
} from "./foreignData";
import { roundRobin, shuffle, table, tieWinner, tiesOf, type Fixture, type Row, type State } from "./engine";

export const FOREIGN_LEAGUE_DATES = Array.of(
  1, 2, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27,
  28, 29, 31, 32, 33, 35, 36, 37, 39, 41, 43, 45, 47, 49, 51,
);
export const FOREIGN_CUP_DATES: [string, number, number][] = [
  ["F1", 30, 34], ["R16", 38, 40], ["QF", 42, 44], ["SF", 46, 48], ["F", 50, 52],
];
export const EURO_GROUP_DATES = Array.of(6, 8, 10, 12, 14, 16);
const p2 = (a: number, b: number): [number, number] => [a, b];
export const EURO_KO_DATES: Record<string, [number, number]> = {
  QF: p2(18, 20), SF: p2(22, 24),
};

export interface ForeignCountryState {
  divA: string[];
  divB: string[];
  tableA?: Row[];
  tableB?: Row[];
  cupChamp?: string;
  recopaChamp?: string;
  leagueChamp?: string;
  leagueVice?: string;
}

export interface ForeignWorldState {
  leagues: Record<string, ForeignCountryState>;
  uefaRanking: string[];
  uefaHistory: Record<string, number>[];
}

function getRating(s: State, team: string): number {
  return s.ratings[team] ?? defaultForeignRating(team);
}

function simWeightedLeague(s: State, teams: string[]): Row[] {
  const rows = new Map<string, Row>(teams.map((t) => [t, { team: t, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }]));
  const rr = roundRobin(shuffle(teams));
  const rounds = [...rr, ...[...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]))];
  const poisson = (l: number) => {
    const L = Math.exp(-l);
    let k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L);
    return k - 1;
  };
  for (const r of rounds) {
    for (const [h, a] of r) {
      const diff = (getRating(s, h) - getRating(s, a)) / 22;
      const hg = poisson(1.2 * Math.exp(diff * 0.6) + 0.3);
      const ag = poisson(1.0 * Math.exp(-diff * 0.6));
      const hr = rows.get(h)!, ar = rows.get(a)!;
      hr.j++; ar.j++; hr.gp += hg; hr.gc += ag; ar.gp += ag; ar.gc += hg;
      if (hg > ag) { hr.v++; hr.pts += 3; ar.d++; }
      else if (ag > hg) { ar.v++; ar.pts += 3; hr.d++; }
      else { hr.e++; ar.e++; hr.pts++; ar.pts++; }
    }
  }
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.v - x.v || (y.gp - y.gc) - (x.gp - x.gc) || y.gp - x.gp || x.team.localeCompare(y.team));
}

function simQuickSingle(s: State, a: string, b: string): string {
  const diff = (getRating(s, a) - getRating(s, b)) / 22;
  const pa = 1.1 * Math.exp(diff * 0.6);
  const pb = 1.1 * Math.exp(-diff * 0.6);
  return Math.random() < pa / (pa + pb) ? a : b;
}

export function ensureForeignWorld(s: State): ForeignWorldState {
  const ext = s as State & { foreignWorld?: ForeignWorldState };
  if (!ext.foreignWorld) {
    const leagues: Record<string, ForeignCountryState> = {};
    for (const spec of ALL_FOREIGN_LEAGUES) {
      leagues[spec.code] = { divA: [...spec.divA], divB: [...spec.divB] };
    }
    ext.foreignWorld = { leagues, uefaRanking: [...INITIAL_UEFA_RANKING], uefaHistory: [] };
  }
  return ext.foreignWorld;
}

function pickUefaQualifiers(fw: ForeignWorldState) {
  const rank = fw.uefaRanking.length === 24 ? fw.uefaRanking : INITIAL_UEFA_RANKING;
  const b1 = rank.slice(0, 8), b2 = rank.slice(8, 16), b3 = rank.slice(16, 24);
  const getInfo = (code: string) => {
    const st = fw.leagues[code];
    const seed = UEFA_2007_SEED[code];
    const order = st?.divA ?? FOREIGN_LEAGUE_MAP[code]?.divA ?? [];
    const l1 = st?.leagueChamp ?? seed?.league1 ?? order.at(0)!;
    const cupRaw = st?.cupChamp ?? seed?.cup ?? order.at(2)!;
    const cup = cupRaw !== l1 ? cupRaw : (order.find((t) => t !== l1) ?? seed?.league2 ?? order.at(1)!);
    const l2Raw = st?.leagueVice ?? seed?.league2 ?? order.at(1)!;
    const l2 = l2Raw !== l1 && l2Raw !== cup ? l2Raw : (order.find((t) => t !== l1 && t !== cup) ?? l2Raw);
    const rec = st?.recopaChamp ?? l1;
    return { l1, l2, cup, rec };
  };
  return {
    b1League1: b1.map((c) => getInfo(c).l1),
    b1League2: b1.map((c) => getInfo(c).l2),
    b1Cup: b1.map((c) => getInfo(c).cup),
    b2League1: b2.map((c) => getInfo(c).l1),
    b2Cup: b2.map((c) => getInfo(c).cup),
    b3Recopa: b3.map((c) => getInfo(c).rec),
  };
}
function drawEuroGroups(teams: string[], n = 4): string[][] {
  const size = Math.floor(teams.length / n);
  for (let t = 0; t < 1500; t++) {
    const s = shuffle(teams), g: string[][] = Array.from({ length: n }, () => []);
    let ok = true;
    for (const team of s) {
      const c = foreignCountryOf(team) ?? team;
      const opts = g.filter((x) => x.length < size && !x.some((y) => (foreignCountryOf(y) ?? y) === c));
      if (!opts.length) { ok = false; break; }
      opts[Math.floor(Math.random() * opts.length)]!.push(team);
    }
    if (ok) return g;
  }
  return Array.from({ length: n }, (_, i) => teams.slice(i * size, (i + 1) * size));
}

function addEuroGroups(s: State, comp: string, groups: string[][]) {
  const labels = ["A", "B", "C", "D"];
  groups.forEach((grp, gi) => {
    const rr = roundRobin(grp);
    const ret = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
    [...rr, ...ret].forEach((r, ri) => r.forEach(([home, away]) => {
      const d = EURO_GROUP_DATES[ri]!;
      s.fixtures.push({ id: `${comp}|G|${home}|${away}|${d}`, date: d, comp: comp as Fixture["comp"], stage: "G", group: labels[gi]!, round: ri + 1, home, away });
    }));
  });
}

export function generateForeignSeason(s: State) {
  const fw = ensureForeignWorld(s);
  for (const spec of ALL_FOREIGN_LEAGUES) {
    for (const club of [...spec.divA, ...spec.divB]) {
      if (s.ratings[club] == null) s.ratings[club] = defaultForeignRating(club);
    }
    const st = fw.leagues[spec.code]!;
    delete st.tableA; delete st.tableB; delete st.leagueChamp; delete st.leagueVice; delete st.cupChamp; delete st.recopaChamp;
    if (spec.detailed) {
      const rr = roundRobin(shuffle(st.divA));
      const ret = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
      [...rr, ...ret].forEach((r, ri) => r.forEach(([home, away]) => {
        const d = FOREIGN_LEAGUE_DATES[ri]!;
        s.fixtures.push({ id: `FL_${spec.code}|L|${home}|${away}|${d}`, date: d, comp: `FL_${spec.code}` as Fixture["comp"], stage: "L", group: spec.code, round: ri + 1, home, away });
      }));
      const cupTeams = [...st.divA, ...st.divB];
      for (let i = 0; i < 16; i++) {
        const better = cupTeams[i]!, worse = cupTeams[31 - i]!, tie = `FC_${spec.code}|F1|${worse}|${better}`;
        s.fixtures.push({ id: `${tie}|30`, date: 30, comp: `FC_${spec.code}` as Fixture["comp"], stage: "F1", group: spec.code, home: worse, away: better, tie, leg: 1, seed: better });
        s.fixtures.push({ id: `${tie}|34`, date: 34, comp: `FC_${spec.code}` as Fixture["comp"], stage: "F1", group: spec.code, home: better, away: worse, tie, leg: 2, seed: better });
      }
    }
  }
  const q = pickUefaQualifiers(fw), b1Cups = shuffle(q.b1Cup), b2Cups = shuffle(q.b2Cup);
  q.b2League1.forEach((t2, i) => {
    const [h, a] = Math.random() < 0.5 ? [t2, b1Cups[i]!] : [b1Cups[i]!, t2];
    s.fixtures.push({ id: `UCL|PRE|${h}|${a}|4`, date: 4, comp: "UCL" as Fixture["comp"], stage: "PRE", home: h, away: a, tie: `UCL|PRE|${h}|${a}`, leg: 0 });
  });
  q.b1League2.forEach((t1, i) => {
    const [h, a] = Math.random() < 0.5 ? [t1, b2Cups[i]!] : [b2Cups[i]!, t1];
    s.fixtures.push({ id: `UEFA|PRE|${h}|${a}|4`, date: 4, comp: "UEFA" as Fixture["comp"], stage: "PRE", home: h, away: a, tie: `UEFA|PRE|${h}|${a}`, leg: 0 });
  });
}

export function foreignLeagueTable(s: State, code: string): Row[] {
  const fw = ensureForeignWorld(s), st = fw.leagues[code], spec = FOREIGN_LEAGUE_MAP[code];
  if (!st || !spec) return [];
  if (spec.detailed) return table(st.divA, s.fixtures.filter((f) => (f.comp as string) === `FL_${code}` && f.stage === "L"));
  return st.tableA?.length ? st.tableA : st.divA.map((team) => ({ team, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }));
}

export function euroGroupTables(s: State, comp: "UCL" | "UEFA" | "ITOTO"): Record<string, Row[]> {
  const fx = s.fixtures.filter((f) => (f.comp as string) === comp && f.stage === "G"), out: Record<string, Row[]> = {};
  for (const g of ["A", "B", "C", "D"]) {
    const gf = fx.filter((f) => f.group === g);
    if (gf.length) out[g] = table([...new Set(gf.flatMap((f) => [f.home, f.away]))], gf);
  }
  return out;
}

export function uclChampion(s: State): string | null {
  const f = tiesOf(s.fixtures, "UCL" as Fixture["comp"], "F").at(0);
  return f ? tieWinner(f) : null;
}
export function advanceForeignLeagues(s: State): boolean {
  if (s.season < 2008) return false;
  let changed = false;
  const fw = ensureForeignWorld(s);
  for (const spec of ALL_FOREIGN_LEAGUES) {
    for (const club of [...spec.divA, ...spec.divB]) s.ratings[club] = defaultForeignRating(club);
  }
  if (!s.fixtures.some((f) => (f.comp as string) === "FL_ARG")) { generateForeignSeason(s); changed = true; }
  const isForeignComp = (c: string) => c.startsWith("FL_") || c.startsWith("FC_") || c.startsWith("FR_") || c === "UCL" || c === "UEFA" || c === "ITOTO";
  const poisson = (l: number) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
  for (const f of s.fixtures) {
    if (isForeignComp(f.comp as string) && f.date <= s.revealed && !f.played && !f.skipped) {
      const rh = getRating(s, f.home), ra = getRating(s, f.away), diff = (rh - ra) / 22;
      f.hg = poisson(1.2 * Math.exp(diff * 0.6) + (f.neutral ? 0 : 0.3));
      f.ag = poisson(1.0 * Math.exp(-diff * 0.6));
      f.played = true;
      if (f.tie && f.leg !== 1 && f.hg === f.ag) {
        let ph = 0, pa = 0;
        while (ph === pa) { ph = 2 + Math.floor(Math.random() * 4); pa = 2 + Math.floor(Math.random() * 4); }
        f.ph = ph; f.pa = pa;
      }
      changed = true;
    }
  }
  const has = (c: string, st: string) => s.fixtures.some((f) => (f.comp as string) === c && f.stage === st);
  const done = (c: string, st: string) => { const g = s.fixtures.filter((f) => (f.comp as string) === c && f.stage === st); return g.length > 0 && g.every((f) => f.played); };
  const tiesDone = (c: string, st: string) => { const t = tiesOf(s.fixtures, c as Fixture["comp"], st); return t.length > 0 && t.every((x) => tieWinner(x) !== null); };
  const addTie2 = (c: string, st: string, a: string, b: string, d1: number, d2: number, seed?: string) => {
    const tie = `${c}|${st}|${a}|${b}`;
    s.fixtures.push({ id: `${tie}|${d1}`, date: d1, comp: c as Fixture["comp"], stage: st, home: a, away: b, tie, leg: 1, ...(seed ? { seed } : {}) });
    s.fixtures.push({ id: `${tie}|${d2}`, date: d2, comp: c as Fixture["comp"], stage: st, home: b, away: a, tie, leg: 2, ...(seed ? { seed } : {}) });
  };
  for (const spec of ALL_FOREIGN_LEAGUES) {
    const st = fw.leagues[spec.code]!;
    if (spec.detailed) {
      const cupComp = `FC_${spec.code}`, cupStages = ["F1", "R16", "QF", "SF", "F"];
      for (let i = 0; i < cupStages.length - 1; i++) {
        const cur = cupStages[i]!, nxt = cupStages[i + 1]!;
        if (tiesDone(cupComp, cur) && !has(cupComp, nxt)) {
          const w = tiesOf(s.fixtures, cupComp as Fixture["comp"], cur).map((t) => tieWinner(t)!);
          const dates = FOREIGN_CUP_DATES.find(([k]) => k === nxt)!;
          for (let k = 0; k + 1 < w.length; k += 2) addTie2(cupComp, nxt, w[k + 1]!, w[k]!, dates[1], dates[2], w[k]!);
          changed = true;
        }
      }
      if (done(`FL_${spec.code}`, "L") && tiesDone(cupComp, "F") && !has(`FR_${spec.code}`, "F")) {
        const tbl = foreignLeagueTable(s, spec.code);
        st.leagueChamp = tbl.at(0)!.team; st.leagueVice = tbl.at(1)!.team;
        st.cupChamp = tieWinner(tiesOf(s.fixtures, cupComp as Fixture["comp"], "F").at(0)!)!;
        const opp = st.cupChamp === st.leagueChamp ? st.leagueVice : st.cupChamp;
        s.fixtures.push({ id: `FR_${spec.code}|F|${st.leagueChamp}|${opp}|53`, date: 53, comp: `FR_${spec.code}` as Fixture["comp"], stage: "F", home: st.leagueChamp, away: opp, tie: `FR_${spec.code}|F`, leg: 0, neutral: true });
        changed = true;
      }
      if (tiesDone(`FR_${spec.code}`, "F") && !st.recopaChamp) st.recopaChamp = tieWinner(tiesOf(s.fixtures, `FR_${spec.code}` as Fixture["comp"], "F").at(0)!)!;
      if (s.revealed >= 51 && !st.tableB) { st.tableB = simWeightedLeague(s, st.divB); changed = true; }
    } else if (s.revealed >= 51 && !st.tableA) {
      const tblA = simWeightedLeague(s, st.divA);
      st.tableA = tblA; st.tableB = simWeightedLeague(s, st.divB);
      st.leagueChamp = tblA.at(0)!.team; st.leagueVice = tblA.at(1)!.team;
      const cupWinner = shuffle([...st.divA, ...st.divB.slice(0, 8)]).sort((a, b) => getRating(s, b) - getRating(s, a) + (Math.random() - 0.5) * 18).at(0)!;
      st.cupChamp = cupWinner;
      st.recopaChamp = simQuickSingle(s, st.leagueChamp, cupWinner === st.leagueChamp ? st.leagueVice : cupWinner);
      changed = true;
    }
  }
  if (!has("UCL", "G") && tiesDone("UCL", "PRE") && tiesDone("UEFA", "PRE")) {
    const q = pickUefaQualifiers(fw), p1 = tiesOf(s.fixtures, "UCL" as Fixture["comp"], "PRE"), p2T = tiesOf(s.fixtures, "UEFA" as Fixture["comp"], "PRE");
    const loser = (t: Fixture[]) => { const w = tieWinner(t)!; return t.at(0)!.home === w ? t.at(0)!.away : t.at(0)!.home; };
    addEuroGroups(s, "UCL", drawEuroGroups([...q.b1League1, ...p1.map((t) => tieWinner(t)!)], 4));
    addEuroGroups(s, "UEFA", drawEuroGroups([...p1.map(loser), ...p2T.map((t) => tieWinner(t)!)], 4));
    addEuroGroups(s, "ITOTO", drawEuroGroups([...p2T.map(loser), ...q.b3Recopa], 4));
    changed = true;
  }
  if (!has("UCL", "QF") && done("UCL", "G") && done("UEFA", "G") && done("ITOTO", "G")) {
    const uclG = euroGroupTables(s, "UCL"), uefaG = euroGroupTables(s, "UEFA"), itotoG = euroGroupTables(s, "ITOTO"), G = ["A", "B", "C", "D"];
    if (G.every((k) => uclG[k]?.length === 4 && uefaG[k]?.length === 4 && itotoG[k]?.length === 4)) {
      const sortR = (a: Row, b: Row) => b.pts - a.pts || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp;
      const ucl1 = G.map((k) => uclG[k]!.at(0)!).sort(sortR), ucl2 = G.map((k) => uclG[k]!.at(1)!).sort(sortR);
      const uefa1 = G.map((k) => uefaG[k]!.at(0)!).sort(sortR), ucl3 = G.map((k) => uclG[k]!.at(2)!).sort(sortR);
      const itoto1 = G.map((k) => itotoG[k]!.at(0)!).sort(sortR), uefa2 = G.map((k) => uefaG[k]!.at(1)!).sort(sortR);
      for (let i = 0; i < 4; i++) {
        addTie2("UCL", "QF", ucl2[3 - i]!.team, ucl1[i]!.team, 18, 20, ucl1[i]!.team);
        addTie2("UEFA", "QF", ucl3[3 - i]!.team, uefa1[i]!.team, 18, 20, uefa1[i]!.team);
        addTie2("ITOTO", "QF", uefa2[3 - i]!.team, itoto1[i]!.team, 18, 20, itoto1[i]!.team);
      }
      changed = true;
    }
  }
  for (const comp of ["UCL", "UEFA", "ITOTO"] as const) {
    if (!has(comp, "SF") && tiesDone(comp, "QF")) {
      const w = tiesOf(s.fixtures, comp as Fixture["comp"], "QF").map((t) => tieWinner(t)!);
      addTie2(comp, "SF", w.at(3)!, w.at(0)!, 22, 24, w.at(0)!);
      addTie2(comp, "SF", w.at(2)!, w.at(1)!, 22, 24, w.at(1)!);
      changed = true;
    }
    if (!has(comp, "F") && tiesDone(comp, "SF")) {
      const w = tiesOf(s.fixtures, comp as Fixture["comp"], "SF").map((t) => tieWinner(t)!);
      s.fixtures.push({ id: `${comp}|F|${w.at(0)!}|${w.at(1)!}|26`, date: 26, comp: comp as Fixture["comp"], stage: "F", home: w.at(0)!, away: w.at(1)!, tie: `${comp}|F`, leg: 0, neutral: true });
      changed = true;
    }
  }
  return changed;
}

export function advanceForeignYear(s: State) {
  const fw = ensureForeignWorld(s);
  const seasonPts: Record<string, number> = Object.fromEntries(INITIAL_UEFA_RANKING.map((c) => [c, 0]));
  const weight: Record<string, number> = { UCL: 2.0, UEFA: 1.4, ITOTO: 1.0 };
  for (const f of s.fixtures) {
    const comp = f.comp as string;
    if (!weight[comp] || !f.played) continue;
    const ch = foreignCountryOf(f.home), ca = foreignCountryOf(f.away);
    if (ch && seasonPts[ch] != null) seasonPts[ch]! += ((f.hg ?? 0) > (f.ag ?? 0) ? 2 : f.hg === f.ag ? 1 : 0) * weight[comp]!;
    if (ca && seasonPts[ca] != null) seasonPts[ca]! += ((f.ag ?? 0) > (f.hg ?? 0) ? 2 : f.hg === f.ag ? 1 : 0) * weight[comp]!;
  }
  fw.uefaHistory = [...fw.uefaHistory.slice(-4), seasonPts];
  const totals: Record<string, number> = Object.fromEntries(INITIAL_UEFA_RANKING.map((c) => [c, 0]));
  for (const yr of fw.uefaHistory) for (const [c, pts] of Object.entries(yr)) totals[c] = (totals[c] ?? 0) + pts;
  fw.uefaRanking = [...INITIAL_UEFA_RANKING].sort((a, b) => (totals[b] ?? 0) - (totals[a] ?? 0) || INITIAL_UEFA_RANKING.indexOf(a) - INITIAL_UEFA_RANKING.indexOf(b));
  for (const spec of ALL_FOREIGN_LEAGUES) {
    const st = fw.leagues[spec.code]!;
    const tblA = foreignLeagueTable(s, spec.code).map((r) => r.team), tblB = (st.tableB ?? []).map((r) => r.team);
    if (tblA.length === 16 && tblB.length === 16) {
      st.divA = [...tblA.slice(0, 14), ...tblB.slice(0, 2)];
      st.divB = [...tblA.slice(-2), ...tblB.slice(2)];
      delete st.tableA; delete st.leagueChamp; delete st.leagueVice; delete st.cupChamp; delete st.recopaChamp; delete st.tableB;
    }
  }
}
