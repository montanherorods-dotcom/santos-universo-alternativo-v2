import { buildExactStateStructure } from "./worldDb";
import {
  PAULISTA_C_2008, REGIONAL_UF_ORDER, STATE_LEAGUES_2000, STATE_NAMES,
  STATE_PROMO_POOLS, STATE_RELEGATION_SPOTS, STATE_SECOND_DIVISIONS_2008, stateOf, type StateRep,
} from "./data";
import { roundRobin, shuffle, table, tieWinner, tiesOf, type Fixture, type Participants, type Row, type State } from "./engine";

export const ALL_OTHER_UFS = Object.keys(STATE_LEAGUES_2000).filter((uf) => uf !== "SP");
export const ALL_27_UFS = ["SP", ...ALL_OTHER_UFS];

/** Nomenclatura estadual oficial sem conflito com Brasileirão: A1, A2 (27 estados) e A3 (SP). */
export const STATE_COMP_TITLES: Record<string, string> = {
  SP: "Paulista", RJ: "Carioca", MG: "Mineiro", RS: "Gaúcho", PR: "Paranaense",
  BA: "Baiano", PE: "Pernambucano", GO: "Goiano", SC: "Catarinense", CE: "Cearense",
  PA: "Paraense", AL: "Alagoano", RN: "Potiguar", MA: "Maranhense", DF: "Brasiliense",
  ES: "Capixaba", PB: "Paraibano", PI: "Piauiense", SE: "Sergipano", MT: "Mato-Grossense",
  MS: "Sul-Mato-Grossense", AM: "Amazonense", AC: "Acreano", AP: "Amapaense",
  RO: "Rondoniense", RR: "Roraimense", TO: "Tocantinense",
};

export function stateDivisionLabel(uf: string, div: "A1" | "A2" | "A3"): string {
  return `${STATE_COMP_TITLES[uf] ?? STATE_NAMES[uf] ?? uf} ${div}`;
}

export const EST_S1_DATES = Array.of(1, 2, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27);
export function estDate(round: number): number {
  return EST_S1_DATES[Math.max(0, Math.min(14, round - 1))] ?? 27;
}

export function activeSerieAUfs(sa: string[]): Set<string> {
  const ufs = new Set<string>();
  for (const t of sa) {
    const uf = stateOf(t);
    if (uf !== "SP" && STATE_LEAGUES_2000[uf]) ufs.add(uf);
  }
  return ufs;
}

export function ensureStateLeagues(p: Participants): Record<string, string[]> {
  const base = p.stateLeagues ?? {};
  const out: Record<string, string[]> = {};
  const nationalByUf: Record<string, string[]> = {};
  for (const t of [...p.sa, ...p.sb, ...p.scReleg, ...p.scReps.map((r) => r.team)]) {
    const uf = stateOf(t);
    if (uf === "SP") continue;
    (nationalByUf[uf] ??= []).push(t);
  }
  for (const uf of ALL_OTHER_UFS) {
    const size = uf === "RJ" || uf === "MG" ? 12 : 8;
    const list: string[] = [];
    const seen = new Set<string>();
    const add = (t: string) => {
      const clean = t.trim();
      if (clean && !seen.has(clean) && list.length < size) {
        seen.add(clean);
        list.push(clean);
      }
    };
    for (const t of nationalByUf[uf] ?? []) add(t);
    for (const t of base[uf] ?? []) add(t);
    for (const t of STATE_LEAGUES_2000[uf] ?? []) add(t);
    for (const t of STATE_PROMO_POOLS[uf] ?? []) add(t);
    out[uf] = list;
  }
  return out;
}

export function ensureStateSecondDivisions(p: Participants): Record<string, string[]> {
  const custom = (p as Participants & { stateSecondLeagues?: Record<string, string[]> }).stateSecondLeagues ?? {};
  const out: Record<string, string[]> = {};
  for (const uf of ALL_27_UFS) {
    if (custom[uf]?.length === 16) { out[uf] = [...custom[uf]!]; continue; }
    const norm = (x: string) => x.replace(/-[A-Z]{2}$/, "").trim().toLowerCase();
    const topList = uf === "SP" ? p.pau : (p.stateLeagues?.[uf] ?? STATE_LEAGUES_2000[uf] ?? []);
    const topSet = new Set(topList);
    const topNorm = new Set(topList.map(norm));
    const list: string[] = [];
    const listNorm = new Set<string>();
    const add = (t: string) => {
      const clean = t.trim();
      const k = norm(clean);
      if (clean && !topSet.has(clean) && !topNorm.has(k) && !list.includes(clean) && !listNorm.has(k) && list.length < 16) {
        list.push(clean);
        listNorm.add(k);
      }
    };
    for (const t of custom[uf] ?? []) add(t);
    for (const t of STATE_SECOND_DIVISIONS_2008[uf] ?? []) add(t);
    for (const t of STATE_LEAGUES_2000[uf] ?? []) add(t);
    for (const t of STATE_PROMO_POOLS[uf] ?? []) add(t);
    if (uf === "MG") {
      for (const t of ["Poços de Caldas-MG", "Passense-MG", "Patrocinense-MG"]) add(t);
    }
    out[uf] = list;
  }
  return out;
}

