import { generateSeason, initialState, normalizeState, simulateRound, type State } from "./engine";
import { ensureForeignWorld, generateForeignSeason } from "./foreignLeagues";
import { defaultForeignRating, ALL_FOREIGN_LEAGUES } from "./foreignData";
import { ensureHistoricalGoals } from "./historicalGoals";
import { ensureWorldDb } from "./worldDb";
import { generateStateFixtures } from "./estaduais";

const RATINGS_2000: Record<string, number> = {
  // 1) Clubes com Gols Históricos 70s — Calibrados pela campanha real de 1970 (Robertão 1970: 1º ao 17º)
  "Fluminense": 91,         // Campeão Robertão 1970 (mesmo na Série B em 2000, mantém sua força de 1970!)
  "Palmeiras": 89,          // Vice-campeão Robertão 1970
  "Atlético Mineiro": 88,   // 3º Robertão 1970
  "Cruzeiro": 87,           // 4º Robertão 1970
  "Corinthians": 85,        // 5º Robertão 1970
  "São Paulo": 84,          // 6º Robertão 1970
  "Grêmio": 83,             // 7º Robertão 1970
  "Internacional": 83,      // 8º Robertão 1970
  "Santos": 82,             // 9º Robertão 1970
  "Botafogo": 80,           // 11º Robertão 1970
  "Flamengo": 80,           // 12º Robertão 1970
  "Santa Cruz": 79,         // 13º Robertão 1970
  "Vasco": 78,              // 14º Robertão 1970
  "Ponte Preta": 77,        // 15º Robertão 1970
  "Atlético Paranaense": 76,// 17º Robertão 1970

  // 2) Clubes dos 21 históricos que NÃO jogaram o Robertão 1970 (calibrados pelo desempenho de 1970)
  "Coritiba": 75,
  "Portuguesa": 74,
  "Guarani": 74,
  "Sport": 73,
  "Vitória": 73,
  "Goiás": 72,

  // 3) Demais clubes da Série B 2000 (desempenho de 2000)
  "Bahia": 71, "Paraná": 71, "São Caetano": 71, "Juventude": 70,
  "América Mineiro": 70, "Gama": 69, "Ceará": 68, "Botafogo-SP": 67,
  "Vila Nova": 67, "Avaí": 66, "Remo": 66, "Joinville": 65,
  "Londrina": 65, "XV de Piracicaba": 64, "CRB": 64, "Bragantino": 64,
  "ABC": 63, "Sampaio Corrêa": 63, "São Raimundo-AM": 63,

  // 4) Série C 2000 (desempenho de 2000 — escada lógica abaixo da Série B)
  "Náutico": 60, "Criciúma": 60, "Paysandu": 60, "Figueirense": 59,
  "Fortaleza": 59, "Caxias": 58, "América-RN": 58, "União São João": 57,
  "Tuna Luso": 56, "Villa Nova-MG": 56, "Juventus-SP": 56, "GE Brasil": 55,
  "Bangu": 55, "CSA": 55, "Anapolina": 55, "Americano": 54,
  "Sergipe": 54, "Desportiva Ferroviária": 54, "Moto Club": 53, "Botafogo-PB": 53,
  "Atlético Goianiense": 53, "Rio Negro-AM": 52, "Serra": 52, "Potiguar": 51,
  "Ypiranga-AP": 51, "Rio Branco-PR": 51, "Goiânia": 51, "Itabaiana": 51,
  "Juventude-MT": 50, "Picos": 49, "Castanhal": 49, "Unibol Pernambuco": 47,
};

