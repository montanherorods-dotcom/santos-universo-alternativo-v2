import { REGIONAL_UF_ORDER, stateOf } from "./data";
import { roundRobin, shuffle, table, tieWinner, tiesOf, type Fixture, type Row, type State } from "./engine";
import { computeSerieDTeams } from "./estaduais";

export const SD_GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H"];
export const SD_G2_GROUPS = ["1", "2", "3", "4"];

/** Ordena clubes brasileiros por proximidade geográfica (REGIONAL_UF_ORDER) para formar grupos regionalizados. */
export function sortTeamsByRegion(teams: string[]): string[] {
  const rank = new Map<string, number>(REGIONAL_UF_ORDER.map((uf, i) => [uf, i]));
  return [...teams].sort((a, b) => (rank.get(stateOf(a)) ?? 99) - (rank.get(stateOf(b)) ?? 99) || a.localeCompare(b, "pt-BR"));
}

/** Divide lista regionalizada em N grupos contíguos (ex: 32 -> 4 grupos de 8 na Série C; 128 -> 8 grupos de 16 na Série D). */
export function buildRegionalGroups(teams: string[], numGroups: number): string[][] {
  const sorted = sortTeamsByRegion(teams);
  const size = Math.floor(sorted.length / numGroups);
  const groups: string[][] = [];
  for (let i = 0; i < numGroups; i++) {
    groups.push(sorted.slice(i * size, (i + 1) * size));
  }
  return groups;
}

const baseKey = (t: string) => t.replace(/-[A-Z]{2}$/, "").trim().toLowerCase();

export function generateSerieDFixtures(s: State) {
  const nextSA = s.participants.sa;
  const nextSB = s.participants.sb;
  const nextSC = [...s.participants.scReleg, ...s.participants.scReps.map((r) => r.team)];
  const blockedKeys = new Set([...nextSA, ...nextSB, ...nextSC].map(baseKey));
  const seenKeys = new Set<string>();
  const teams: string[] = [];
  const pushUnique = (t: string) => {
    const k = baseKey(t);
    if (!k || blockedKeys.has(k) || seenKeys.has(k) || teams.length >= 128) return;
    seenKeys.add(k);
    teams.push(t);
  };
  for (const t of computeSerieDTeams(s, nextSA, nextSB, nextSC)) pushUnique(t);
  if (teams.length < 128) {
    for (const t of Object.values(s.participants.stateLeagues ?? {}).flat()) pushUnique(t);
  }
  (s.participants as typeof s.participants & { sd?: string[] }).sd = teams;
  if (teams.length < 16) return;

  const groups = buildRegionalGroups(teams, 8);
  groups.forEach((g, gi) => {
    const label = SD_GROUPS[gi] ?? String(gi + 1);
    const rounds = roundRobin(shuffle(g));
    rounds.forEach((r, ri) => {
      const date = 28 + ri; // Datas 28 a 42 (15 datas)
      r.forEach(([home, away]) => {
        s.fixtures.push({
          id: `SD|G|${home}|${away}|${date}`,
          date,
          comp: "SD" as Fixture["comp"],
          stage: "G",
          group: label,
          round: ri + 1,
          home,
          away,
        });
      });
    });
  });
}

