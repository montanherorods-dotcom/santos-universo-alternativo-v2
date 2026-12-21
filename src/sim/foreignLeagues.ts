function drawEuroGroups(teams: string[], n = 4): string[][] {
  const size = Math.floor(teams.length / n);
  for (let t = 0; t < 1500; t++) {
    const s = shuffle(teams);
    const g: string[][] = Array.from({ length: n }, () => []);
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
    [...rr, ...ret].forEach((r, ri) => {
      const d = EURO_GROUP_DATES[ri]!;
      r.forEach(([home, away]) => {
        s.fixtures.push({ id: `${comp}|G|${home}|${away}|${d}`, date: d, comp: comp as Fixture["comp"], stage: "G", group: labels[gi]!, round: ri + 1, home, away });
      });
    });
  });
}

export function generateForeignSeason(s: State) {
  const fw = ensureForeignWorld(s);
  for (const spec of ALL_FOREIGN_LEAGUES) {
    const st = fw.leagues[spec.code]!;
    delete st.tableA;
    delete st.tableB;
    delete st.leagueChamp;
    delete st.leagueVice;
    delete st.cupChamp;
    delete st.recopaChamp;
    if (spec.detailed) {
      const rr = roundRobin(shuffle(st.divA));
      const ret = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
      [...rr, ...ret].forEach((r, ri) => {
        const d = FOREIGN_LEAGUE_DATES[ri]!;
        r.forEach(([home, away]) => {
          s.fixtures.push({ id: `FL_${spec.code}|L|${home}|${away}|${d}`, date: d, comp: `FL_${spec.code}` as Fixture["comp"], stage: "L", group: spec.code, round: ri + 1, home, away });
        });
      });
      const cupTeams = [...st.divA, ...st.divB];
      for (let i = 0; i < 16; i++) {
        const better = cupTeams[i]!;
        const worse = cupTeams[31 - i]!;
        const tie = `FC_${spec.code}|F1|${worse}|${better}`;
        s.fixtures.push({ id: `${tie}|30`, date: 30, comp: `FC_${spec.code}` as Fixture["comp"], stage: "F1", group: spec.code, home: worse, away: better, tie, leg: 1, seed: better });
        s.fixtures.push({ id: `${tie}|34`, date: 34, comp: `FC_${spec.code}` as Fixture["comp"], stage: "F1", group: spec.code, home: better, away: worse, tie, leg: 2, seed: better });
      }
    }
  }

  const q = pickUefaQualifiers(fw);
  const b1Cups = shuffle(q.b1Cup);
  q.b2League1.forEach((t2, i) => {
    const t1 = b1Cups[i]!;
    const [h, a] = Math.random() < 0.5 ? [t2, t1] : [t1, t2];
    s.fixtures.push({ id: `UCL|PRE|${h}|${a}|4`, date: 4, comp: "UCL" as Fixture["comp"], stage: "PRE", home: h, away: a, tie: `UCL|PRE|${h}|${a}`, leg: 0 });
  });
  const b2Cups = shuffle(q.b2Cup);
  q.b1League2.forEach((t1, i) => {
    const t2 = b2Cups[i]!;
    const [h, a] = Math.random() < 0.5 ? [t1, t2] : [t2, t1];
    s.fixtures.push({ id: `UEFA|PRE|${h}|${a}|4`, date: 4, comp: "UEFA" as Fixture["comp"], stage: "PRE", home: h, away: a, tie: `UEFA|PRE|${h}|${a}`, leg: 0 });
  });
}

export function foreignLeagueTable(s: State, code: string): Row[] {
  const fw = ensureForeignWorld(s);
  const st = fw.leagues[code];
  const spec = FOREIGN_LEAGUE_MAP[code];
  if (!st || !spec) return [];
  if (spec.detailed) {
    const fx = s.fixtures.filter((f) => (f.comp as string) === `FL_${code}` && f.stage === "L");
    return table(st.divA, fx);
  }
  if (st.tableA && st.tableA.length > 0) return st.tableA;
  return st.divA.map((team) => ({ team, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 }));
}