export function ensurePaulistaA3(p: Participants): string[] {
  const custom = (p as Participants & { paulistaA3?: string[] }).paulistaA3 ?? [];
  const blocked = new Set([...p.pau, ...ensureStateSecondDivisions(p).SP]);
  const out: string[] = [];
  for (const t of [...custom, ...PAULISTA_C_2008]) {
    const clean = t.trim();
    if (clean && !blocked.has(clean) && !out.includes(clean) && out.length < 16) out.push(clean);
  }
  return out;
}
function generateWeightedTable(s: State, teams: string[]): Row[] {
  const rows = new Map<string, Row>(teams.map((t) => [t, { team: t, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }]));
  const rr = roundRobin(shuffle(teams));
  const rounds = [...rr, ...[...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]))];
  for (const r of rounds) {
    for (const [h, a] of r) {
      const rh = s.ratings[h] ?? 55;
      const ra = s.ratings[a] ?? 55;
      const diff = (rh - ra) / 22;
      const lh = 1.2 * Math.exp(diff * 0.6) + 0.3;
      const la = 1.0 * Math.exp(-diff * 0.6);
      const poisson = (l: number) => {
        const L = Math.exp(-l);
        let k = 0, p = 1;
        do { k++; p *= Math.random(); } while (p > L);
        return k - 1;
      };
      const hg = poisson(lh);
      const ag = poisson(la);
      const hr = rows.get(h)!;
      const ar = rows.get(a)!;
      hr.j++; ar.j++; hr.gp += hg; hr.gc += ag; ar.gp += ag; ar.gc += hg;
      if (hg > ag) { hr.v++; hr.pts += 3; ar.d++; }
      else if (ag > hg) { ar.v++; ar.pts += 3; hr.d++; }
      else { hr.e++; ar.e++; hr.pts++; ar.pts++; }
    }
  }
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.v - x.v || (y.gp - y.gc) - (x.gp - x.gc) || y.gp - x.gp || x.team.localeCompare(y.team));
}