export function serieDTables(s: State, stage: "G" | "G2" = "G"): Record<string, Row[]> {
  const fx = s.fixtures.filter((f) => (f.comp as string) === "SD" && f.stage === stage);
  const out: Record<string, Row[]> = {};
  const labels = stage === "G" ? SD_GROUPS : SD_G2_GROUPS;
  for (const g of labels) {
    const gf = fx.filter((f) => f.group === g);
    if (!gf.length) continue;
    const teams = [...new Set(gf.flatMap((f) => [f.home, f.away]))];
    out[g] = table(teams, gf);
  }
  return out;
}
export function advanceSerieDFixtures(s: State): boolean {
  let changed = false;
  const has = (st: string) => s.fixtures.some((f) => (f.comp as string) === "SD" && f.stage === st);
  const done = (st: string) => {
    const g = s.fixtures.filter((f) => (f.comp as string) === "SD" && f.stage === st);
    return g.length > 0 && g.every((f) => f.played);
  };

  const scKeys = new Set([...s.participants.scReleg, ...s.participants.scReps.map((r) => r.team)].map(baseKey));
  const sdG1 = s.fixtures.filter((f) => (f.comp as string) === "SD" && f.stage === "G");
  const hasScLeak = sdG1.some((f) => scKeys.has(baseKey(f.home)) || scKeys.has(baseKey(f.away)));
  if (s.season >= 2008 && s.revealed >= 27 && (!has("G") || (hasScLeak && s.revealed <= 29))) {
    s.fixtures = s.fixtures.filter((f) => (f.comp as string) !== "SD");
    delete (s.participants as typeof s.participants & { sd?: string[] }).sd;
    generateSerieDFixtures(s);
    if (s.revealed >= 28) {
      for (const f of s.fixtures) {
        if ((f.comp as string) === "SD" && f.date <= s.revealed && !f.played) {
          f.hg = Math.floor(Math.random() * 3); f.ag = Math.floor(Math.random() * 2); f.played = true;
        }
      }
    }
    if (has("G")) changed = true;
  }
  const addTieSD = (stage: string, a: string, b: string, d1: number, d2: number, seed?: string) => {
    const tie = `SD|${stage}|${a}|${b}`;
    s.fixtures.push({ id: `SD|${stage}|${a}|${b}|${d1}`, date: d1, comp: "SD" as Fixture["comp"], stage, home: a, away: b, tie, leg: 1, ...(seed ? { seed } : {}) });
    s.fixtures.push({ id: `SD|${stage}|${b}|${a}|${d2}`, date: d2, comp: "SD" as Fixture["comp"], stage, home: b, away: a, tie, leg: 2, ...(seed ? { seed } : {}) });
  };

  // 2ª Fase: 4 grupos de 4 regionalizados (Datas 43 a 48 = 6 datas)
  if (!has("G2") && done("G")) {
    const tbls = serieDTables(s, "G");
    const qualifiers: string[] = [];
    for (const g of SD_GROUPS) {
      const rows = tbls[g] ?? [];
      if (rows[0]) qualifiers.push(rows[0].team);
      if (rows[1]) qualifiers.push(rows[1].team);
    }
    const g2Groups = buildRegionalGroups(qualifiers, 4);
    g2Groups.forEach((grp, gi) => {
      const label = SD_G2_GROUPS[gi]!;
      const rr = roundRobin(shuffle(grp));
      const ret = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
      [...rr, ...ret].forEach((r, ri) => {
        const date = 43 + ri; // Datas 43 a 48
        r.forEach(([home, away]) => {
          s.fixtures.push({ id: `SD|G2|${home}|${away}|${date}`, date, comp: "SD" as Fixture["comp"], stage: "G2", group: label, round: ri + 1, home, away });
        });
      });
    });
    changed = true;
  }

  // Semifinais (1ºs colocados) + Seletiva Série D (2ºs x 3ºs colocados) em paralelo nas Datas 49 e 50
  if (!has("SF") && done("G2")) {
    const tbls = serieDTables(s, "G2");
    const firsts = SD_G2_GROUPS.map((g) => tbls[g]?.[0]).filter((r): r is Row => Boolean(r));
    const seconds = SD_G2_GROUPS.map((g) => tbls[g]?.[1]).filter((r): r is Row => Boolean(r));
    const thirds = SD_G2_GROUPS.map((g) => tbls[g]?.[2]).filter((r): r is Row => Boolean(r));
    const sortCampaign = (a: Row, b: Row) => b.pts - a.pts || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp;

    if (firsts.length === 4) {
      const ranked = [...firsts].sort(sortCampaign);
      addTieSD("SF", ranked[3]!.team, ranked[0]!.team, 49, 50, ranked[0]!.team);
      addTieSD("SF", ranked[2]!.team, ranked[1]!.team, 49, 50, ranked[1]!.team);
      changed = true;
    }
    if (seconds.length === 4 && thirds.length === 4) {
      const sRanked = [...seconds].sort(sortCampaign);
      const tRanked = [...thirds].sort(sortCampaign);
      for (let i = 0; i < 4; i++) {
        const best = sRanked[i]!.team;
        const opp = tRanked[3 - i]!.team;
        addTieSD("SEL", opp, best, 49, 50, best);
      }
      changed = true;
    }
  }

  // Final da Série D (Datas 51 e 52)
  if (!has("F") && has("SF")) {
    const sfTies = tiesOf(s.fixtures, "SD" as Fixture["comp"], "SF");
    if (sfTies.length === 2 && sfTies.every((t) => tieWinner(t) !== null)) {
      const w1 = tieWinner(sfTies[0]!)!;
      const w2 = tieWinner(sfTies[1]!)!;
      addTieSD("F", w2, w1, 51, 52, w1);
      changed = true;
    }
  }

  return changed;
}

export function serieDPromoted(s: State): string[] {
  const tbls = serieDTables(s, "G2");
  const direct = SD_G2_GROUPS.map((g) => tbls[g]?.[0]?.team).filter((t): t is string => Boolean(t));
  const selTies = tiesOf(s.fixtures, "SD" as Fixture["comp"], "SEL");
  const fromSel = selTies.map((t) => tieWinner(t)).filter((t): t is string => Boolean(t));
  return [...new Set([...direct, ...fromSel])].slice(0, 8);
}

export function serieDChampion(s: State): string | null {
  const f = tiesOf(s.fixtures, "SD" as Fixture["comp"], "F")[0];
  return f ? tieWinner(f) : null;
}