export function euroGroupTables(s: State, comp: "UCL" | "UEFA" | "ITOTO"): Record<string, Row[]> {
  const fx = s.fixtures.filter((f) => (f.comp as string) === comp && f.stage === "G");
  const out: Record<string, Row[]> = {};
  for (const g of ["A", "B", "C", "D"]) {
    const gf = fx.filter((f) => f.group === g);
    if (!gf.length) continue;
    const teams = [...new Set(gf.flatMap((f) => [f.home, f.away]))];
    out[g] = table(teams, gf);
  }
  return out;
}

export function uclChampion(s: State): string | null {
  const f = tiesOf(s.fixtures, "UCL" as Fixture["comp"], "F")[0];
  return f ? tieWinner(f) : null;
}
export function advanceForeignLeagues(s: State): boolean {
  let changed = false;
  if (s.season < 2008) return false;
  const fw = ensureForeignWorld(s);

  if (!s.fixtures.some((f) => (f.comp as string) === "FL_ARG")) {
    generateForeignSeason(s);
    changed = true;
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
      const cupComp = `FC_${spec.code}`;
      const cupStages = ["F1", "R16", "QF", "SF", "F"];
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
        st.leagueChamp = tbl.at(0)!.team;
        st.leagueVice = tbl.at(1)!.team;
        st.cupChamp = tieWinner(tiesOf(s.fixtures, cupComp as Fixture["comp"], "F").at(0)!)!;
        const opp = st.cupChamp === st.leagueChamp ? st.leagueVice : st.cupChamp;
        s.fixtures.push({ id: `FR_${spec.code}|F|${st.leagueChamp}|${opp}|53`, date: 53, comp: `FR_${spec.code}` as Fixture["comp"], stage: "F", home: st.leagueChamp, away: opp, tie: `FR_${spec.code}|F`, leg: 0, neutral: true });
        changed = true;
      }
      if (tiesDone(`FR_${spec.code}`, "F") && !st.recopaChamp) {
        st.recopaChamp = tieWinner(tiesOf(s.fixtures, `FR_${spec.code}` as Fixture["comp"], "F").at(0)!)!;
      }
      if (s.revealed >= 51 && !st.tableB) {
        st.tableB = simWeightedLeague(s, st.divB);
        changed = true;
      }
    } else if (s.revealed >= 51 && !st.tableA) {
      const tblA = simWeightedLeague(s, st.divA);
      st.tableA = tblA;
      st.tableB = simWeightedLeague(s, st.divB);
      st.leagueChamp = tblA.at(0)!.team;
      st.leagueVice = tblA.at(1)!.team;
      const cupPool = [...st.divA, ...st.divB.slice(0, 8)];
      const cupWinner = shuffle(cupPool).sort((a, b) => getRating(s, b) - getRating(s, a) + (Math.random() - 0.5) * 18).at(0)!;
      st.cupChamp = cupWinner;
      const recOpp = cupWinner === st.leagueChamp ? st.leagueVice : cupWinner;
      st.recopaChamp = simQuickSingle(s, st.leagueChamp, recOpp);
      changed = true;
    }
  }

  if (!has("UCL", "G") && tiesDone("UCL", "PRE") && tiesDone("UEFA", "PRE")) {
    const q = pickUefaQualifiers(fw);
    const pre1Ties = tiesOf(s.fixtures, "UCL" as Fixture["comp"], "PRE");
    const pre1W = pre1Ties.map((t) => tieWinner(t)!);
    const pre1L = pre1Ties.map((t) => { const w = tieWinner(t)!; return t.at(0)!.home === w ? t.at(0)!.away : t.at(0)!.home; });
    const pre2Ties = tiesOf(s.fixtures, "UEFA" as Fixture["comp"], "PRE");
    const pre2W = pre2Ties.map((t) => tieWinner(t)!);
    const pre2L = pre2Ties.map((t) => { const w = tieWinner(t)!; return t.at(0)!.home === w ? t.at(0)!.away : t.at(0)!.home; });
    addEuroGroups(s, "UCL", drawEuroGroups([...q.b1League1, ...pre1W], 4));
    addEuroGroups(s, "UEFA", drawEuroGroups([...pre1L, ...pre2W], 4));
    addEuroGroups(s, "ITOTO", drawEuroGroups([...pre2L, ...q.b3Recopa], 4));
    changed = true;
  }

  if (!has("UCL", "QF") && done("UCL", "G") && done("UEFA", "G") && done("ITOTO", "G")) {
    const uclG = euroGroupTables(s, "UCL"), uefaG = euroGroupTables(s, "UEFA"), itotoG = euroGroupTables(s, "ITOTO");
    const G = ["A", "B", "C", "D"];
    if (G.every((k) => uclG[k]?.length === 4 && uefaG[k]?.length === 4 && itotoG[k]?.length === 4)) {
      const sortR = (a: Row, b: Row) => b.pts - a.pts || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp;
      const ucl1 = G.map((k) => uclG[k]!.at(0)!).sort(sortR);
      const ucl2 = G.map((k) => uclG[k]!.at(1)!).sort(sortR);
      for (let i = 0; i < 4; i++) addTie2("UCL", "QF", ucl2[3 - i]!.team, ucl1[i]!.team, 18, 20, ucl1[i]!.team);

      const uefa1 = G.map((k) => uefaG[k]!.at(0)!).sort(sortR);
      const ucl3 = G.map((k) => uclG[k]!.at(2)!).sort(sortR);
      for (let i = 0; i < 4; i++) addTie2("UEFA", "QF", ucl3[3 - i]!.team, uefa1[i]!.team, 18, 20, uefa1[i]!.team);

      const itoto1 = G.map((k) => itotoG[k]!.at(0)!).sort(sortR);
      const uefa2 = G.map((k) => uefaG[k]!.at(1)!).sort(sortR);
      for (let i = 0; i < 4; i++) addTie2("ITOTO", "QF", uefa2[3 - i]!.team, itoto1[i]!.team, 18, 20, itoto1[i]!.team);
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
    const tblA = foreignLeagueTable(s, spec.code).map((r) => r.team);
    const tblB = (st.tableB ?? []).map((r) => r.team);
    if (tblA.length === 16 && tblB.length === 16) {
      const rel = tblA.slice(-2);
      const up = tblB.slice(0, 2);
      st.divA = [...tblA.slice(0, 14), ...up];
      st.divB = [...rel, ...tblB.slice(2)];
      delete st.tableA; delete st.leagueChamp; delete st.leagueVice; delete st.cupChamp; delete st.recopaChamp; delete st.tableB;
    }
  }
}
function drawEuroGroups(teams: string[], n = 4): string[][] {
  const size = Math.floor(teams.length / n);
  for (let t = 0; t < 1500; t++) {
    const s = shuffle(teams);
    const g: string[][] = Array.from({ length: n }, () => []);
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
    [...rr, ...ret].forEach((r, ri) => {
      const d = EURO_GROUP_DATES[ri]!;
      r.forEach(([home, away]) => {
        s.fixtures.push({ id: `${comp}|G|${home}|${away}|${d}`, date: d, comp: comp as Fixture["comp"], stage: "G", group: labels[gi]!, round: ri + 1, home, away });
      });
    });
  });
}

