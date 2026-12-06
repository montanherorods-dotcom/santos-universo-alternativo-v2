import { describe, expect, it, vi } from "vitest";
import { SANTOS } from "@/sim/data";
import { initialState, newSeason, normalizeSumula, playerSeasonStats, reportGroup, SECTORS, simFixture, sortedReportPlayers, suggestedOpponentScore, toggleReportPlayer, validSumula, type Fixture, type Player, type Sumula } from "@/sim/engine";

const player = (id: string, number = 1): Player => ({ id, number, name: id, paralelo: "", birthYear: 1978, country: "BRA", sector: "G", cmPos: "GK", career: [] });
const players = Array.from({ length: 20 }, (_, i) => player(String(i), i + 1));
const report = (): Sumula => ({ starters: players.slice(0, 11).map((p) => p.id), bank: players.slice(11, 18).map((p) => p.id), subs: ["11", "12", "13"], goals: {}, yellows: [], reds: [] });
const fixture = (home = SANTOS, away = "Ponte Preta"): Fixture => ({ id: "match", home, away, date: 1, comp: "PAU", stage: "L" });

describe("regras da súmula", () => {
  it("exige exatamente 11 titulares", () => {
    expect(validSumula(report(), 0, 0)).toBe(true);
    expect(validSumula({ ...report(), starters: ["0"] }, 0, 0)).toBe(false);
    const full = report();
    expect(toggleReportPlayer(full, players, "starters", "19")).toEqual(full);
  });
  it("limita banco a sete atletas", () => {
    const full = report();
    expect(full.bank).toHaveLength(7);
    expect(toggleReportPlayer(full, players, "bank", "18")).toEqual(full);
    expect(validSumula({ ...full, bank: [...(full.bank ?? []), "18"] }, 0, 0)).toBe(false);
  });
  it("limita entradas a três e exige estar no banco", () => {
    const full = report();
    expect(toggleReportPlayer(full, players, "subs", "14")).toEqual(full);
    expect(toggleReportPlayer({ ...full, subs: [] }, players, "subs", "19").subs).toEqual([]);
    expect(validSumula({ ...full, subs: ["11", "12", "13", "14"] }, 0, 0)).toBe(false);
  });
  it("contabiliza apenas titulares e três reservas usados na temporada e competição", () => {
    const s = initialState(); s.players = players; s.fixtures = [fixture(), { ...fixture(), id: "other", comp: "SA" }];
    s.sumulas = { match: report(), other: report() };
    expect(playerSeasonStats(s)["0"]?.j).toBe(2);
    expect(playerSeasonStats(s)["11"]?.j).toBe(2);
    expect(playerSeasonStats(s)["14"]).toBeUndefined();
    expect(playerSeasonStats(s, "PAU")["11"]?.j).toBe(1);
    expect(Object.values(playerSeasonStats(s)).reduce((sum, p) => sum + p.j, 0)).toBe(28);
  });
  it("carreira não soma partidas dos reservas não usados", () => {
    const s = initialState(); s.players = players; s.sumulas = { match: report() };
    const next = newSeason(s, { paulistaUp: ["X", "Y"], scReps: s.participants.scReps, europe: "Real Madrid" });
    expect(next.players.find((p) => p.id === "11")?.career[0]?.j).toBe(1);
    expect(next.players.find((p) => p.id === "14")?.career[0]?.j).toBe(0);
  });
  it("gols e cartões pertencem apenas a quem jogou, removendo eventos ao desmarcar entrada", () => {
    const sm = normalizeSumula({ ...report(), goals: { "0": 1, "11": 2, "14": 3 }, yellows: ["11", "14"], reds: ["0", "14"] });
    expect(sm.goals).toEqual({ "0": 1, "11": 2 });
    expect(sm.yellows).toEqual(["11"]); expect(sm.reds).toEqual(["0"]);
    const removed = toggleReportPlayer(sm, players, "subs", "11");
    expect(removed.goals["11"]).toBeUndefined(); expect(removed.yellows).toEqual([]);
  });
  it("ordena os sete grupos na hierarquia solicitada", () => {
    const ps = [player("starter"), player("entered"), player("bench"), player("free"), { ...player("suspended"), status: "suspended" as const }, { ...player("injured"), status: "injured" as const }, { ...player("away"), status: "unavailable" as const }];
    const sm: Sumula = { starters: ["starter"], bank: ["entered", "bench"], subs: ["entered"], goals: {}, yellows: [], reds: [] };
    expect(sortedReportPlayers([...ps].reverse(), sm).map((p) => reportGroup(p, sm))).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(toggleReportPlayer(sm, ps, "bank", "injured")).toEqual(sm);
  });
  it("ordena cada grupo por G LD Z LE V MC M A e camisa crescente", () => {
    const ps = SECTORS.flatMap((sector) => [ { ...player(`${sector}2`, 2), sector }, { ...player(`${sector}1`, 1), sector }]);
    expect(sortedReportPlayers(ps.reverse(), { starters: [], subs: [], goals: {}, yellows: [], reds: [] }).map((p) => p.id)).toEqual(SECTORS.flatMap((sector) => [`${sector}1`, `${sector}2`]));
  });
  it("sugere o mesmo placar adversário do motor híbrido em casa e fora, sem liberar jogo", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.5);
    try {
      for (const f of [fixture(), fixture("Ponte Preta", SANTOS)]) {
        const s = initialState(); const simulated = { ...f }; simFixture(s, simulated);
        expect(suggestedOpponentScore(s, f)).toBe(f.home === SANTOS ? simulated.ag : simulated.hg);
        expect(f.played).toBeUndefined(); expect(s.revealed).toBe(0);
        expect(suggestedOpponentScore(s, { ...f, hg: 4, ag: 5 })).toBe(f.home === SANTOS ? 5 : 4);
      }
    } finally { random.mockRestore(); }
  });
  it("preserva JSON antigo e novo sem perder as partidas dos reservas usados", () => {
    const legacy: Sumula = { starters: ["0"], subs: ["11"], goals: { "11": 1 }, yellows: [], reds: [] };
    expect(normalizeSumula(legacy).bank).toEqual(["11"]);
    const s = initialState(); s.sumulas = { old: legacy, new: report() };
    const restored = JSON.parse(JSON.stringify(s)) as typeof s;
    expect(playerSeasonStats(restored)["11"]?.j).toBe(2);
    expect(restored.sumulas["new"]?.bank).toHaveLength(7);
  });
});
describe("lesões e afastamentos", () => {
  it("desconta uma data por avanço do calendário e libera ao zerar", async () => {
    const { initialState, generateSeason, revealNext, setPlayerStatus } = await import("@/sim/engine");
    const s = initialState(); generateSeason(s);
    const inj = player("inj"), away = player("away");
    setPlayerStatus(inj, "injured", 3); setPlayerStatus(away, "unavailable", 1);
    s.players = [inj, away];
    revealNext(s);
    expect(s.players[0]!).toMatchObject({ status: "injured", statusDates: 2 });
    expect(s.players[1]!.status).toBe("available");
    revealNext(s); revealNext(s);
    expect(s.players[0]!.status).toBe("available");
    expect(s.players[0]!.statusDates).toBeUndefined();
  });
  it("bloqueia a escalação enquanto houver datas restantes", async () => {
    const { setPlayerStatus } = await import("@/sim/engine");
    const p = player("x"); setPlayerStatus(p, "injured", 2);
    const empty: Sumula = { starters: [], bank: [], subs: [], goals: {}, yellows: [], reds: [] };
    expect(toggleReportPlayer(empty, [p], "starters", "x").starters).toEqual([]);
    expect(toggleReportPlayer(empty, [p], "bank", "x").bank).toEqual([]);
  });
  it("mantém o status sem contagem de backups antigos", async () => {
    const { tickPlayerStatuses } = await import("@/sim/engine");
    const p = { ...player("old"), status: "injured" as const };
    tickPlayerStatuses([p]);
    expect(p.status).toBe("injured");
  });
  it("lesão com 0 datas futuras libera imediatamente após a partida atual", async () => {
    const { setPlayerStatus, removePlayerFromSumula } = await import("@/sim/engine");
    const sm = removePlayerFromSumula(report(), "0");
    expect(sm.starters).not.toContain("0");
    const p = player("0");
    setPlayerStatus(p, "injured", 0);
    expect(p.status).toBe("available");
    expect(p.statusDates).toBeUndefined();
  });
  it("desconta datas futuras inclusive em data preliminar em que o Santos folga", async () => {
    const { generateSeason, revealNext, santosFixture, setPlayerStatus } = await import("@/sim/engine");
    const s = initialState(); generateSeason(s);
    const p = player("p1");
    s.players = [p];
    // Data 1 (Santos joga Paulista) -> após Data 1, registra 2 datas futuras fora
    revealNext(s);
    setPlayerStatus(p, "injured", 2);
    // Data 2 é Preliminar (Santos folga)
    expect(santosFixture(s, 2)).toBeUndefined();
    revealNext(s);
    expect(p).toMatchObject({ status: "injured", statusDates: 1 });
    // Data 3 -> após avançar Data 3, atleta é liberado
    revealNext(s);
    expect(p.status).toBe("available");
    expect(p.statusDates).toBeUndefined();
  });
});

