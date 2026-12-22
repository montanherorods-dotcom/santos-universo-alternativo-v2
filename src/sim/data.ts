// Dados base do universo alternativo (temporada 2000, base real 1999) + estrutura nacional/estadual 2008+.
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
  "Criciúma", "Avaí", "Londrina", "Remo", "Paysandu", "Sampaio Corrêa-MA", "CRB", "América-RN",
  "Joinville", "XV de Piracicaba", "Fluminense", "São Caetano",
];

export const SERIE_C_RELEG_2000 = ["Desportiva-ES", "Tuna Luso", "Caxias-RS", "ABC-RN", "União São João"];

export interface StateRep { uf: string; team: string }
export const STATE_REPS_2000: StateRep[] = [
  { uf: "AC", team: "Rio Branco-AC" }, { uf: "AL", team: "CSA" }, { uf: "AP", team: "Ypiranga-AP" },
  { uf: "AM", team: "Nacional-AM" }, { uf: "BA", team: "Fluminense de Feira" }, { uf: "CE", team: "Fortaleza" },
  { uf: "DF", team: "Taguatinga" }, { uf: "ES", team: "Serra-ES" }, { uf: "GO", team: "Atlético-GO" },
  { uf: "MA", team: "Moto Club-MA" }, { uf: "MT", team: "Mixto-MT" }, { uf: "MS", team: "Operário-MS" },
  { uf: "MG", team: "Villa Nova-MG" }, { uf: "PA", team: "São Raimundo-PA" }, { uf: "PB", team: "Treze" },
  { uf: "PR", team: "Malutrom" }, { uf: "PE", team: "Náutico" }, { uf: "PI", team: "Ríver-PI" },
  { uf: "RJ", team: "Americano" }, { uf: "RN", team: "Baraúnas-RN" }, { uf: "RS", team: "Brasil de Pelotas" },
  { uf: "RO", team: "Ji-Paraná-RO" }, { uf: "RR", team: "Baré-RR" }, { uf: "SC", team: "Figueirense" },
  { uf: "SP", team: "Etti Jundiaí" }, { uf: "SE", team: "Sergipe-SE" }, { uf: "TO", team: "Tocantinópolis" },
];

export const PAULISTA_A2_SUGGESTIONS = ["São Caetano", "Juventus-SP", "Etti Jundiaí", "Bragantino-SP", "Ituano", "XV de Jaú", "Santo André", "Marília"];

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

export const REGIONAL_UF_ORDER: string[] = [
  "RR", "AP", "AM", "PA", "AC", "RO", "TO",
  "MA", "PI", "CE", "RN", "PB", "PE", "AL", "SE", "BA",
  "MT", "GO", "DF", "MS",
  "MG", "ES", "RJ", "SP",
  "PR", "SC", "RS",
];

export const NAME_MIGRATIONS: Record<string, string> = {
  "Linhares": "Linhares-ES",
  "Trem": "Trem-AP",
  "Luverdense": "Luverdense-MT",
  "Galvez": "Galvez-AC",
  "Guará": "Guará-DF",
  "Coruripe": "Coruripe-AL",
  "Princesa do Solimões": "Princesa do Solimões-AM",
  "Lagartense": "Lagartense-SE",
  "4 de Julho": "4 de Julho-PI",
  "São José-PA": "São José-RS",
  "América MG": "América-MG", "Confiança SE": "Confiança-SE", "Confiança": "Confiança-SE",
  "Moto Club MA": "Moto Club-MA", "Moto Club": "Moto Club-MA", "Luziânia DF": "Luziânia-DF",
  "Luziânia": "Luziânia-DF", "Itabaiana": "Itabaiana-SE", "Juazeiro": "Juazeiro-BA",
  "Sampaio Corrêa": "Sampaio Corrêa-MA", "Baraúnas": "Baraúnas-RN", "ABC": "ABC-RN",
  "Caxias": "Caxias-RS", "União São João-SP": "União São João", "Tuna Luso-PA": "Tuna Luso",
  "Serra": "Serra-ES", "Mixto": "Mixto-MT", "Ji-Paraná": "Ji-Paraná-RO",
  "Baré": "Baré-RR", "River-PI": "Ríver-PI", "Sergipe": "Sergipe-SE",
  "Bragantino": "Bragantino-SP", "Operário-VG": "Operário-MT", "Sul América": "Sul América-AM",
  "Colinas": "Colinas-TO", "Chapadinha": "Chapadinha-MA", "Maranguape": "Maranguape-CE",
  "União Rondonópolis": "União Rondonópolis-MT", "Altos": "Altos-PI", "River-RR": "Ríver-RR",
  "Central": "Central-PE", "CRAC": "CRAC-GO", "ASSU": "ASSU-RN",
  "Potiguar": "Potiguar Mossoró-RN", "Maracanã": "Maracanã-CE",
};