/** Retorna o estado completo e calibrado da temporada 2000, preservando atletas Ogol e Gols Históricos. */
export function buildSeason2000State(current: State): State {
  const preservedWorld = structuredClone(ensureWorldDb(current));
  const preservedHist = structuredClone(ensureHistoricalGoals(current));
  preservedHist.usedKeys = {};

  const base = initialState();
  base.season = 2000;
  base.started = true;
  base.revealed = 0;
  base.fixtures = [];
  base.history = [];
  base.champions = {};
  base.sumulas = {};

  // Aplica forças calibradas de 2000 (Brasil + Exterior)
  base.ratings = { ...RATINGS_2000 };
  for (const spec of ALL_FOREIGN_LEAGUES) {
    for (const c of [...spec.divA, ...spec.divB]) {
      base.ratings[c] = defaultForeignRating(c);
    }
  }

  // Série A 2000 (20 clubes)
  base.participants.sa = [
    "Corinthians", "Atlético Mineiro", "Vitória", "São Paulo", "Cruzeiro",
    "Vasco", "Ponte Preta", "Guarani", "Atlético Paranaense", "Palmeiras",
    "Santos", "Flamengo", "Coritiba", "Botafogo", "Internacional",
    "Grêmio", "Portuguesa", "Sport", "Goiás", "Santa Cruz",
  ];

  // Série B 2000 (20 clubes — Juventude na B, fora da Libertadores)
  base.participants.sb = [
    "Gama", "Paraná", "Juventude", "Botafogo-SP", "Bahia",
    "Vila Nova", "São Caetano", "América Mineiro", "Ceará", "Avaí",
    "XV de Piracicaba", "Londrina", "CRB", "Bragantino", "Remo",
    "ABC", "Joinville", "Sampaio Corrêa", "Fluminense", "São Raimundo-AM",
  ];

  // Série C 2000 (32 clubes)
  const sc2000 = [
    "União São João", "Criciúma", "Paysandu", "América-RN", "Tuna Luso",
    "Desportiva Ferroviária", "Náutico", "Serra", "Caxias", "Figueirense",
    "Americano", "Sergipe", "Potiguar", "Villa Nova-MG", "Rio Negro-AM",
    "Botafogo-PB", "Moto Club", "Juventus-SP", "GE Brasil", "Ypiranga-AP",
    "Rio Branco-PR", "Atlético Goianiense", "Picos", "Bangu", "Fortaleza",
    "Juventude-MT", "CSA", "Anapolina", "Goiânia", "Itabaiana",
    "Castanhal", "Unibol Pernambuco",
  ];
  base.participants.scReleg = sc2000.slice(0, 4);
  base.participants.scReps = sc2000.slice(4).map((team) => ({ uf: "BR", team }));

  // Copas Continentais 2000 (Juventude fora da Libertadores pois caiu para a B)
  base.participants.lib = ["Corinthians", "Palmeiras", "Atlético Mineiro", "Flamengo"];
  base.participants.mer = ["Vitória", "São Paulo"];
  base.participants.merPre = [];

  // Ranking Técnico Oficial 2000 (72 clubes únicos, sem duplicatas)
  const rank2000 = [...base.participants.sa, ...base.participants.sb, ...sc2000];
  (base as State & { technicalRank?: string[] }).technicalRank = rank2000;

  // Paulista A1 2000 (16 clubes)
  base.participants.pau = [
    "Corinthians", "São Paulo", "Ponte Preta", "Guarani", "Palmeiras",
    "Santos", "Portuguesa", "Botafogo-SP", "São Caetano", "XV de Piracicaba",
    "Bragantino", "União São João", "Juventus-SP", "União Barbarense", "Rio Branco-SP",
    "Mogi Mirim",
  ];

  // Principais Estaduais A1 de 2000
  base.participants.stateLeagues = {
    ...(base.participants.stateLeagues ?? {}),
    SP: [...base.participants.pau],
    RJ: ["Vasco", "Flamengo", "Botafogo", "Fluminense", "Americano", "Bangu", "Madureira", "Friburguense", "Olaria", "Itaperuna", "América-RJ", "Serrano-RJ"],
    MG: ["Atlético Mineiro", "Cruzeiro", "América Mineiro", "Villa Nova-MG", "Ipatinga", "Rio Branco de Andradas", "URT", "Democrata-GV", "Uberlândia", "Caldense", "Mamoré", "Guarani-MG"],
    RS: ["Internacional", "Grêmio", "Juventude", "Caxias", "GE Brasil", "15 de Novembro", "Esportivo", "Santa Cruz-RS"],
    PR: ["Atlético Paranaense", "Coritiba", "Paraná", "Londrina"],
  };

  // Segundas Divisões Estaduais (SP 2, SP 3, RJ 2, MG 2, RS 2) de 2000
  const extP = base.participants as typeof base.participants & {
    stateSecondLeagues?: Record<string, string[]>;
    paulistaA3?: string[];
  };
  extP.stateSecondLeagues = {
    SP: ["Inter de Limeira", "Matonense", "Portuguesa Santista", "Araçatuba", "Ituano", "São José", "América-SP", "Paulista", "Santo André", "Mirassol", "Francana", "Comercial", "Sãocarlense", "Paraguaçuense", "Rio Preto", "Oeste"],
    RJ: ["Macaé", "Nova Iguaçu", "CFZ-RJ", "Cabofriense", "Portuguesa-RJ", "Barreira", "Bonsucesso", "Ceres", "Goytacaz", "Volta Redonda", "Campo Grande-RJ", "São Cristóvão", "Mesquita", "Cosmos-RJ", "Duque Caxiense", "Internacional-RJ"],
    MG: ["Ipiranga", "Valeriodoce", "Esportiva Guaxupé", "Tupi", "Ateneu", "Nacional Uberaba", "Fabril", "Uberaba", "Social", "Ituiutaba", "Alfenense", "Atl. Três Corações", "CA Patrocinense", "América de Alfenas", "Nacional Atl. Muriaé", "Paraisense"],
    RS: ["Passo Fundo", "São José-RS", "Veranópolis", "Guarani V. Aires", "Rio Grande", "Santo Ângelo", "Pelotas", "São Luiz", "Inter SM", "Avenida", "Novo Hamburgo", "São Paulo-RS", "Guarany de Bagé", "Palmeirense", "Bagé", "Taquariense"],
  };
  extP.paulistaA3 = [
    "Noroeste", "EC Corinthians", "Jaboticabal", "Bandeirante", "Nacional-SP",
    "Taubaté", "Ferroviária", "União Mogi", "Inter de Bebedouro", "São Bento",
    "Garça", "Atlético Sorocaba", "XV de Jaú", "Olímpia", "Taquaritinga",
    "Grêmio Mauaense",
  ];

  // Força padrão para os demais clubes estaduais não listados acima (42 a 48)
  for (const list of [
    ...Object.values(base.participants.stateLeagues),
    ...Object.values(extP.stateSecondLeagues),
    extP.paulistaA3,
  ]) {
    list.forEach((team, idx) => {
      if (base.ratings[team] == null) base.ratings[team] = Math.max(38, 49 - Math.floor(idx / 2));
    });
  }

  (base as State & { worldDb?: unknown }).worldDb = preservedWorld;
  (base as State & { histGoalsDb?: unknown }).histGoalsDb = preservedHist;

  const normalized = normalizeState(base);
  (normalized as State & { technicalRank?: string[] }).technicalRank = rank2000;

  // Gera todas as competições da temporada 2000 (Paulista, Estaduais, Série C, Libertadores, Mercosul)
  generateSeason(normalized);

  // Substitui a Copa do Brasil pelos 64 clubes diretos (sem Preliminar), excluindo Libertadores/Mercosul + Castanhal e Unibol Pernambuco
  normalized.fixtures = normalized.fixtures.filter((f) => f.comp !== "CDB");
  const contOut = new Set([...normalized.participants.lib, ...normalized.participants.mer, ...normalized.participants.merPre]);
  const excludedSC = new Set(["Castanhal", "Unibol Pernambuco"]);
  const cdb64 = [
    ...normalized.participants.sa.filter((t) => !contOut.has(t)),
    ...normalized.participants.sb.filter((t) => !contOut.has(t)),
    ...sc2000.filter((t) => !contOut.has(t) && !excludedSC.has(t)),
  ].slice(0, 64);

  const cdbRanked = [...cdb64].sort((a, b) => rank2000.indexOf(a) - rank2000.indexOf(b));
  for (let i = 0; i < 32; i++) {
    const better = cdbRanked[i]!;
    const worse = cdbRanked[63 - i]!;
    const tie = `CDB|F1|${worse}|${better}`;
    normalized.fixtures.push({ id: `${tie}|4`, date: 4, comp: "CDB", stage: "F1", home: worse, away: better, tie, leg: 1, seed: better });
    normalized.fixtures.push({ id: `${tie}|6`, date: 6, comp: "CDB", stage: "F1", home: better, away: worse, tie, leg: 2, seed: better });
  }

  ensureForeignWorld(normalized);
  if (!normalized.fixtures.some((f) => (f.comp as string) === "FL_ARG")) {
    generateForeignSeason(normalized);
  }
  simulateRound(normalized, 1);

  return normalized;
}
