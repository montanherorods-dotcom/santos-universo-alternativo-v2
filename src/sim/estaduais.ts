import { STATE_LEAGUES_2000, STATE_NAMES, STATE_PROMO_POOLS, stateOf, type StateRep } from "./data";
import { roundRobin, shuffle, table, tieWinner, tiesOf, type Fixture, type Participants, type Row, type State } from "./engine";

export const ALL_OTHER_UFS = Object.keys(STATE_LEAGUES_2000);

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

function estDate(round: number): number {
  return round < 15 ? 2 * round - 1 : 30;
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