export const STATE_RELEGATION_SPOTS: Record<string, number> = {
  SP: 2, RJ: 1, MG: 2, RS: 1, PR: 1, BA: 1, PE: 1, GO: 1, SC: 1, CE: 1, PA: 1,
  AL: 1, RN: 1, MA: 1, DF: 1, ES: 1, PB: 1, PI: 1, SE: 1, MT: 1, MS: 1, AM: 1,
  AC: 1, AP: 1, RO: 2, RR: 2, TO: 2,
};
export const STATE_LEAGUES_2000: Record<string, string[]> = {
  SP: [...PAULISTA_2000],
  RJ: ["Botafogo-RJ", "Vasco", "Fluminense", "Flamengo", "Bangu", "Nova Iguaçu", "Americano", "Cabofriense", "Madureira", "América-RJ", "Olaria", "Volta Redonda"],
  MG: ["Atlético-MG", "Cruzeiro", "Tombense", "Tupi", "Democrata-SL", "Ituiutaba-MG", "América-MG", "Rio Branco-MG", "Caldense", "Uberlândia", "Ipatinga", "Guarani-MG"],
  RS: ["Grêmio", "Internacional", "Juventude", "São José-PA", "Caxias-RS", "15 de Novembro", "Santa Cruz-RS", "Veranópolis"],
  PR: ["Coritiba", "Atlético-PR", "Londrina", "ADAP-PR", "Paraná", "Malutrom", "Francisco Beltrão", "Paranavaí-PR"],
  BA: ["Vitória", "Bahia", "Juazeiro-BA", "Colo-Colo-BA", "Camaçari", "Fluminense de Feira", "Ipitanga-BA", "Atlético-BA"],
  PE: ["Sport", "Santa Cruz", "Náutico", "Porto-PE", "Recife-PE", "Central-PE", "Ypiranga-PE", "Vera Cruz-PE"],
  GO: ["Goiás", "Atlético-GO", "Goiânia", "Vila Nova-GO", "Anapolina", "CRAC-GO", "Aparecidense", "Itumbiara-GO"],
  SC: ["Figueirense", "Criciúma", "Avaí", "Juventus-SC", "Chapecoense", "Brusque", "Marcílio Dias", "Guarani-SC"],
  CE: ["Fortaleza", "Ceará", "Ferroviário-CE", "Guarany de Sobral", "Guarani de Juazeiro-CE", "Maranguape-CE", "Quixadá-CE", "Icasa-CE"],
  PA: ["Remo", "Paysandu", "Bragantino-PA", "Ananindeua-PA", "Castanhal-PA", "São Raimundo-PA", "Independente-PA", "Tuna Luso"],
  AL: ["Coruripe-AL", "Igaci-AL", "CSA", "CRB", "Corinthians-AL", "ASA", "CSE-AL", "Penedense-AL"],
  RN: ["América-RN", "Baraúnas-RN", "Palmeira-RN", "ABC-RN", "Alecrim-RN", "Potiguar Mossoró-RN", "Corintians-RN", "ASSU-RN"],
  MA: ["Sampaio Corrêa-MA", "Maranhão", "Santa Inês-MA", "Imperatriz-MA", "Chapadinha-MA", "Bacabal-MA", "Caxiense-MA", "Moto Club-MA"],
  DF: ["Brasiliense", "Guará-DF", "Dom Pedro II-DF", "Luziânia-DF", "Gama", "Paranoá-DF", "Sobradinho-DF", "Esportivo-DF"],
  ES: ["Desportiva-ES", "Linhares-ES", "Rio Branco-ES", "São Mateus-ES", "Vitória-ES", "Estrela do Norte-ES", "Alegrense-ES", "Jaguaré-ES"],
  PB: ["Treze", "Auto Esporte-PB", "Nacional de Patos-PB", "Esporte-PB", "Campinense", "Sousa-PB", "Botafogo-PB", "Atlético-PB"],
  PI: ["Parnahyba-PI", "4 de Julho-PI", "Barras-PI", "Altos-PI", "Caiçara-PI", "Flamengo-PI", "Oeiras-PI", "Ríver-PI"],
  SE: ["Lagartense-SE", "Itabaiana-SE", "Amadense-SE", "Maruinense-SE", "Olímpico-SE", "Pirambu-SE", "Gararu-SE", "América-SE"],
  MT: ["Luverdense-MT", "Mixto-MT", "União Rondonópolis-MT", "Dom Bosco-MT", "Juventude-MT", "Operário-MT", "Cáceres-MT", "Cacerense-MT"],
  MS: ["Comercial-MS", "Operário-MS", "Chapadão-MS", "Águia Negra-MS", "CENE-MS", "Taveirópolis-MS", "Coxim-MS", "Corumbaense-MS"],
  AM: ["Princesa do Solimões-AM", "São Raimundo-AM", "Rio Negro-AM", "Sul América-AM", "Fast Clube-AM", "Grêmio Coariense-AM", "Clíper-AM", "Nacional-AM"],
  AC: ["Galvez-AC", "Andirá-AC", "Atlético-AC", "Juventus-AC", "Adesg-AC", "Independência-AC", "Plácido de Castro-AC", "Rio Branco-AC"],
  AP: ["Mazagão-AP", "Trem-AP", "Santos-AP", "Cristal-AP", "Independente-AP", "Santana-AP", "Amapá-AP", "São José-AP"],
  RO: ["Ulbra-RO", "Genus-RO", "Ji-Paraná-RO", "Cruzeiro-RO", "Pinheiros-RO", "União Cacoalense-RO", "Ariquemes-RO", "Jaruense-RO"],
  RR: ["Náutico-RR", "Atlético Roraima", "Ríver-RR", "Baré-RR", "Real-RR", "GAS-RR", "Rio Negro-RR", "São Raimundo-RR"],
  TO: ["Tocantinópolis", "Araguaína-TO", "Gurupi-TO", "Paraíso-TO", "Colinas-TO", "Interporto-TO", "Palmas", "Tocantins FC-TO"],
};
export const STATE_SECOND_DIVISIONS_2008: Record<string, string[]> = {
  SP: ["Rio Branco-SP", "América-SP", "Rio Claro", "Juventus-SP", "Grêmio Barueri", "Sertãozinho", "Inter de Limeira", "Matonense", "Botafogo-SP", "Portuguesa Santista", "Mogi Mirim", "Araçatuba", "União São João", "São Bento", "Mirassol", "Rio Preto"],
  RJ: ["Friburguense", "Boavista-RJ", "Resende-RJ", "Mesquita-RJ", "Duque de Caxias", "São Cristóvão", "CFZ-RJ", "Bonsucesso", "Portuguesa-RJ", "Tigres do Brasil-RJ", "Macaé", "Goytacaz", "Cardoso Moreira", "Bréscia-RJ", "Audax-RJ", "Quissamã-RJ"],
  MG: ["Democrata-GV", "URT", "Ituiutaba-MG", "Social-MG", "Uberaba", "Valério-MG", "Atlético-TC", "Extrema-MG", "América-TO", "Mamoré-MG", "Nacional-MG", "Araxá-MG", "Minas Futebol", "Tricordiano-MG", "Formiga-MG", "Ideal-MG"],
  RS: ["Brasil de Pelotas", "Ulbra-RS", "Esportivo-RS", "Guarany Bagé", "Novo Hamburgo", "São Luiz-RS", "Guarani-VA", "São José-CS", "Glória-RS", "Gaúcho", "Sapucaiense-RS", "Inter-SM", "Santo Ângelo-RS", "Pelotas", "Bagé", "Ypiranga-RS"],
  PR: ["Rio Branco-PR", "Iraty", "Cianorte", "Cascavel-PR", "J.Malucelli-PR", "Engenheiro Beltrão", "Iguaçu-PR", "Portuguesa Londrinense", "Roma Apucarana", "Nacional PR", "Toledo", "Real Brasil PR", "Auritânia PR", "Operário Ferroviário", "Campo Mourão-PR", "Umuarama-PR"],
  BA: ["Poções-BA", "Vitória da Conquista", "Itabuna-BA", "Catuense-BA", "Independente-BA", "Galícia-BA", "Guanambi-BA", "Camaçariense-BA", "Astro-BA", "Leônico-BA", "Madre de Deus-BA", "Serrano-BA", "Juazeirense-BA", "Atlanta-BA", "Grapiúna-BA", "Cruzeiro-BA"],
  PE: ["Serrano-PE", "Cabense-PE", "Belo Jardim-PE", "Ferroviário-PE", "Salgueiro-PE", "Sete de Setembro-PE", "Centro Limoeirense-PE", "Petrolina-PE", "Usina Catende-PE", "Pesqueira-PE", "Atlético Vicência-PE", "Palmares-PE", "1º de Maio-PE", "Íbis-PE", "Decisão-PE", "Vitória-PE"],
  GO: ["Rioverdense-GO", "Mineiros-GO", "Canedense-GO", "Trindade-GO", "Jataiense-GO", "Novo Horizonte-GO", "Anápolis-GO", "Itauçuense-GO", "Goianésia-GO", "Goiatuba-GO", "Grêmio Anápolis-GO", "Iporá-GO", "Tupy-GO", "Tocantins-GO", "Santa Helena-GO", "Morrinhos-GO"],
  SC: ["Atlético de Ibirama-SC", "Metropolitano-SC", "Joinville", "Próspera-SC", "Camboriuense-SC", "Videira-SC", "Concórdia-SC", "Joaçaba-SC", "Imbituba-SC", "Inter de Lages-SC", "Caçador-SC", "Hercílio Luz-SC", "Pinheiros-SC", "Lages SC", "Atlético Tubarão-SC", "Caxias-SC"],
  CE: ["Tiradentes-CE", "Itapipoca-CE", "Uniclinic-CE", "Itapajé-CE", "Horizonte-CE", "Boa Viagem-CE", "Crato-CE", "São Benedito-CE", "Limoeiro-CE", "Trairiense-CE", "Caucaia-CE", "Eusébio-CE", "Maracanã-CE", "Barbalha-CE", "Aracati-CE", "Arsenal-CE"],
  PA: ["Águia de Marabá-PA", "Abaeté-PA", "Vênus-PA", "Pedreira-PA", "Vila Rica-PA", "Pinheirense-PA", "Time Negra-PA", "Sport Belém-PA", "Izabelense-PA", "Santa Rosa-PA", "Cametá-PA", "Gavião-PA", "Parauapebas-PA", "São Francisco-PA", "Redenção-PA", "Tiradentes-PA"],
  AL: ["Murici-AL", "Ipanema-AL", "Santa Rita-AL", "Universal-AL", "Capelense-AL", "São Luiz-AL", "7 de Setembro-AL", "CEO-AL", "São Miguel-AL", "São Domingos-AL", "União-AL", "Sport-AL", "Igreja Nova-AL", "Rio Largo-AL", "Comercial-AL", "Bom Jesus-AL"],
  RN: ["Santa Cruz-RN", "Macau-RN", "Potiguar Parnamirim-RN", "São Gonçalo-RN", "Guamaré-RN", "Potyguar CN-RN", "Cruzeiro-RN", "Apodi-RN", "Mossoró-RN", "Upanema-RN", "Parnamirim-RN", "Independente-RN", "Atlético Potengi-RN", "Vênus-RN", "Caicó-RN", "Centenário-RN"],
  MA: ["Cordino-MA", "Santa Quitéria-MA", "Nacional-MA", "Americano-MA", "Comercial-MA", "Itinga-MA", "São José-MA", "Timon-MA", "Babaçu-MA", "IAPE-MA", "JV Lideral-MA", "Juventude-MA", "Urbano Santos-MA", "Viana-MA", "Sabiá-MA", "São Bento-MA"],
  DF: ["Brazlândia-DF", "Ceilândia-DF", "Unaí Itapuã-DF", "Legião-DF", "Cruzeiro-DF", "Samambaia-DF", "Ceilandense-DF", "Capital-DF", "CFZ-DF", "Renovo-DF", "Brasília-DF", "Santa Maria-DF", "Botafogo-DF", "Brazsat-DF", "Formosa-DF", "Bolamense-DF"],
  ES: ["Colatina-ES", "Colatinense-ES", "Vilavelhense-ES", "Serra-ES", "Pinheiros-ES", "Rio Bananal-ES", "Tupy-ES", "Aracruz-ES", "Guarapari-ES", "Laranjeiras-ES", "Unidos-ES", "Caxias-ES", "Espírito Santo-ES", "Sul América-ES", "Grêmio Laranjeiras-ES", "Capixaba-ES"],
  PB: ["Desportiva-PB", "Perilima-PB", "Queimadense-PB", "Cruzeiro-PB", "CSP-PB", "Paraíba-PB", "Santa Cruz-PB", "Leonel-PB", "Internacional-PB", "Caaporã-PB", "Picuí-PB", "Miramar-PB", "Flamengo-PB", "Serrano-PB", "Nacional Cabedelo-PB", "América-PB"],
  PI: ["Corisabbá-PI", "Piauí-PI", "Comercial-PI", "Picos-PI", "Princesa do Sul-PI", "Luís Correia-PI", "Auto Esporte-PI", "Tiradentes-PI", "Fluminense-PI", "Ferroviário-PI", "Paysandu-PI", "Botafogo-PI", "Artístico-PI", "Rio Negro-PI", "Palmeiras-PI", "Flamengo de Parnaíba-PI"],
  SE: ["Confiança-SE", "Sergipe-SE", "Guarany-SE", "São Cristóvão-SE", "Amadense-SE B", "Boca Júnior-SE", "São Domingos-SE", "Canindé-SE", "River Plate-SE", "Cotinguiba-SE", "Propriá-SE", "Dorense-SE", "Estanciano-SE", "Coritiba-SE", "Sete de Junho-SE", "Gloriense-SE"],
  MT: ["Sinop-MT", "Grêmio Jaciara-MT", "Vila Aurora-MT", "Barra do Garças-MT", "Sorriso-MT", "Alta Floresta-MT", "Cuiabá-MT", "Tangará-MT", "Nova Xavantina-MT", "Rondonópolis-MT", "Primavera-MT", "Serra-MT", "CRAC-MT", "Palmeiras-MT", "Ação-MT", "Araguaia-MT"],
  MS: ["Cassilandense-MS", "7 de Setembro-MS", "Costa Rica-MS", "Paranaibense-MS", "Rio Verde-MS", "Bonito-MS", "Naviraiense-MS", "União-MS", "Ivinhema-MS", "Maracaju-MS", "Pantanal-MS", "Moreninhas-MS", "Misto-MS", "Aquidauanense-MS", "Camapuã-MS", "Porto-MS"],
  AM: ["Libermorro-AM", "América-AM", "Holanda-AM", "CEPE-AM", "Manicoré-AM", "Peñarol-AM", "Nilton Lins-AM", "Olímpico-AM", "Asa da Amazônia-AM", "Manaus Compensão-AM", "Operário-AM", "Tarumã-AM", "Nacional Borbense-AM", "Atlético-AM", "Tuna Luso-AM", "Nacional de Parintins-AM"],
  AC: ["Vasco-AC", "São Francisco-AC", "Náuas-AC", "Acriano-AC", "Amax-AC", "Humaitá-AC", "Alto Acre-AC", "Grêmio Xapuriense-AC", "Botafogo-AC", "América-AC", "Fortaleza-AC", "Internacional-AC", "Boulevard-AC", "Satélite-AC", "Duque de Caxias-AC", "Militar-AC"],
  AP: ["Ypiranga-AP", "São Paulo-AP", "Macapá-AP", "Oratório-AP", "Aliança-AP", "Rui Barbosa-AP", "Juventus-AP", "Guarany-AP", "Lagoa-AP", "Londrina-AP", "União-AP", "Nacional-AP", "Manganês-AP", "Fazendinha-AP", "CEA Clube-AP", "Renovação-AP"],
  RO: ["Guajará-RO", "Vilhena-RO", "Pimentense-RO", "Rolim de Moura-RO", "Moto Clube-RO", "Shallon-RO", "Espigão-RO", "CFA-RO", "Grêmio Espigão-RO", "Ouro Preto-RO", "Vila Nova-RO", "Colorado-RO", "Grêmio Ji-Paraná-RO", "Ferroviário-RO", "Flamengo-RO", "Ypiranga-RO"],
  RR: ["Progresso-RR", "Sampaio-RR", "São Francisco-RR", "Rio Branco-RR", "Roraima-RR", "Boa Vista-RR", "Botafogo-RR", "Independência-RR", "Flamengo-RR", "América-RR", "Cruzeiro-RR", "Vasco-RR", "Ipiranga-RR", "Tiradentes-RR", "Caracaraí-RR", "Mucajaí-RR"],
  TO: ["Alvorada-TO", "Tocantins de Miracema-TO", "Kaburé-TO", "Juventude-TO", "Ipiranga-TO", "São José-TO", "Tubarão-TO", "Guaraí-TO", "Atlético Cerrado-TO", "União Araguainense-TO", "Aureny III-TO", "Rio Sono-TO", "Inove-TO", "Sparta-TO", "Bela Vista-TO", "Castelo-TO"],
};

