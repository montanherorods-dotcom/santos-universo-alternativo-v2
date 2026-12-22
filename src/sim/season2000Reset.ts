import { initialState, normalizeState, type State } from "./engine";
import { ensureForeignWorld, generateForeignSeason } from "./foreignLeagues";
import { ensureHistoricalGoals } from "./historicalGoals";
import { ensureWorldDb } from "./worldDb";

/** Retorna o estado limpo de 2000 com os clubes oficiais de 2000 (Séries A, B, C e Estaduais), preservando atletas/paralelos/Ogol e Gols Históricos. */
export function buildSeason2000State(current: State): State {
  const preservedWorld = structuredClone(ensureWorldDb(current));
  const preservedHist = structuredClone(ensureHistoricalGoals(current));
  preservedHist.usedKeys = {};
  const preservedRatings = { ...current.ratings };

  const base = initialState();
  base.season = 2000;
  base.started = true;
  base.revealed = 0;
  base.ratings = preservedRatings;

  // Série A 2000 (20 clubes oficiais da planilha)
  base.participants.sa = [
    "Corinthians", "Atlético Mineiro", "Vitória", "São Paulo", "Cruzeiro",
    "Vasco", "Ponte Preta", "Guarani", "Atlético Paranaense", "Palmeiras",
    "Santos", "Flamengo", "Coritiba", "Botafogo", "Internacional",
    "Grêmio", "Portuguesa", "Sport", "Goiás", "Santa Cruz",
  ];

  // Série B 2000 (20 clubes oficiais da planilha)
  base.participants.sb = [
    "Gama", "Paraná", "Juventude", "Botafogo-SP", "Bahia",
    "Vila Nova", "São Caetano", "América Mineiro", "Ceará", "Avaí",
    "XV de Piracicaba", "Londrina", "CRB", "Bragantino", "Remo",
    "ABC", "Joinville", "Sampaio Corrêa", "Fluminense", "São Raimundo-AM",
  ];

  // Série C 2000 (32 clubes oficiais da planilha)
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

  // Paulista A1 2000 (16 clubes oficiais da planilha)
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

  // Restaura o banco de atletas/paralelos/Ogol e os Gols Históricos
  (base as State & { worldDb?: unknown }).worldDb = preservedWorld;
  (base as State & { histGoalsDb?: unknown }).histGoalsDb = preservedHist;

  const normalized = normalizeState(base);
  ensureForeignWorld(normalized);
  if (!normalized.fixtures.some((f) => (f.comp as string) === "FL_ARG")) {
    generateForeignSeason(normalized);
  }
  return normalized;
}