export function generateStateFixtures(s: State) {
  const audited = buildExactStateStructure(s);
  const leagues = Object.fromEntries(Object.entries(audited).map(([uf, v]) => [uf, v.a1]));
  s.participants.stateLeagues = leagues;
  const extP = s.participants as typeof s.participants & { stateSecondLeagues?: Record<string, string[]>; paulistaA3?: string[] };
  extP.stateSecondLeagues = Object.fromEntries(Object.entries(audited).map(([uf, v]) => [uf, v.a2]));
  extP.paulistaA3 = [...audited.SP!.a3];
  const activeUfs = activeSerieAUfs(s.participants.sa);
  const stateTables: Record<string, Row[]> = {};

  for (const uf of ALL_OTHER_UFS) {
    const teams = leagues[uf] ?? [];
    if (teams.length < 2) continue;

    if (!activeUfs.has(uf)) {
      continue;
    }

    if (uf === "RJ") {
      const big4 = new Set(["Flamengo", "Vasco", "Fluminense", "Botafogo", "Botafogo-RJ"]);
      const bigs = shuffle(teams.filter((t) => big4.has(t)));
      const others = shuffle(teams.filter((t) => !big4.has(t)));
      const gA = [...bigs.slice(0, 2), ...others.slice(0, 4)];
      const gB = [...bigs.slice(2, 4), ...others.slice(4, 8)];
      roundRobin(gA).forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
        id: `EST|RJ_GB|${h}|${a}|${estDate(ri + 1)}`, date: estDate(ri + 1), comp: "EST", stage: "RJ_GB", group: "RJ-A", round: ri + 1, home: h, away: a,
      })));
      roundRobin(gB).forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
        id: `EST|RJ_GB|${h}|${a}|${estDate(ri + 1)}`, date: estDate(ri + 1), comp: "EST", stage: "RJ_GB", group: "RJ-B", round: ri + 1, home: h, away: a,
      })));
      for (let ri = 0; ri < 6; ri++) {
        const d = estDate(7 + ri);
        for (let i = 0; i < 6; i++) {
          const a = gA[i]!;
          const b = gB[(i + ri) % 6]!;
          const [h, aw] = (ri + i) % 2 === 0 ? [a, b] : [b, a];
          s.fixtures.push({
            id: `EST|RJ_TR|${h}|${aw}|${d}`, date: d, comp: "EST", stage: "RJ_TR", group: (ri + i) % 2 === 0 ? "RJ-A" : "RJ-B", round: ri + 1, home: h, away: aw,
          });
        }
      }
    } else if (uf === "MG") {
      roundRobin(shuffle(teams)).forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
        id: `EST|MG_L|${h}|${a}|${estDate(ri + 1)}`, date: estDate(ri + 1), comp: "EST", stage: "MG_L", group: "MG", round: ri + 1, home: h, away: a,
      })));
    } else {
      const rr = roundRobin(shuffle(teams));
      const ret = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
      [...rr, ...ret].forEach((r, ri) => r.forEach(([h, a]) => s.fixtures.push({
        id: `EST|${uf}_L|${h}|${a}|${estDate(ri + 1)}`, date: estDate(ri + 1), comp: "EST", stage: `${uf}_L`, group: uf, round: ri + 1, home: h, away: a,
      })));
    }
  }

  // Série A2 Estadual (27 estados, 16 clubes cada) + Paulista A3 (16 clubes)
    delete s.stateTables;
}
export function cariocaTables(s: State): { gbA: Row[]; gbB: Row[]; trA: Row[]; trB: Row[]; geral: Row[] } {
  const leagues = ensureStateLeagues(s.participants);
  const rj = leagues.RJ ?? [];
  const gbFx = s.fixtures.filter((f) => f.comp === "EST" && f.stage === "RJ_GB");
  const trFx = s.fixtures.filter((f) => f.comp === "EST" && f.stage === "RJ_TR");
  const gATeams = [...new Set(gbFx.filter((f) => f.group === "RJ-A").flatMap((f) => [f.home, f.away]))];
  const gBTeams = [...new Set(gbFx.filter((f) => f.group === "RJ-B").flatMap((f) => [f.home, f.away]))];
  const gbA = table(gATeams, gbFx.filter((f) => f.group === "RJ-A"));
  const gbB = table(gBTeams, gbFx.filter((f) => f.group === "RJ-B"));
  const trAll = table(rj, trFx);
  const trA = trAll.filter((r) => gATeams.includes(r.team));
  const trB = trAll.filter((r) => gBTeams.includes(r.team));
  const geral = table(rj, [...gbFx, ...trFx]);
  return { gbA, gbB, trA, trB, geral };
}

export function stateTable(s: State, uf: string): Row[] {
  if (s.stateTables?.[uf]) return s.stateTables[uf]!;
  const teams = ensureStateLeagues(s.participants)[uf] ?? [];
  if (uf === "RJ") return cariocaTables(s).geral;
  const stage = uf === "MG" ? "MG_L" : `${uf}_L`;
  return table(teams, s.fixtures.filter((f) => f.comp === "EST" && f.stage === stage));
}