export const PAULISTA_C_2008: string[] = [
  "São José-SP", "Bandeirante-SP", "Atlético Sorocaba", "XV de Jaú",
  "XV Piracicaba", "Oeste", "Comercial-SP", "Taquaritinga-SP",
  "Nacional-SP", "Taubaté", "Osvaldo Cruz-SP", "Olímpia-SP",
  "Monte Azul-SP", "Ferroviária-SP", "Catanduvense", "Linense",
];

export const STATE_PROMO_POOLS: Record<string, string[]> = { ...STATE_SECOND_DIVISIONS_2008 };

const TEAM_UF_MAP: Record<string, string> = {};
PAULISTA_2000.forEach((t) => (TEAM_UF_MAP[t] = "SP"));
PAULISTA_A2_SUGGESTIONS.forEach((t) => (TEAM_UF_MAP[t] = "SP"));
PAULISTA_C_2008.forEach((t) => (TEAM_UF_MAP[t] = "SP"));
STATE_REPS_2000.forEach((r) => (TEAM_UF_MAP[r.team] = r.uf));
Object.entries(STATE_LEAGUES_2000).forEach(([uf, list]) => list.forEach((t) => (TEAM_UF_MAP[t] = uf)));
Object.entries(STATE_SECOND_DIVISIONS_2008).forEach(([uf, list]) => list.forEach((t) => { if (!TEAM_UF_MAP[t]) TEAM_UF_MAP[t] = uf; }));

