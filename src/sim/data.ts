// Dados base do universo alternativo (temporada 2000, base real 1999).
export const SANTOS = "Santos";

export const PAULISTA_2000 = [
  "Santos", "Corinthians", "Palmeiras", "São Paulo", "Portuguesa", "Guarani", "Ponte Preta",
  "Rio Branco-SP", "União Barbarense", "Mogi Mirim", "Inter de Limeira", "Matonense",
  "Portuguesa Santista", "Araçatuba", "América-SP", "Botafogo-SP",
];

export const SERIE_A_2000 = [
  "Corinthians", "Atlético-MG", "Vitória", "São Paulo", "Cruzeiro", "Ponte Preta", "Vasco",
  "Guarani", "Atlético-PR", "Palmeiras", "Santos", "Sport", "Coritiba", "Flamengo", "Portuguesa",
  "Internacional", "Grêmio", "Botafogo-RJ", "Goiás", "Santa Cruz",
];

export const SERIE_B_2000 = [
  "Gama", "Juventude", "Paraná", "Botafogo-SP", "Bahia", "Vila Nova-GO", "Ceará", "América-MG",
  "Criciúma", "Avaí", "Londrina", "Remo", "Paysandu", "Sampaio Corrêa", "CRB", "América-RN",
  "Joinville", "XV de Piracicaba", "Fluminense", "São Caetano",
];

export const SERIE_C_RELEG_2000 = ["Desportiva-ES", "Tuna Luso-PA", "Caxias-RS", "ABC-RN", "União São João-SP"];

export interface StateRep { uf: string; team: string }
export const STATE_REPS_2000: StateRep[] = [
  { uf: "AC", team: "Rio Branco-AC" }, { uf: "AL", team: "CSA" }, { uf: "AP", team: "Ypiranga-AP" },
  { uf: "AM", team: "Nacional-AM" }, { uf: "BA", team: "Fluminense de Feira" }, { uf: "CE", team: "Fortaleza" },
  { uf: "DF", team: "Taguatinga" }, { uf: "ES", team: "Serra" }, { uf: "GO", team: "Atlético-GO" },
  { uf: "MA", team: "Moto Club" }, { uf: "MT", team: "Mixto" }, { uf: "MS", team: "Operário-MS" },
  { uf: "MG", team: "Villa Nova-MG" }, { uf: "PA", team: "São Raimundo-PA" }, { uf: "PB", team: "Treze" },
  { uf: "PR", team: "Malutrom" }, { uf: "PE", team: "Náutico" }, { uf: "PI", team: "River-PI" },
  { uf: "RJ", team: "Americano" }, { uf: "RN", team: "Baraúnas" }, { uf: "RS", team: "Brasil de Pelotas" },
  { uf: "RO", team: "Ji-Paraná" }, { uf: "RR", team: "Baré" }, { uf: "SC", team: "Figueirense" },
  { uf: "SP", team: "Etti Jundiaí" }, { uf: "SE", team: "Sergipe" }, { uf: "TO", team: "Tocantinópolis" },
];

export const PAULISTA_A2_SUGGESTIONS = ["São Caetano", "Juventus-SP", "Etti Jundiaí", "Bragantino", "Ituano", "XV de Jaú", "Santo André", "Marília"];

export const LIB_2000 = {
  libChamp: "Palmeiras",
  merChamp: "Flamengo",
  bra: ["Corinthians", "Juventude"],
  arg: ["River Plate", "Boca Juniors"],
  fixed: ["Bolívar", "Universidad de Chile", "Atlético Nacional", "LDU", "Cerro Porteño", "Universitario", "Peñarol", "Deportivo Táchira"],
};
export const LIB_EXTRA_BY_COUNTRY: Record<string, string> = {
  PAR: "Olimpia", CHI: "Universidad Católica", COL: "Millonarios", URU: "Defensor", BOL: "The Strongest",
  ECU: "Barcelona-EQU", PER: "Sporting Cristal", VEN: "Caracas",
};
// Ano do último título continental de cada país dos 8 fixos (ajustado para reproduzir 2000: PAR e CHI).
export const TITLE_YEARS_2000: Record<string, number> = { CHI: 1991, PAR: 1990, COL: 1989, URU: 1988 };

