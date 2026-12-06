import { describe, expect, it } from "vitest";
import {
  newSeason, applySkips, buildCdbPairs, cdbTeams, dateSlots, finalRanking, generateSeason,
  initialState, LAST_DATE, needsPens, normalizeState, pauDate, revealNext, technicalRankOrder,
  tieWinner, tiesOf, type Comp,
} from "@/sim/engine";

describe("calendário", () => {
  it("Paulista R15 na Data 30 e R1 na Data 1", () => { expect(pauDate(1)).toBe(1); expect(pauDate(15)).toBe(30); });
  it("final da Copa (volta) na Data 29", () => { expect(dateSlots(29).some((x) => x.comp === "CDB" && x.label.includes("Final"))).toBe(true); });
  it("Mundial na 56 e Recopa na 57", () => { expect(dateSlots(56)[0]?.comp).toBe("MUN"); expect(dateSlots(57)[0]?.comp).toBe("REC"); });
});

describe("Copa do Brasil", () => {
  it("tem 66 clubes elegíveis em 2000 (2 confrontos preliminares)", () => { expect(cdbTeams(initialState().participants).length).toBe(66); });
  it("visitante que vence a ida por 2+ elimina a volta na 1ª fase", () => {
    const s = initialState(); generateSeason(s);
    while (!tiesOf(s.fixtures, "CDB", "F1").length) revealNext(s);
    const t = tiesOf(s.fixtures, "CDB", "F1")[0]!;
    const l1 = t.find((x) => x.leg === 1)!;
    l1.hg = 0; l1.ag = 2; l1.played = true; applySkips(s);
    expect(t.find((x) => x.leg === 2)!.skipped).toBe(true);
    expect(tieWinner(t)).toBe(l1.away);
  });
  it("cruza 1º x último pelo Ranking Técnico e melhor ranqueado decide a volta em casa em todas as fases", () => {
    const s = initialState(); generateSeason(s);
    while (!tiesOf(s.fixtures, "CDB", "F1").length) revealNext(s);
    const rank = technicalRankOrder(s);
    const idx = (team: string) => rank.indexOf(team);
    for (const st of ["F1", "F2", "F3", "QF", "SF", "F"]) {
      while (!tiesOf(s.fixtures, "CDB", st).length) revealNext(s);
      const ties = tiesOf(s.fixtures, "CDB", st);
      const alive = ties.flatMap((t) => {
        const l1 = t.find((x) => x.leg === 1)!;
        const l2 = t.find((x) => x.leg === 2)!;
        // Melhor ranqueado joga a ida fora e decide a volta em casa
        expect(idx(l1.away)).toBeLessThan(idx(l1.home));
        expect(l2.home).toBe(l1.away);
        return [l1.home, l1.away];
      });
      const expectedPairs = buildCdbPairs(s, alive);
      const actualPairs = ties.map((t) => {
        const l1 = t.find((x) => x.leg === 1)!;
        return [l1.home, l1.away] as [string, string];
      });
      expect(actualPairs).toEqual(expectedPairs);
    }
  });
  it("aplica gol fora de casa antes dos pênaltis na Copa do Brasil", () => {
    const s = initialState();
    const l1 = { id: "cdb1", date: 6, comp: "CDB" as Comp, stage: "F3", home: "Time A", away: "Time B", tie: "CDB|F3|Time A|Time B", leg: 1 as const, played: true, hg: 2, ag: 1 };
    const l2DiffAway = { id: "cdb2", date: 8, comp: "CDB" as Comp, stage: "F3", home: "Time B", away: "Time A", tie: "CDB|F3|Time A|Time B", leg: 2 as const, played: true, hg: 1, ag: 0 };
    s.fixtures = [l1, l2DiffAway];
    // Agregado 2x2; Time B marcou 1 gol fora contra 0 de Time A -> Time B avança sem pênaltis
    expect(needsPens(s, l2DiffAway, 1, 0)).toBe(false);
    expect(tieWinner([l1, l2DiffAway])).toBe("Time B");
    // Mesmo placar invertido (2x1 e 2x1 -> 3x3, 1 gol fora cada) -> exige pênaltis
    const l2SameAway = { ...l2DiffAway, hg: 2, ag: 1 };
    s.fixtures = [l1, l2SameAway];
    expect(needsPens(s, l2SameAway, 2, 1)).toBe(true);
    expect(tieWinner([{ ...l1 }, { ...l2SameAway, ph: 4, pa: 5 }])).toBe("Time A");
  });
});