export function advanceStateFixtures(s: State): boolean {
  let changed = false;
    if (s.revealed < 25 && s.stateTables) {
    delete s.stateTables;
    changed = true;
  }
  const activeUfsCheck = activeSerieAUfs(s.participants.sa);
  const missingSummaryA1 = s.stateTables && ALL_OTHER_UFS.some((uf) => !activeUfsCheck.has(uf) && !s.stateTables?.[uf]);
  if (s.revealed >= 25 && (!s.stateTables || missingSummaryA1)) {
    const firstDivs = ensureStateLeagues(s.participants);
    const secondDivs = ensureStateSecondDivisions(s.participants);
    const tables: Record<string, Row[]> = { ...(s.stateTables ?? {}) };
    for (const uf of ALL_27_UFS) {
      if (uf !== "SP" && !activeUfsCheck.has(uf) && !tables[uf]) {
        const teamsA1 = firstDivs[uf] ?? [];
        if (teamsA1.length >= 2) tables[uf] = generateWeightedTable(s, teamsA1);
      }
      const teamsA2 = secondDivs[uf] ?? [];
      if (teamsA2.length >= 2 && !tables[`${uf}_A2`]) tables[`${uf}_A2`] = generateWeightedTable(s, teamsA2);
    }
    if (!tables["SP_A3"]) tables["SP_A3"] = generateWeightedTable(s, ensurePaulistaA3(s.participants));
    s.stateTables = tables;
    changed = true;
  }

  const activeUfs = activeSerieAUfs(s.participants.sa);
  const has = (st: string) => s.fixtures.some((f) => f.comp === "EST" && f.stage === st);
  const done = (st: string) => { const g = s.fixtures.filter((f) => f.comp === "EST" && f.stage === st); return g.length > 0 && g.every((f) => f.played); };
  const addSingleEst = (st: string, uf: string, best: string, second: string, d: number) => {
    s.fixtures.push({ id: `EST|${st}|${best}|${second}|${d}`, date: d, comp: "EST", stage: st, group: uf, home: best, away: second, tie: `EST|${st}`, leg: 0 });
  };
  const addTieEst = (st: string, uf: string, best: string, second: string, d1: number, d2: number) => {
    const tie = `EST|${st}|${second}|${best}`;
    s.fixtures.push({ id: `EST|${st}|${second}|${best}|${d1}`, date: d1, comp: "EST", stage: st, group: uf, home: second, away: best, tie, leg: 1, seed: best });
    s.fixtures.push({ id: `EST|${st}|${best}|${second}|${d2}`, date: d2, comp: "EST", stage: st, group: uf, home: best, away: second, tie, leg: 2, seed: best });
  };

  if (activeUfs.has("RJ")) {
    if (!has("RJ_GB_F") && done("RJ_GB")) {
      const { gbA, gbB } = cariocaTables(s);
      const a1 = gbA[0]!, b1 = gbB[0]!;
      const [best, sec] = (a1.pts - b1.pts || a1.v - b1.v || (a1.gp - a1.gc) - (b1.gp - b1.gc) || a1.gp - b1.gp) >= 0 ? [a1.team, b1.team] : [b1.team, a1.team];
      addSingleEst("RJ_GB_F", "RJ", best, sec, estDate(6));
      changed = true;
    }
    if (!has("RJ_TR_F") && done("RJ_TR")) {
      const { trA, trB } = cariocaTables(s);
      const a1 = trA[0]!, b1 = trB[0]!;
      const [best, sec] = (a1.pts - b1.pts || a1.v - b1.v || (a1.gp - a1.gc) - (b1.gp - b1.gc) || a1.gp - b1.gp) >= 0 ? [a1.team, b1.team] : [b1.team, a1.team];
      addSingleEst("RJ_TR_F", "RJ", best, sec, estDate(13));
      changed = true;
    }
    if (!has("RJ_F") && has("RJ_GB_F") && has("RJ_TR_F")) {
      const wGB = tieWinner(tiesOf(s.fixtures, "EST", "RJ_GB_F")[0] ?? []);
      const wTR = tieWinner(tiesOf(s.fixtures, "EST", "RJ_TR_F")[0] ?? []);
      if (wGB && wTR && wGB !== wTR) {
        const geral = cariocaTables(s).geral.map((r) => r.team);
        const [best, sec] = geral.indexOf(wGB) <= geral.indexOf(wTR) ? [wGB, wTR] : [wTR, wGB];
        addTieEst("RJ_F", "RJ", best, sec, estDate(14), estDate(15));
        changed = true;
      }
    }
  }

  if (activeUfs.has("MG")) {
    if (!has("MG_SF") && done("MG_L")) {
      const t = stateTable(s, "MG").map((r) => r.team);
      addTieEst("MG_SF", "MG", t[0]!, t[3]!, estDate(12), estDate(13));
      addTieEst("MG_SF", "MG", t[1]!, t[2]!, estDate(12), estDate(13));
      changed = true;
    }
    if (!has("MG_F") && has("MG_SF")) {
      const ties = tiesOf(s.fixtures, "EST", "MG_SF");
      if (ties.length === 2 && ties.every((x) => tieWinner(x) !== null)) {
        const t = stateTable(s, "MG").map((r) => r.team);
        const w1 = tieWinner(ties[0]!)!;
        const w2 = tieWinner(ties[1]!)!;
        const [best, sec] = t.indexOf(w1) <= t.indexOf(w2) ? [w1, w2] : [w2, w1];
        addTieEst("MG_F", "MG", best, sec, estDate(14), estDate(15));
        changed = true;
      }
    }
  }

  for (const uf of ALL_OTHER_UFS) {
    if (uf === "RJ" || uf === "MG") continue;
    const stL = `${uf}_L`, stF = `${uf}_F`;
    if (activeUfs.has(uf)) {
      if (!has(stF) && done(stL)) {
        const t = stateTable(s, uf).map((r) => r.team);
        if (t.length >= 2) {
          addSingleEst(stF, uf, t[0]!, t[1]!, estDate(15));
          changed = true;
        }
      }
    } else {
      if (s.revealed < 25 && has(stF)) {
        s.fixtures = s.fixtures.filter((f) => !(f.comp === "EST" && f.stage === stF && !f.played));
        changed = true;
      } else if (s.revealed >= 25 && s.stateTables?.[uf]) {
        const t = s.stateTables[uf]!.map((r) => r.team);
        const existing = s.fixtures.find((f) => f.comp === "EST" && f.stage === stF && !f.played);
        if (t.length >= 2 && existing && (existing.home !== t[0] || existing.away !== t[1])) {
          s.fixtures = s.fixtures.filter((f) => f.id !== existing.id);
          addSingleEst(stF, uf, t[0]!, t[1]!, estDate(15));
          changed = true;
        } else if (t.length >= 2 && !has(stF)) {
          addSingleEst(stF, uf, t[0]!, t[1]!, estDate(15));
          changed = true;
        }
      }
    }
  }
  return changed;
}