export const MER_2000 = {
  pre: ["Oriente Petrolero", "Cobreloa", "Millonarios", "Emelec", "Sportivo Luqueño", "Sporting Cristal", "Defensor", "Estudiantes de Mérida"],
  bra: ["Atlético-MG", "Vitória"],
  arg: ["San Lorenzo", "Rosario Central"],
  fixed: ["The Strongest", "Colo-Colo", "América de Cali", "El Nacional", "Guaraní-PAR", "Alianza Lima", "Nacional-URU", "Caracas"],
};
export const ARG_POOL = ["River Plate", "Boca Juniors", "San Lorenzo", "Rosario Central", "Vélez Sarsfield", "Independiente", "Racing", "Estudiantes"];

export const CONMEBOL_OTHER_COUNTRIES = ["BOL", "CHI", "COL", "ECU", "PAR", "PER", "URU", "VEN"] as const;
export const CONMEBOL_COUNTRY_POOLS: Record<string, string[]> = {
  BOL: ["Bolívar", "The Strongest", "Oriente Petrolero", "Blooming", "Jorge Wilstermann"],
  CHI: ["Universidad de Chile", "Colo-Colo", "Cobreloa", "Universidad Católica", "Palestino"],
  COL: ["Atlético Nacional", "América de Cali", "Millonarios", "Junior", "Deportivo Cali"],
  ECU: ["LDU", "El Nacional", "Emelec", "Barcelona-EQU", "Deportivo Quito"],
  PAR: ["Cerro Porteño", "Guaraní-PAR", "Sportivo Luqueño", "Olimpia", "Libertad"],
  PER: ["Universitario", "Alianza Lima", "Sporting Cristal", "Cienciano", "Melgar"],
  URU: ["Peñarol", "Nacional-URU", "Defensor", "Danubio", "Montevideo Wanderers"],
  VEN: ["Deportivo Táchira", "Caracas", "Estudiantes de Mérida", "Mineros", "Trujillanos"],
};
export const COUNTRY_DEFAULT_RATING: Record<string, number> = {
  ARG: 73, BOL: 63, CHI: 67, COL: 68, ECU: 65, PAR: 66, PER: 64, URU: 66, VEN: 57, ESP: 82,
};

export const FOREIGN: Record<string, { c: string; r: number }> = {
  "River Plate": { c: "ARG", r: 81 }, "Boca Juniors": { c: "ARG", r: 82 }, "San Lorenzo": { c: "ARG", r: 75 },
  "Rosario Central": { c: "ARG", r: 73 }, "Vélez Sarsfield": { c: "ARG", r: 75 }, Independiente: { c: "ARG", r: 73 },
  Racing: { c: "ARG", r: 72 }, Estudiantes: { c: "ARG", r: 71 },
  "Bolívar": { c: "BOL", r: 66 }, "The Strongest": { c: "BOL", r: 63 }, "Oriente Petrolero": { c: "BOL", r: 60 },
  "Universidad de Chile": { c: "CHI", r: 70 }, "Universidad Católica": { c: "CHI", r: 69 }, "Colo-Colo": { c: "CHI", r: 70 }, Cobreloa: { c: "CHI", r: 64 },
  "Atlético Nacional": { c: "COL", r: 71 }, "América de Cali": { c: "COL", r: 71 }, Millonarios: { c: "COL", r: 66 },
  LDU: { c: "ECU", r: 66 }, "El Nacional": { c: "ECU", r: 64 }, Emelec: { c: "ECU", r: 66 }, "Barcelona-EQU": { c: "ECU", r: 67 },
  "Cerro Porteño": { c: "PAR", r: 69 }, Olimpia: { c: "PAR", r: 71 }, "Guaraní-PAR": { c: "PAR", r: 62 }, "Sportivo Luqueño": { c: "PAR", r: 58 },
  Universitario: { c: "PER", r: 66 }, "Alianza Lima": { c: "PER", r: 65 }, "Sporting Cristal": { c: "PER", r: 65 },
  "Peñarol": { c: "URU", r: 68 }, "Nacional-URU": { c: "URU", r: 69 }, Defensor: { c: "URU", r: 61 },
  "Deportivo Táchira": { c: "VEN", r: 58 }, Caracas: { c: "VEN", r: 58 }, "Estudiantes de Mérida": { c: "VEN", r: 54 },
  "Real Madrid": { c: "ESP", r: 88 },
};