describe("equilíbrio de mandos nos pontos corridos", () => {
  it("garante no máximo 2 jogos seguidos em casa/fora e total equilibrado no Paulista, Série A e Série B", () => {
    const s = initialState(); generateSeason(s);
    const check = (comp: "PAU" | "SA" | "SB", teams: string[], minHome: number, maxHome: number) => {
      const fx = s.fixtures.filter((f) => f.comp === comp && f.stage === "L");
      for (const team of teams) {
        const seq = fx
          .filter((f) => f.home === team || f.away === team)
          .sort((a, b) => (a.round ?? a.date) - (b.round ?? b.date))
          .map((f) => (f.home === team ? "H" : "A"));
        const homeCount = seq.filter((x) => x === "H").length;
        expect(homeCount).toBeGreaterThanOrEqual(minHome);
        expect(homeCount).toBeLessThanOrEqual(maxHome);
        let run = 1;
        for (let i = 1; i < seq.length; i++) {
          run = seq[i] === seq[i - 1] ? run + 1 : 1;
          expect(run).toBeLessThanOrEqual(2);
        }
      }
    };
    check("PAU", s.participants.pau, 7, 8);
    check("SA", s.participants.sa, 9, 10);
    check("SB", s.participants.sb, 9, 10);
  });
});

describe("temporada completa", () => {
  it("simula as 57 datas e define campeões", () => {
    const s = initialState(); generateSeason(s);
    // o jogo do Santos é simulado aqui apenas para o teste
    while (s.revealed < LAST_DATE) revealNext(s);
    expect(s.fixtures.some((f) => f.comp === "REC")).toBe(true);
    expect(s.fixtures.some((f) => f.comp === "MUN")).toBe(true);
    const n = newSeason(s, { paulistaUp: ["X1", "X2"], scReps: s.participants.scReps, europe: "Real Madrid" });
    expect(n.season).toBe(2001);
    expect(n.participants.sa.length).toBe(20);
    expect(n.participants.sb.length).toBe(20);
    expect(n.participants.pau.length).toBe(16);
    expect(n.participants.lib.length).toBe(16);
    expect(n.history).toHaveLength(1);
    expect(n.history[0]?.season).toBe(2000);
    expect(n.history[0]?.fixtures.length).toBeGreaterThan(0);
    expect(n.history[0]?.standings.pau.length).toBe(16);
    expect(n.history[0]?.champions.SA).toBeTruthy();
    expect(n.technicalRanking.slice(0, 20)).toEqual(finalRanking(s, "SA"));
    expect(n.technicalRanking.slice(20, 40)).toEqual(finalRanking(s, "SB"));
  });
});

describe("retrocompatibilidade de backup JSON", () => {
  it("importa backup antigo sem campos novos e preserva dados existentes", () => {
    const legacyRaw = {
      version: 1,
      season: 2000,
      started: true,
      revealed: 1,
      participants: initialState().participants,
      fixtures: [{ id: "m1", date: 1, comp: "PAU", stage: "L", home: "Santos", away: "Guarani", played: true, hg: 2, ag: 0 }],
      players: [{ id: "p1", name: "Dodô", paralelo: "Edmundo", number: 9, birthYear: 1974, country: "BRA", sector: "A", cmPos: "PL C", career: [], status: "injured" }],
      sumulas: { m1: { starters: ["p1"], subs: [], goals: { p1: 2 }, yellows: ["p1"], reds: [] } },
    };
    const migrated = normalizeState(legacyRaw);
    expect(migrated.history).toEqual([]);
    expect(migrated.archive).toEqual([]);
    expect(migrated.players[0]?.status).toBe("injured");
    expect(migrated.players[0]?.statusDates).toBeUndefined();
    expect(migrated.players[0]?.discipline?.PAU).toEqual({ yellows: 1, suspensions: 0, banGames: 0 });
    expect(migrated.sumulas["m1"]?.bank).toEqual([]);
  });

  it("rejeita backup inválido", () => {
    expect(() => normalizeState({})).toThrow();
    expect(() => normalizeState(null)).toThrow();
  });
});