export function generateForeignSeason(s: State) {
  const fw = ensureForeignWorld(s);
  for (const spec of ALL_FOREIGN_LEAGUES) {
    const st = fw.leagues[spec.code]!;
    st.tableB = simWeightedLeague(s, st.divB);
    if (spec.detailed) {
      const rr = roundRobin(shuffle(st.divA));
      const ret = [...rr].reverse().map((r) => r.map(([h, a]) => [a, h] as [string, string]));
      [...rr, ...ret].forEach((r, ri) => {
        const d = FOREIGN_LEAGUE_DATES[ri]!;
        r.forEach(([home, away]) => {
          s.fixtures.push({ id: `FL_${spec.code}|L|${home}|${away}|${d}`, date: d, comp: `FL_${spec.code}` as Fixture["comp"], stage: "L", group: spec.code, round: ri + 1, home, away });
        });
      });
      const cupTeams = [...st.divA, ...st.divB];
      for (let i = 0; i < 16; i++) {
        const better = cupTeams[i]!;
        const worse = cupTeams[31 - i]!;
        const tie = `FC_${spec.code}|F1|${worse}|${better}`;
        s.fixtures.push({ id: `${tie}|30`, date: 30, comp: `FC_${spec.code}` as Fixture["comp"], stage: "F1", group: spec.code, home: worse, away: better, tie, leg: 1, seed: better });
        s.fixtures.push({ id: `${tie}|34`, date: 34, comp: `FC_${spec.code}` as Fixture["comp"], stage: "F1", group: spec.code, home: better, away: worse, tie, leg: 2, seed: better });
      }
    } else {
      const tblA = simWeightedLeague(s, st.divA);
      st.leagueChamp = tblA[0]!.team;
      st.leagueVice = tblA[1]!.team;
      const cupPool = [...st.divA, ...st.divB.slice(0, 8)];
      const cupWinner = shuffle(cupPool).sort((a, b) => getRating(s, b) - getRating(s, a) + (Math.random() - 0.5) * 18)[0]!;
      st.cupChamp = cupWinner;
      const recOpp = cupWinner === st.leagueChamp ? st.leagueVice : cupWinner;
      st.recopaChamp = simQuickSingle(s, st.leagueChamp, recOpp);
    }
  }

  // Preliminares Europeias no Dia 4 (jogo único sorteado)
  const q = pickUefaQualifiers(fw);
  const b1Cups = shuffle(q.b1Cup);
  q.b2League1.forEach((t2, i) => {
    const t1 = b1Cups[i]!;
    const [h, a] = Math.random() < 0.5 ? [t2, t1] : [t1, t2];
    s.fixtures.push({ id: `UCL|PRE|${h}|${a}|4`, date: 4, comp: "UCL" as Fixture["comp"], stage: "PRE", home: h, away: a, tie: `UCL|PRE|${h}|${a}`, leg: 0 });
  });
  const b2Cups = shuffle(q.b2Cup);
  q.b1League2.forEach((t1, i) => {
    const t2 = b2Cups[i]!;
    const [h, a] = Math.random() < 0.5 ? [t1, t2] : [t2, t1];
    s.fixtures.push({ id: `UEFA|PRE|${h}|${a}|4`, date: 4, comp: "UEFA" as Fixture["comp"], stage: "PRE", home: h, away: a, tie: `UEFA|PRE|${h}|${a}`, leg: 0 });
  });
}
export function foreignLeagueTable(s: State, code: string): Row[] {
  const fw = ensureForeignWorld(s);
  const st = fw.leagues[code];
  if (!st) return [];
  const fx = s.fixtures.filter((f) => (f.comp as string) === `FL_${code}` && f.stage === "L");
  if (fx.length > 0) return table(st.divA, fx);
  return st.divA.map((team, i) => ({ team, j: 30, v: Math.max(2, 22 - i), e: 5, d: Math.min(23, i + 3), gp: Math.max(18, 62 - i * 2), gc: 22 + i * 2, pts: Math.max(11, 71 - i * 3) }));
}