const A_RATINGS: Record<string, number> = {
  Corinthians: 82, Palmeiras: 80, Vasco: 81, "São Paulo": 79, Cruzeiro: 79, Santos: 76, "Atlético-MG": 77,
  Flamengo: 76, "Grêmio": 75, Internacional: 74, "Atlético-PR": 74, Sport: 72, Coritiba: 71, Portuguesa: 72,
  Guarani: 71, "Ponte Preta": 70, "Vitória": 73, "Botafogo-RJ": 72, "Goiás": 72, "Santa Cruz": 68,
};
const B_RATINGS: Record<string, number> = { Juventude: 70, Fluminense: 68, "São Caetano": 67, "Paraná": 66, Bahia: 66, Gama: 66 };

export type RealDiv = "A" | "B" | "C" | "X";
export const REAL_DIV_2000: Record<string, RealDiv> = {};
SERIE_A_2000.forEach((t) => (REAL_DIV_2000[t] = "A"));
SERIE_B_2000.forEach((t) => (REAL_DIV_2000[t] = "B"));
[...SERIE_C_RELEG_2000, ...STATE_REPS_2000.map((r) => r.team)].forEach((t) => (REAL_DIV_2000[t] = "C"));

export function initialRatings(): Record<string, number> {
  const r: Record<string, number> = {};
  PAULISTA_2000.forEach((t) => (r[t] = 57));
  SERIE_C_RELEG_2000.forEach((t) => (r[t] = 58));
  STATE_REPS_2000.forEach((s) => (r[s.team] = 55));
  SERIE_B_2000.forEach((t) => (r[t] = B_RATINGS[t] ?? 63));
  Object.assign(r, A_RATINGS);
  Object.entries(FOREIGN).forEach(([t, v]) => (r[t] = v.r));
  return r;
}

export function countryOf(team: string): string {
  return FOREIGN[team]?.c ?? "BRA";
}

/**
 * Resultados reais de 2000. Chave: "Mandante x Visitante" -> [gols mandante, gols visitante].
 * Usado quando os dois times estavam na mesma divisão real em 2000.
 */
export const REAL_2000: Record<string, [number, number]> = {};