const EXPLICIT_CLUB_UF: Record<string, string> = {
  "Santos": "SP", "Palmeiras": "SP", "Corinthians": "SP", "São Paulo": "SP", "Portuguesa": "SP",
  "Guarani": "SP", "Ponte Preta": "SP", "São Caetano": "SP", "Paulista": "SP", "Santo André": "SP",
  "Bragantino": "SP", "Ituano": "SP", "Marília": "SP", "Noroeste": "SP", "Mirassol": "SP",
  "Guaratinguetá": "SP", "São Bento": "SP", "Juventus": "SP", "América-SP": "SP", "Botafogo-SP": "SP",
  "União São João": "SP", "União Barbarense": "SP", "Inter de Limeira": "SP", "Rio Claro": "SP",
  "Rio Preto": "SP", "Sertãozinho": "SP", "Grêmio Barueri": "SP", "Oeste": "SP", "XV de Piracicaba": "SP",
  "XV de Jaú": "SP", "Taubaté": "SP", "Ferroviária": "SP", "Comercial-SP": "SP", "Nacional-SP": "SP",
  "Flamengo": "RJ", "Vasco": "RJ", "Fluminense": "RJ", "Botafogo": "RJ", "Bangu": "RJ",
  "America": "RJ", "Americano": "RJ", "Madureira": "RJ", "Olaria": "RJ", "Volta Redonda": "RJ",
  "Cabofriense": "RJ", "Friburguense": "RJ", "Goytacaz": "RJ", "Boavista": "RJ", "Duque de Caxias": "RJ",
  "Macaé": "RJ", "Nova Iguaçu": "RJ", "Resende": "RJ", "Bonsucesso": "RJ", "São Cristóvão": "RJ",
  "Cruzeiro": "MG", "Atlético-MG": "MG", "América-MG": "MG", "Ipatinga": "MG", "Villa Nova": "MG",
  "Caldense": "MG", "Tupi": "MG", "Uberlândia": "MG", "Uberaba": "MG", "URT": "MG", "Tombense": "MG",
  "Internacional": "RS", "Grêmio": "RS", "Juventude": "RS", "Caxias": "RS", "Brasil de Pelotas": "RS",
  "Novo Hamburgo": "RS", "Pelotas": "RS", "São José-RS": "RS", "15 de Novembro": "RS", "Ulbra-RS": "RS",
  "Coritiba": "PR", "Atlético-PR": "PR", "Paraná": "PR", "Londrina": "PR", "Iraty": "PR", "Malutrom": "PR", "Cianorte": "PR",
  "Figueirense": "SC", "Avaí": "SC", "Criciúma": "SC", "Joinville": "SC", "Chapecoense": "SC", "Brusque": "SC", "Marcílio Dias": "SC",
  "Bahia": "BA", "Vitória": "BA", "Fluminense de Feira": "BA", "Camaçari": "BA", "Vitória da Conquista": "BA",
  "Sport": "PE", "Náutico": "PE", "Santa Cruz": "PE", "Central": "PE", "Salgueiro": "PE",
  "Ceará": "CE", "Fortaleza": "CE", "Ferroviário": "CE", "Icasa": "CE",
  "Goiás": "GO", "Vila Nova": "GO", "Atlético-GO": "GO", "Anapolina": "GO", "CRAC": "GO",
  "Remo": "PA", "Paysandu": "PA", "Tuna Luso": "PA", "Águia de Marabá": "PA", "Castanhal": "PA",
  "CRB": "AL", "CSA": "AL", "ASA": "AL", "ABC": "RN", "América-RN": "RN", "Botafogo-PB": "PB", "Treze": "PB", "Campinense": "PB",
  "Confiança": "SE", "Sergipe": "SE", "Sampaio Corrêa": "MA", "Moto Club": "MA", "River-PI": "PI", "Flamengo-PI": "PI",
  "Gama": "DF", "Brasiliense": "DF", "Ceilândia": "DF", "Cuiabá": "MT", "Mixto": "MT", "Operário-MS": "MS", "CENE": "MS",
};

const EXTRA_STATE_LOOKUP: Record<string, string> = { ...EXPLICIT_CLUB_UF };
for (const [uf, list] of Object.entries(STATE_LEAGUES_2000)) {
  for (const club of list) {
    if (!EXTRA_STATE_LOOKUP[club]) EXTRA_STATE_LOOKUP[club] = uf;
  }
}

export function stateOf(team: string): string {
  if (EXPLICIT_CLUB_UF[team]) return EXPLICIT_CLUB_UF[team]!;
  const m = team.match(/-([A-Z]{2})(?:\s|$)/);
  if (m && STATE_LEAGUES_2000[m[1]!]) return m[1]!;
  return EXTRA_STATE_LOOKUP[team] ?? "";
}