describe("suspensões progressivas isoladas por competição", () => {
  it("acumula 3 CA ou 1 CV isoladamente por competição e aplica pena progressiva (+1 jogo)", async () => {
    const { syncDiscipline, playerStatusLabel, reportGroup, toggleReportPlayer, setScore } = await import("@/sim/engine");
    const s = initialState();
    s.players = players;
    s.fixtures = [
      { id: "pau1", date: 1, comp: "PAU", stage: "L", home: SANTOS, away: "Corinthians", played: true, hg: 1, ag: 0 },
      { id: "lib1", date: 2, comp: "LIB", stage: "G", home: SANTOS, away: "River Plate", played: true, hg: 2, ag: 1 },
      { id: "pau2", date: 3, comp: "PAU", stage: "L", home: "Palmeiras", away: SANTOS, played: true, hg: 0, ag: 0 },
      { id: "pau3", date: 5, comp: "PAU", stage: "L", home: SANTOS, away: "São Paulo", played: true, hg: 1, ag: 1 },
    ];
    const base = report();
    s.sumulas = {
      pau1: { ...base, yellows: ["0"] },
      lib1: { ...base, yellows: ["0"] },
      pau2: { ...base, yellows: ["0"] },
      pau3: { ...base, yellows: ["0"] },
    };
    syncDiscipline(s);
    const p0 = s.players.find((x) => x.id === "0")!;
    // 3 CA no Paulista -> suspenso 1 jogo apenas no Paulista; Libertadores segue com 1 CA e sem suspensão
    expect(p0.discipline?.PAU).toEqual({ yellows: 3, suspensions: 1, banGames: 1 });
    expect(p0.discipline?.LIB).toEqual({ yellows: 1, suspensions: 0, banGames: 0 });
    expect(playerStatusLabel(p0, "PAU")).toBe("Suspenso - 1 jogo");
    expect(playerStatusLabel(p0, "LIB")).toBeNull();
    expect(reportGroup(p0, { starters: [], bank: [], subs: [], goals: {}, yellows: [], reds: [] }, "PAU")).toBe(4);
    expect(reportGroup(p0, { starters: [], bank: [], subs: [], goals: {}, yellows: [], reds: [] }, "LIB")).toBe(3);
    expect(toggleReportPlayer({ starters: [], bank: [], subs: [], goals: {}, yellows: [], reds: [] }, s.players, "starters", "0", "PAU").starters).toEqual([]);
    expect(toggleReportPlayer({ starters: [], bank: [], subs: [], goals: {}, yellows: [], reds: [] }, s.players, "starters", "0", "LIB").starters).toEqual(["0"]);

    // Cumpre 1 jogo de suspensão no Paulista (não joga pau4) -> zera amarelos, mantém 1 reincidência
    s.fixtures.push({ id: "pau4", date: 7, comp: "PAU", stage: "L", home: SANTOS, away: "Guarani" });
    s.sumulas["pau4"] = { ...base, starters: players.slice(1, 12).map((x) => x.id), subs: ["12", "13", "14"], yellows: [] };
    setScore(s, "pau4", 2, 0);
    expect(p0.discipline?.PAU).toEqual({ yellows: 0, suspensions: 1, banGames: 0 });

    // 2ª suspensão por CV direto no Paulista -> 2 jogos
    s.fixtures.push({ id: "pau5", date: 9, comp: "PAU", stage: "L", home: SANTOS, away: "Portuguesa" });
    s.sumulas["pau5"] = { ...base, reds: ["0"] };
    setScore(s, "pau5", 1, 1);
    expect(p0.discipline?.PAU).toEqual({ yellows: 0, suspensions: 2, banGames: 2 });
    expect(playerStatusLabel(p0, "PAU")).toBe("Suspenso - 2 jogos");
  });
});