export const COUNTRIES: { code: string; name: string; iso: string }[] = [
  { code: "BRA", name: "Brasil", iso: "BR" }, { code: "ARG", name: "Argentina", iso: "AR" },
  { code: "URU", name: "Uruguai", iso: "UY" }, { code: "PAR", name: "Paraguai", iso: "PY" },
  { code: "CHI", name: "Chile", iso: "CL" }, { code: "COL", name: "Colômbia", iso: "CO" },
  { code: "PER", name: "Peru", iso: "PE" }, { code: "ECU", name: "Equador", iso: "EC" },
  { code: "BOL", name: "Bolívia", iso: "BO" }, { code: "VEN", name: "Venezuela", iso: "VE" },
  { code: "POR", name: "Portugal", iso: "PT" }, { code: "ESP", name: "Espanha", iso: "ES" },
  { code: "ITA", name: "Itália", iso: "IT" }, { code: "FRA", name: "França", iso: "FR" },
  { code: "GER", name: "Alemanha", iso: "DE" }, { code: "ENG", name: "Inglaterra", iso: "GB" },
  { code: "NED", name: "Holanda", iso: "NL" }, { code: "JPN", name: "Japão", iso: "JP" },
  { code: "MEX", name: "México", iso: "MX" }, { code: "USA", name: "EUA", iso: "US" },
  { code: "CMR", name: "Camarões", iso: "CM" }, { code: "NGA", name: "Nigéria", iso: "NG" },
];
export function flag(code: string): string {
  const iso = COUNTRIES.find((c) => c.code === code)?.iso ?? "BR";
  return String.fromCodePoint(...[...iso].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}
export const STATE_NAMES: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará",
  DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso",
  MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná",
  PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina",
  SP: "São Paulo", SE: "Sergipe", TO: "Tocantins",
};