export function stateChampion(s: State, uf: string): string | null {
  if (uf === "RJ") {
    const f = tiesOf(s.fixtures, "EST", "RJ_F")[0];
    if (f) return tieWinner(f);
    const wGB = tieWinner(tiesOf(s.fixtures, "EST", "RJ_GB_F")[0] ?? []);
    const wTR = tieWinner(tiesOf(s.fixtures, "EST", "RJ_TR_F")[0] ?? []);
    return wGB && wTR && wGB === wTR ? wGB : null;
  }
  const f = tiesOf(s.fixtures, "EST", `${uf}_F`)[0];
  return f ? tieWinner(f) : null;
}

export function stateRelegated(s: State, uf: string): string[] {
  const t = (uf === "SP"
    ? table(s.participants.pau, s.fixtures.filter((f) => f.comp === "PAU" && f.stage === "L"))
    : stateTable(s, uf)
  ).map((r) => r.team);
  if (t.length === 0) return [];
  const need = STATE_RELEGATION_SPOTS[uf] ?? 1;
  const protectedNational = new Set([
    ...s.participants.sa,
    ...s.participants.sb,
    ...s.participants.scReleg,
    ...s.participants.scReps.map((r) => r.team),
  ]);
  const eligible = t.filter((team) => !protectedNational.has(team));
  return (eligible.length >= need ? eligible : t).slice(-need);
}

export function suggestStatePromotions(s: State): Record<string, string[]> {
  const leagues = ensureStateLeagues(s.participants);
  const secondDivs = ensureStateSecondDivisions(s.participants);
  const out: Record<string, string[]> = {};
  for (const uf of ALL_OTHER_UFS) {
    const need = STATE_RELEGATION_SPOTS[uf] ?? 1;
    const current = new Set(leagues[uf] ?? []);
    const tblA2 = s.stateTables?.[`${uf}_A2`]?.map((r) => r.team) ?? secondDivs[uf] ?? [];
    const pool = tblA2.filter((t) => !current.has(t));
    out[uf] = pool.slice(0, need);
  }
  return out;
}

export function computeAutoSerieCReps(s: State, nextSA: string[], nextSB: string[]): StateRep[] {
  const blocked = new Set([...nextSA, ...nextSB]);
  const leagues = ensureStateLeagues(s.participants);
  return s.participants.scReps.map((r) => {
    if (r.uf === "SP") {
      const pauRank = table(s.participants.pau, s.fixtures.filter((f) => f.comp === "PAU" && f.stage === "L")).map((x) => x.team);
      const best = pauRank.find((t) => !blocked.has(t));
      return { uf: "SP", team: best ?? r.team };
    }
    const tbl = stateTable(s, r.uf).map((x) => x.team);
    const pool = tbl.length > 0 ? tbl : (leagues[r.uf] ?? []);
    const best = pool.find((t) => !blocked.has(t));
    return { uf: r.uf, team: best ?? r.team };
  });
}

export function computeSerieDTeams(s: State, nextSA: string[], nextSB: string[], nextSC: string[]): string[] {
  const national = new Set([...nextSA, ...nextSB, ...nextSC]);
  const leagues = ensureStateLeagues(s.participants);
  const out: string[] = [];
  for (const uf of REGIONAL_UF_ORDER) {
    const topTeams = uf === "SP" ? s.participants.pau : (leagues[uf] ?? []);
    const relegated = new Set(stateRelegated(s, uf));
    for (const t of topTeams) {
      if (!national.has(t) && !relegated.has(t) && !out.includes(t)) out.push(t);
    }
  }
  return out.slice(0, 128);
}

export function stateDisplayTitle(uf: string): string {
  return `${uf} · ${STATE_NAMES[uf] ?? uf}`;
}