export function euroGroupTables(s: State, comp: "UCL" | "UEFA" | "ITOTO"): Record<string, Row[]> {
  const fx = s.fixtures.filter((f) => (f.comp as string) === comp && f.stage === "G");
  const out: Record<string, Row[]> = {};
  for (const g of ["A", "B", "C", "D"]) {
    const gf = fx.filter((f) => f.group === g);
    if (!gf.length) continue;
    const teams = [...new Set(gf.flatMap((f) => [f.home, f.away]))];
    out[g] = table(teams, gf);
  }
  return out;
}

export function uclChampion(s: State): string | null {
  const f = tiesOf(s.fixtures, "UCL" as Fixture["comp"], "F")[0];
  return f ? tieWinner(f) : null;
}

export function advanceForeignLeagues(s: State): boolean {
  let changed = false;
  const fw = ensureForeignWorld(s);
  const has = (c: string, st: string) => s.fixtures.some((f) => (f.comp as string) === c && f.stage === st);
  const done = (c: string, st: string) => { const g = s.fixtures.filter((f) => (f.comp as string) === c && f.stage === st); return g.length > 0 && g.every((f) => f.played); };
  const tiesDone = (c: string, st: string) => { const t = tiesOf(s.fixtures, c as Fixture["comp"], st); return t.length > 0 && t.every((x) => tieWinner(x) !== null); };
  const addTie2 = (c: string, st: string, a: string, b: string, d1: number, d2: number, seed?: string) => {
    const tie = `${c}|${st}|${a}|${b}`;
    s.fixtures.push({ id: `${tie}|${d1}`, date: d1, comp: c as Fixture["comp"], stage: st, home: a, away: b, tie, leg: 1, ...(seed ? { seed } : {}) });
    s.fixtures.push({ id: `${tie}|${d2}`, date: d2, comp: c as Fixture["comp"], stage: st, home: b, away: a, tie, leg: 2, ...(seed ? { seed } : {}) });
  };

  // 1) Copas Nacionais e Recopas dos 9 países detalhados
  for (const spec of ALL_FOREIGN_LEAGUES.filter((x) => x.detailed)) {
    const cupComp = `FC_${spec.code}`;
    const st = fw.leagues[spec.code]!;
    const cupStages = ["F1", "R16", "QF", "SF", "F"];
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
      st.leagueChamp = tbl[0]!.team;
      st.leagueVice = tbl[1]!.team;
      st.cupChamp = tieWinner(tiesOf(s.fixtures, cupComp as Fixture["comp"], "F")[0]!)!;
      const opp = st.cupChamp === st.leagueChamp ? st.leagueVice : st.cupChamp;
      s.fixtures.push({ id: `FR_${spec.code}|F|${st.leagueChamp}|${opp}|53`, date: 53, comp: `FR_${spec.code}` as Fixture["comp"], stage: "F", home: st.leagueChamp, away: opp, tie: `FR_${spec.code}|F`, leg: 0, neutral: true });
      changed = true;
    }
    if (tiesDone(`FR_${spec.code}`, "F") && !st.recopaChamp) {
      st.recopaChamp = tieWinner(tiesOf(s.fixtures, `FR_${spec.code}` as Fixture["comp"], "F")[0]!)!;
    }
  }

  // 2) Grupos das 3 Copas Europeias após Preliminares I e II (Dia 4 -> Dias 6 a 16)
  if (!has("UCL", "G") && tiesDone("UCL", "PRE") && tiesDone("UEFA", "PRE")) {
    const q = pickUefaQualifiers(fw);
    const pre1Ties = tiesOf(s.fixtures, "UCL" as Fixture["comp"], "PRE");
    const pre1W = pre1Ties.map((t) => tieWinner(t)!);
    const pre1L = pre1Ties.map((t) => { const w = tieWinner(t)!; return t[0]!.home === w ? t[0]!.away : t[0]!.home; });
    const pre2Ties = tiesOf(s.fixtures, "UEFA" as Fixture["comp"], "PRE");
    const pre2W = pre2Ties.map((t) => tieWinner(t)!);
    const pre2L = pre2Ties.map((t) => { const w = tieWinner(t)!; return t[0]!.home === w ? t[0]!.away : t[0]!.home; });
    addEuroGroups(s, "UCL", drawEuroGroups([...q.b1League1, ...pre1W], 4));
    addEuroGroups(s, "UEFA", drawEuroGroups([...pre1L, ...pre2W], 4));
    addEuroGroups(s, "ITOTO", drawEuroGroups([...pre2L, ...q.b3Recopa], 4));
    changed = true;
  }

  // 3) Quartas de Final Europeias (Dias 18 e 20) com repescagem e mando da volta para os líderes de grupo
  if (!has("UCL", "QF") && done("UCL", "G") && done("UEFA", "G") && done("ITOTO", "G")) {
    const uclG = euroGroupTables(s, "UCL"), uefaG = euroGroupTables(s, "UEFA"), itotoG = euroGroupTables(s, "ITOTO");
    const G = ["A", "B", "C", "D"];
    if (G.every((k) => uclG[k]?.length === 4 && uefaG[k]?.length === 4 && itotoG[k]?.length === 4)) {
      const sortR = (a: Row, b: Row) => b.pts - a.pts || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp;
      // Copa dos Campeões QF: 1ºs (mando volta) x 2ºs
      const ucl1 = G.map((k) => uclG[k]![0]!).sort(sortR);
      const ucl2 = G.map((k) => uclG[k]![1]!).sort(sortR);
      for (let i = 0; i < 4; i++) addTie2("UCL", "QF", ucl2[3 - i]!.team, ucl1[i]!.team, 18, 20, ucl1[i]!.team);

      // Copa da UEFA QF: 1ºs UEFA (mando volta) x 3ºs Copa dos Campeões
      const uefa1 = G.map((k) => uefaG[k]![0]!).sort(sortR);
      const ucl3 = G.map((k) => uclG[k]![2]!).sort(sortR);
      for (let i = 0; i < 4; i++) addTie2("UEFA", "QF", ucl3[3 - i]!.team, uefa1[i]!.team, 18, 20, uefa1[i]!.team);

      // Taça Intertoto QF: 1ºs Intertoto (mando volta) x 2ºs Copa da UEFA
      const itoto1 = G.map((k) => itotoG[k]![0]!).sort(sortR);
      const uefa2 = G.map((k) => uefaG[k]![1]!).sort(sortR);
      for (let i = 0; i < 4; i++) addTie2("ITOTO", "QF", uefa2[3 - i]!.team, itoto1[i]!.team, 18, 20, itoto1[i]!.team);
      changed = true;
    }
  }

  // 4) Semifinais (Dias 22 e 24) e Finais Neutras (Dia 26)
  for (const comp of ["UCL", "UEFA", "ITOTO"] as const) {
    if (!has(comp, "SF") && tiesDone(comp, "QF")) {
      const w = tiesOf(s.fixtures, comp as Fixture["comp"], "QF").map((t) => tieWinner(t)!);
      addTie2(comp, "SF", w[3]!, w[0]!, 22, 24, w[0]!);
      addTie2(comp, "SF", w[2]!, w[1]!, 22, 24, w[1]!);
      changed = true;
    }
    if (!has(comp, "F") && tiesDone(comp, "SF")) {
      const w = tiesOf(s.fixtures, comp as Fixture["comp"], "SF").map((t) => tieWinner(t)!);
      s.fixtures.push({ id: `${comp}|F|${w[0]!}|${w[1]!}|26`, date: 26, comp: comp as Fixture["comp"], stage: "F", home: w[0]!, away: w[1]!, tie: `${comp}|F`, leg: 0, neutral: true });
      changed = true;
    }
  }

  return changed;
}

/** Atualiza o Coeficiente UEFA (janela de 5 anos) e promove 2 / rebaixa 2 nos 35 países na virada de ano. */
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
    const tblA = foreignLeagueTable(s, spec.code).map((r) => r.team);
    const tblB = (st.tableB ?? []).map((r) => r.team);
    if (tblA.length === 16 && tblB.length === 16) {
      const rel = tblA.slice(-2);
      const up = tblB.slice(0, 2);
      st.divA = [...tblA.slice(0, 14), ...up];
      st.divB = [...rel, ...tblB.slice(2)];
      delete st.leagueChamp; delete st.leagueVice; delete st.cupChamp; delete st.recopaChamp; delete st.tableB;
    }
  }
}