export const STATE_LEAGUES_2000: Record<string, string[]> = {
  RJ: ["Flamengo", "Vasco", "Fluminense", "Botafogo-RJ", "Americano", "Bangu", "Madureira", "Olaria", "America-RJ", "Volta Redonda", "Friburguense", "Cabofriense"],
  MG: ["Atlético-MG", "Cruzeiro", "América-MG", "Villa Nova-MG", "Ipatinga", "Caldense", "URT", "Democrata-GV", "Valeriodoce", "Uberlândia", "Rio Branco-MG", "Guarani-MG"],
  RS: ["Internacional", "Grêmio", "Juventude", "Caxias-RS", "Brasil de Pelotas", "Pelotas", "São José-RS", "Esportivo"],
  PR: ["Atlético-PR", "Coritiba", "Paraná", "Londrina", "Malutrom", "União Bandeirante", "Rio Branco-PR", "Francisco Beltrão"],
  BA: ["Vitória", "Bahia", "Fluminense de Feira", "Juazeiro", "Camaçari", "Colo-Colo-BA", "Poções", "Cruzeiro-BA"],
  PE: ["Sport", "Santa Cruz", "Náutico", "Central", "Porto-PE", "Unibol", "Ferroviário-PE", "Recife"],
  GO: ["Goiás", "Vila Nova-GO", "Atlético-GO", "Anapolina", "Goiânia", "CRAC", "Itumbiara", "Rioverdense"],
  SC: ["Criciúma", "Avaí", "Joinville", "Figueirense", "Chapecoense", "Tubarão", "Marcílio Dias", "Brusque"],
  CE: ["Ceará", "Fortaleza", "Ferroviário-CE", "Icasa", "Guarany de Sobral", "Quixadá", "Tiradentes-CE", "Uniclinic"],
  PA: ["Remo", "Paysandu", "Tuna Luso-PA", "São Raimundo-PA", "Castanhal", "Águia de Marabá", "Bragantino-PA", "Sport Belém"],
  AL: ["CSA", "CRB", "ASA", "Coruripe", "Murici", "Capelense", "CSE", "Penedense"],
  RN: ["América-RN", "ABC-RN", "Baraúnas", "Alecrim", "Potiguar", "Corintians-RN", "São Gonçalo-RN", "ASSU"],
  MA: ["Sampaio Corrêa", "Moto Club", "Maranhão", "Imperatriz", "Bacabal", "Caxiense", "Viana", "Santa Inês"],
  DF: ["Gama", "Brasiliense", "Taguatinga", "Sobradinho", "Ceilândia", "Guará", "Dom Pedro II", "Brazlândia"],
  ES: ["Desportiva-ES", "Serra", "Rio Branco-ES", "Vitória-ES", "Linhares", "Estrela do Norte", "São Mateus", "Alegrense"],
  PB: ["Treze", "Botafogo-PB", "Campinense", "Sousa", "Atlético-PB", "Auto Esporte-PB", "Nacional de Patos", "Esporte-PB"],
  PI: ["River-PI", "Flamengo-PI", "Parnahyba", "4 de Julho", "Picos", "Oeiras", "Caiçara", "Corisabbá"],
  SE: ["Sergipe", "Confiança", "Itabaiana", "Lagartense", "Maruinense", "Gararu", "Olímpico-SE", "Amadense"],
  MT: ["Mixto", "Operário-VG", "Dom Bosco", "Sinop", "União Rondonópolis", "Barra do Garças", "Juventude-MT", "Cáceres"],
  MS: ["Operário-MS", "Comercial-MS", "CENE", "Ubiratan", "Chapadão", "Cassilandense", "Taveirópolis", "Corumbaense"],
  AM: ["Nacional-AM", "São Raimundo-AM", "Rio Negro-AM", "Fast Clube", "Princesa do Solimões", "Sul América", "Clíper", "Libermorro"],
  AC: ["Rio Branco-AC", "Independência-AC", "Juventus-AC", "Atlético-AC", "Vasco-AC", "Andirá", "Adesg", "Plácido de Castro"],
  AP: ["Ypiranga-AP", "Trem", "Independente-AP", "Santos-AP", "Mazagão", "Amapá", "Cristal", "São José-AP"],
  RO: ["Ji-Paraná", "Genus", "União Cacoalense", "Guajará", "Cruzeiro-RO", "Pinheiros-RO", "Vilhena", "Ariquemes"],
  RR: ["Baré", "Atlético Roraima", "São Raimundo-RR", "Rio Negro-RR", "GAS", "Progresso-RR", "Náutico-RR", "River-RR"],
  TO: ["Tocantinópolis", "Palmas", "Interporto", "Gurupi", "Alvorada", "Araguaína", "Paraíso", "Colinas"],
};
export const STATE_PROMO_POOLS: Record<string, string[]> = {
  RJ: ["Serrano-RJ", "Portuguesa-RJ", "Goytacaz", "Bonsucesso", "São Cristóvão", "Nova Iguaçu", "Macaé", "Duque de Caxias"],
  MG: ["Tupi", "Tombense", "Boa Esporte", "Villa Nova-MG", "Social", "Nacional-MG", "Patrocinense", "Mamoré"],
  RS: ["Santa Cruz-RS", "15 de Novembro", "Glória", "Veranópolis", "Passo Fundo", "Ypiranga-RS", "Novo Hamburgo", "São Luiz"],
  PR: ["Operário-PR", "Maringá", "Cianorte", "Iraty", "Adap", "Cascavel", "Toledo", "Prudentópolis"],
  BA: ["Galícia", "Vitória da Conquista", "Itabuna", "Atlético de Alagoinhas", "Serrinha", "Jacuipense", "Barreiras", "Ypiranga-BA"],
  PE: ["Salgueiro", "Petrolina", "Ypiranga-PE", "Vitória-PE", "Serrano-PE", "Íbis", "Paulistano-PE", "Sete de Setembro-PE"],
  GO: ["Aparecidense", "Goianésia", "Trindade", "Morrinhos", "Mineiros-GO", "Jataiense", "Santa Helena", "Novo Horizonte-GO"],
  SC: ["Metropolitano", "Hercílio Luz", "Blumenau", "Atlético de Ibirama", "Marcílio Dias", "Joaçaba", "Camboriú", "Concórdia"],
  CE: ["Guarani de Juazeiro", "Horizonte", "Maranguape", "Itapipoca", "Limoeiro", "Crato", "Boa Viagem", "Floresta"],
  PA: ["Independente-PA", "Cametá", "Paragominas", "Ananindeua", "Vênus", "Tiradentes-PA", "Izabelense", "Pinheirense"],
  AL: ["Igaci", "São Domingos-AL", "Bom Jesus-AL", "Zumbi", "Ipanema-AL", "Sete de Setembro-AL", "Dimensão Saúde", "Santa Rita-AL"],
  RN: ["Palmeira-RN", "Globo", "Centenário-RN", "Pauferrense", "Caicó", "Visão Celeste", "Força e Luz", "Santa Cruz-RN"],
  MA: ["Cordino", "São José-MA", "Chapadinha", "Comercial-MA", "Americano-MA", "Expressinho", "Juventude-MA", "Boa Vontade"],
  DF: ["Luziânia", "Capital-DF", "Planaltina", "CFZ-DF", "Unaí", "Paranoá", "Samambaia", "Santa Maria-DF"],
  ES: ["Colatina", "Vilavelhense", "Aracruz", "Cachoeiro", "Nova Venécia", "Tupy-ES", "Muniz Freire", "Castelo"],
  PB: ["Perilima", "Desportiva Guarabira", "Paraíba", "Serrano-PB", "CSP", "Miramar", "Santa Cruz-PB", "Internacional-PB"],
  PI: ["Altos", "Comercial-PI", "Barras", "Princesa do Sul", "Tiradentes-PI", "Auto Esporte-PI", "Ríver-PI B", "Krack"],
  SE: ["Boca Júnior-SE", "Dorense", "Estanciano", "Propriá", "Coritiba-SE", "Guarany-SE", "Sete de Junho", "Frei Paulistano"],
  MT: ["Luverdense", "Cuiabá", "Vila Aurora", "Sorriso", "Rondonópolis", "Cacerense", "Nova Xavantina", "Primavera-MT"],
  MS: ["Águia Negra", "Costa Rica-MS", "Naviraiense", "Ivinhema", "Sete de Dourados", "Misto-MS", "Maracaju", "Coxim"],
  AM: ["Nacional Borbense", "Holanda-AM", "Penarol-AM", "Iranduba", "Manaus", "Tarumã", "CDC Manicoré", "Operário-AM"],
  AC: ["Galvez", "Humaitá", "Náuas", "São Francisco-AC", "Alto Acre", "Amapá-AC", "Santa Cruz-AC", "Senador Guiomard"],
  AP: ["Santana", "Oratório", "Macapá", "Portuguesa-AP", "Lagoa", "Renovação", "Aliança-AP", "Força Jovem-AP"],
  RO: ["Real Ariquemes", "Porto Velho", "Rondoniense", "Barcelona-RO", "Espigão", "Pimentense", "Rolim de Moura", "Guaporé"],
  RR: ["Real-RR", "River-RR", "Mundão", "Roraima", "São Francisco-RR", "Baré B", "Caracaraí", "Alto Alegre"],
  TO: ["Tocantins", "Kaburé", "Sparta", "Capital-TO", "Guaraí", "Imagine", "Nova Conquista", "Intercap"],
};

const TEAM_UF_MAP: Record<string, string> = {};
PAULISTA_2000.forEach((t) => (TEAM_UF_MAP[t] = "SP"));
PAULISTA_A2_SUGGESTIONS.forEach((t) => (TEAM_UF_MAP[t] = "SP"));
STATE_REPS_2000.forEach((r) => (TEAM_UF_MAP[r.team] = r.uf));
Object.entries(STATE_LEAGUES_2000).forEach(([uf, list]) => list.forEach((t) => (TEAM_UF_MAP[t] = uf)));
Object.entries(STATE_PROMO_POOLS).forEach(([uf, list]) => list.forEach((t) => { if (!TEAM_UF_MAP[t]) TEAM_UF_MAP[t] = uf; }));

export function stateOf(team: string): string {
  if (TEAM_UF_MAP[team]) return TEAM_UF_MAP[team]!;
  const m = /-([A-Z]{2})$/.exec(team.trim());
  if (m && STATE_NAMES[m[1]!]) return m[1]!;
  return "SP";
}
