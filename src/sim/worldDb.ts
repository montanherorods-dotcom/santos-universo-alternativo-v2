import { ALL_FOREIGN_LEAGUES, FOREIGN_LEAGUE_MAP, foreignCountryOf } from "./foreignData";
import { STATE_LEAGUES_2000, stateOf } from "./data";
import { ensurePaulistaA3, ensureStateLeagues, ensureStateSecondDivisions } from "./estaduais";
import { normalizeSumula, type Comp, type Fixture, type Player, type Sector, type Semester, type State, type Sumula } from "./engine";

export type CmLine = "GK" | "D" | "DM" | "M" | "AM" | "A" | "PL";
export type CmSide = "D" | "E" | "C";
export type RosterGroup = "G" | "LD" | "Z" | "LE" | "V" | "MC" | "M" | "A";

export interface WorldCareerSlot {
  year: number;
  semester: Semester;
  club: string;
  number?: number;
  paralelo70s?: string;
  paralelo00s?: string;
  origin?: "" | "emp." | "VE" | "Base";
  parentClub?: string;
  j?: number;
  g?: number;
}

export interface WorldAthlete {
  id: string;
  ogolId?: string;
  name70s: string;
  name00s: string;
  number: number;
  birthYear: number;
  country: string;
  sector: Sector;
  rosterGroup?: RosterGroup;
  cmLines: CmLine[];
  cmSides: CmSide[];
  cmPosText: string;
  ogolUrl?: string;
  career: WorldCareerSlot[];
}

export function extractOgolId(url?: string): string {
  if (!url) return "";
  const m = url.match(/[?&]id=(\d+)/i) ?? url.match(/\/(\d{4,})(?:[/?#]|$)/);
  return m ? m[1]! : "";
}

const COUNTRY_ISO3_MAP: Record<string, string> = {
  brasil: "BRA", brazil: "BRA", argentina: "ARG", uruguai: "URU", uruguay: "URU",
  paraguai: "PAR", paraguay: "PAR", chile: "CHI", colombia: "COL", "colômbia": "COL",
  peru: "PER", equador: "ECU", ecuador: "ECU", bolivia: "BOL", "bolívia": "BOL",
  venezuela: "VEN", mexico: "MEX", "méxico": "MEX", "estados unidos": "USA", eua: "USA",
  portugal: "POR", espanha: "ESP", spain: "ESP", italia: "ITA", "itália": "ITA",
  franca: "FRA", "frança": "FRA", inglaterra: "ENG", alemanha: "GER", holanda: "NED",
  belgica: "BEL", "bélgica": "BEL", suica: "SUI", "suíça": "SUI", austria: "AUT", "áustria": "AUT",
  grecia: "GRE", "grécia": "GRE", turquia: "TUR", russia: "RUS", "rússia": "RUS",
  ucrania: "UKR", "ucrânia": "UKR", polonia: "POL", "polônia": "POL", romenia: "ROU", "romênia": "ROU",
  servia: "SRB", "sérvia": "SRB", iugoslavia: "YUG", "iugoslávia": "YUG", yugoslavia: "YUG",
  croacia: "CRO", "croácia": "CRO", escocia: "SCO", "escócia": "SCO",
  dinamarca: "DEN", noruega: "NOR", suecia: "SWE", "suécia": "SWE", bulgaria: "BUL", "bulgária": "BUL",
  hungria: "HUN", israel: "ISR", "republica tcheca": "CZE", "república tcheca": "CZE",
  japao: "JPN", "japão": "JPN", "coreia do sul": "KOR", "coréia do sul": "KOR",
  "arabia saudita": "KSA", "arábia saudita": "KSA", "emirados arabes": "UAE", "emirados árabes": "UAE",
  catar: "QAT", qatar: "QAT", camaroes: "CMR", "camarões": "CMR", nigeria: "NGA", "nigéria": "NGA",
  gana: "GHA", "costa do marfim": "CIV", senegal: "SEN", marrocos: "MAR", egito: "EGY",
  "africa do sul": "RSA", "áfrica do sul": "RSA", australia: "AUS", "austrália": "AUS",
};

export function countryCode3(country?: string): string {
  const clean = (country ?? "").trim();
  if (!clean || clean === "—") return "—";
  if (/^[A-Za-z]{3}$/.test(clean)) return clean.toUpperCase();
  const key = clean.toLowerCase();
  return COUNTRY_ISO3_MAP[key] ?? clean.slice(0, 3).toUpperCase();
}

export interface WorldTransferRow {
  year: number;
  semester: Semester;
  direction: "in" | "out";
  athleteId: string;
  name70s: string;
  name00s: string;
  position: string;
  rosterGroup?: RosterGroup;
  otherClub: string;
  kind: "definitivo" | "emp." | "VE" | "Base" | "ret. emp." | "devolvido" | "aposentadoria";
}

export interface WorldDbState {
  athletes: WorldAthlete[];
  ogolClubMap: Record<string, string>;
  ogolAthleteMap: Record<string, string>;
  globalSumulas: Record<string, Sumula>;
}

/** De-Para base Ogol -> Simulador. */
export const OGOL_CLUB_ALIASES: Record<string, string> = {
  "santos fc": "Santos", "se palmeiras": "Palmeiras", "sc corinthians paulista": "Corinthians",
  "são paulo fc": "São Paulo", "cr flamengo": "Flamengo", "cr vasco da gama": "Vasco",
  "fluminense fc": "Fluminense", "botafogo fr": "Botafogo-RJ", "cruzeiro ec": "Cruzeiro",
  "clube atlético mineiro": "Atlético-MG", "sc internacional": "Internacional", "grêmio fbpa": "Grêmio",
  "clube atlético paranaense": "Atlético-PR", "coritiba fbc": "Coritiba", "ec bahia": "Bahia",
  "ec vitória": "Vitória", "sport club do recife": "Sport", "santa cruz fc": "Santa Cruz",
  "clube náutico capibaribe": "Náutico", "ceará sc": "Ceará", "fortaleza ec": "Fortaleza",
  "goiás ec": "Goiás", "aa ponte preta": "Ponte Preta", "guarani fc": "Guarani",
  "associação portuguesa de desportos": "Portuguesa", "ad são caetano": "São Caetano",
  "criciúma ec": "Criciúma", "figueirense fc": "Figueirense", "avaí fc": "Avaí",
  "paraná clube": "Paraná", "américa fc (rn)": "América-RN", "américa mineiro": "América Mineiro",
  "river-pi": "River-PI", "ríver-pi": "River-PI", "river atlético clube": "River-PI", "ríver atlético clube": "River-PI",
  "real madrid cf": "Real Madrid", "fc barcelona": "Barcelona", "sevilla fc": "Sevilla",
  "valencia cf": "Valencia", "club atlético de madrid": "Atlético de Madrid",
  "fc internazionale": "Internazionale", "ac milan": "Milan", "as roma": "Roma",
  "juventus fc": "Juventus", "ss lazio": "Lazio", "acf fiorentina": "Fiorentina",
  "manchester united fc": "Manchester United", "chelsea fc": "Chelsea", "liverpool fc": "Liverpool",
  "arsenal fc": "Arsenal", "tottenham hotspur fc": "Tottenham", "manchester city fc": "Manchester City",
  "olympique lyonnais": "Lyon", "olympique de marseille": "Olympique de Marseille",
  "paris saint-germain fc": "Paris Saint-Germain", "fc girondins de bordeaux": "Bordeaux",
  "fc bayern münchen": "Bayern de Munique", "sv werder bremen": "Werder Bremen",
  "fc schalke 04": "Schalke 04", "borussia dortmund": "Borussia Dortmund",
  "fc porto": "Porto", "sl benfica": "Benfica", "sporting cp": "Sporting",
  "psv eindhoven": "PSV", "afc ajax": "Ajax", "feyenoord rotterdam": "Feyenoord",
  "ca boca juniors": "Boca Juniors", "ca river plate": "River Plate",
  "ca independiente": "Independiente", "racing club": "Racing", "ca san lorenzo": "San Lorenzo",
};

const CM_LINE_ORDER: CmLine[] = ["GK", "D", "DM", "M", "AM", "A", "PL"];
const CM_SIDE_ORDER: CmSide[] = ["D", "E", "C"];

export function formatCmPosition(lines: CmLine[], sides: CmSide[], fallback = ""): string {
  if (!lines.length) return fallback;
  const sortedLines = [...new Set(lines)].sort((a, b) => CM_LINE_ORDER.indexOf(a) - CM_LINE_ORDER.indexOf(b));
  const sortedSides = [...new Set(sides)].sort((a, b) => CM_SIDE_ORDER.indexOf(a) - CM_SIDE_ORDER.indexOf(b));
  const linePart = sortedLines.join("/");
  const sidePart = sortedLines.includes("GK") ? "" : sortedSides.join("");
  return sidePart ? `${linePart} ${sidePart}` : linePart;
}

export function sectorFromCmLines(lines: CmLine[]): Sector {
  if (lines.includes("GK")) return "G";
  if (lines.includes("D") || lines.includes("DM")) return "D";
  if (lines.includes("A") || lines.includes("AM") || lines.includes("PL")) return "A";
  return "M";
}

export function suggestRosterGroup(lines: CmLine[], sides: CmSide[]): RosterGroup {
  if (lines.includes("GK")) return "G";
  if (lines.includes("D")) {
    if (sides.includes("D") && !sides.includes("C") && !sides.includes("E")) return "LD";
    if (sides.includes("E") && !sides.includes("C") && !sides.includes("D")) return "LE";
    return "Z";
  }
  if (lines.includes("DM")) return "V";
  if (lines.includes("AM")) return "M";
  if (lines.includes("M")) return "MC";
  if (lines.includes("A") || lines.includes("PL")) return "A";
  return "MC";
}

export function rosterGroupOf(ath: WorldAthlete): RosterGroup {
  if (ath.rosterGroup) return ath.rosterGroup;
  return suggestRosterGroup(ath.cmLines, ath.cmSides);
}

const WORLD_DB_KEY = "santos-sim-worlddb-v1";
let persistTimer: ReturnType<typeof setTimeout> | null = null;

export function persistWorldDb(wdb: WorldDbState) {
  if (typeof localStorage === "undefined") return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      localStorage.setItem(WORLD_DB_KEY, JSON.stringify(wdb));
    } catch {}
  }, 200);
}

export function athleteDisplayInfo(ath: WorldAthlete, slot?: WorldCareerSlot): { label: string; isPending: boolean; isLoaned: boolean } {
  const n70 = (slot?.paralelo70s ?? ath.name70s ?? "").trim();
  const n00 = (slot?.paralelo00s ?? ath.name00s ?? "").trim();
  const isPending = !n00;
  const isLoaned = slot?.origin === "emp.";
  return { label: n00 || n70 || "—", isPending, isLoaned };
}

export function ensureWorldDb(s: State): WorldDbState {
  const ext = s as State & { worldDb?: WorldDbState };
  if (!ext.worldDb || ext.worldDb.athletes.length === 0) {
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(WORLD_DB_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as WorldDbState;
        if (parsed && Array.isArray(parsed.athletes) && parsed.athletes.length > 0) {
          let changed = false;
          for (const ath of parsed.athletes) {
            for (const slot of ath.career) {
              if (slot.club === "Ríver-PI") { slot.club = "River-PI"; changed = true; }
              if (slot.parentClub === "Ríver-PI") { slot.parentClub = "River-PI"; changed = true; }
            }
          }
          ext.worldDb = parsed;
          if (changed) persistWorldDb(parsed);
        }
      }
    } catch {}
  }
  if (!ext.worldDb) {
    ext.worldDb = { athletes: [], ogolClubMap: {}, ogolAthleteMap: {}, globalSumulas: {} };
  }
  return ext.worldDb;
}
const CANONICAL_CLUB_MAP: Record<string, string> = {
  "Atlético-MG": "Atlético Mineiro",
  "Atlético MG": "Atlético Mineiro",
  "Atlético-PR": "Atlético Paranaense",
  "Atlético PR": "Atlético Paranaense",
  "Atlético-GO": "Atlético Goianiense",
  "Atlético GO": "Atlético Goianiense",
  "América-MG": "América Mineiro",
  "América MG": "América Mineiro",
  "Botafogo-RJ": "Botafogo",
  "Vila Nova-GO": "Vila Nova",
  "Desportiva-ES": "Desportiva Ferroviária",
  "Brasil de Pelotas": "GE Brasil",
  "Sampaio Corrêa-MA": "Sampaio Corrêa",
  "Caxias-RS": "Caxias",
  "Serra-ES": "Serra",
  "Sergipe-SE": "Sergipe",
  "Potiguar Mossoró-RN": "Potiguar",
  "Potiguar-RN": "Potiguar",
  "Itabaiana-SE": "Itabaiana",
  "Ríver-PI": "River-PI",
  "Etti Jundiaí": "Paulista",
  "Bragantino-SP": "Bragantino",
  "ABC-RN": "ABC",
  "America": "América-RJ",
  "Castanhal-PA": "Castanhal",
  "Picos-PI": "Picos",
  "São José-SP": "São José",
  "Audax-RJ": "Ceres",
  "Mesquita-RJ": "Mesquita",
  "Duque de Caxias": "Duque Caxiense",
  "Amadense-SE B": "Riachuelo-SE",
  "Guarani-VA": "Guarani V. Aires",
  "Guarany Bagé": "Guarany de Bagé",
  "Inter-SM": "Inter SM",
  "America-RJ": "América-RJ",
  "Portuguesa-SP": "Portuguesa",
  "Corinthians-SP": "Corinthians",
  "Palmeiras-SP": "Palmeiras",
  "Santos-SP": "Santos",
  "São Paulo-SP": "São Paulo",
  "Flamengo-RJ": "Flamengo",
  "Vasco-RJ": "Vasco",
  "Fluminense-RJ": "Fluminense",
  "Cruzeiro-MG": "Cruzeiro",
  "Grêmio-RS": "Grêmio",
  "Internacional-RS": "Internacional",
  "Coritiba-PR": "Coritiba",
  "Paraná-PR": "Paraná",
  "Bahia-BA": "Bahia",
  "Vitória-BA": "Vitória",
  "Sport-PE": "Sport",
  "Náutico-PE": "Náutico",
  "Santa Cruz-PE": "Santa Cruz",
  "Ceará-CE": "Ceará",
  "Fortaleza-CE": "Fortaleza",
  "Goiás-GO": "Goiás",
  "Remo-PA": "Remo",
  "Paysandu-PA": "Paysandu",
  "Guarani-SP": "Guarani",
  "Ponte Preta-SP": "Ponte Preta",
  "São Caetano-SP": "São Caetano",
  "Juventude-RS": "Juventude",
  "Figueirense-SC": "Figueirense",
  "Criciúma-SC": "Criciúma",
  "Avaí-SC": "Avaí",
  "Joinville-SC": "Joinville",
  "Londrina-PR": "Londrina",
  "CRB-AL": "CRB",
  "CSA-AL": "CSA",
  "Gama-DF": "Gama",
};

export function canonicalClubName(raw: string): string {
  const clean = raw.replace(/\s+/g, " ").trim();
  return CANONICAL_CLUB_MAP[clean] ?? clean;
}

const ALL_27_STATE_CODES = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO",
  "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR",
  "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
];

const DUPLICATE_FIX_MAP: Record<string, string> = {
  "Audax-RJ": "Ceres",
  "Amadense-SE B": "Riachuelo-SE",
  "São José-CS": "São José",
  "XV Piracicaba": "XV de Piracicaba",
  "Duque de Caxias": "Duque Caxiense",
  "Mesquita-RJ": "Mesquita",
  "Castanhal-PA": "Castanhal",
  "Picos-PI": "Picos",
  "Brasil de Pelotas": "GE Brasil",
  "Vila Nova-GO": "Vila Nova",
  "Sampaio Corrêa-MA": "Sampaio Corrêa",
  "Atlético-PR": "Atlético Paranaense",
  "ABC-RN": "ABC",
};

function sanitizeClub2000(raw: string): string {
  const c = canonicalClubName(raw);
  return DUPLICATE_FIX_MAP[c] ?? DUPLICATE_FIX_MAP[raw] ?? c;
}

const FULL_UF_MAP: Record<string, string> = {
  "Atlético Mineiro": "MG", "América Mineiro": "MG", "Cruzeiro": "MG", "Villa Nova-MG": "MG",
  "Democrata-GV": "MG", "Mamoré": "MG", "Rio Branco de Andradas": "MG", "Ipatinga": "MG",
  "URT": "MG", "Uberlândia": "MG", "Caldense": "MG", "Guarani-MG": "MG", "Atlético-TC": "MG", "América-TO": "MG",
  "Atl. Três Corações": "MG", "Minas Futebol": "MG", "Tupi": "MG", "Valeriodoce": "MG", "Uberaba": "MG",
  "Atlético Paranaense": "PR", "Coritiba": "PR", "Paraná": "PR", "Londrina": "PR",
  "Prudentópolis": "PR", "Matsubara": "PR", "Toledo": "PR", "Nacional-PR": "PR", "Nacional PR": "PR",
  "Operário-PR": "PR", "Operário Ferroviário": "PR", "Portuguesa Londrinense": "PR",
  "Roma Apucarana": "PR", "Apucarana": "PR", "Engenheiro Beltrão": "PR", "Francisco Beltrão": "PR",
  "Auritânia PR": "PR", "Rio Branco-PR": "PR", "Malutrom": "PR", "União Bandeirante": "PR", "Ponta Grossa": "PR", "Adap": "PR",
  "Internacional": "RS", "Grêmio": "RS", "Juventude": "RS", "Caxias": "RS", "GE Brasil": "RS",
  "15 de Novembro": "RS", "Esportivo": "RS", "Santa Cruz-RS": "RS", "Bagé": "RS", "Gaúcho": "RS",
  "Guarani V. Aires": "RS", "Guarany de Bagé": "RS", "Inter SM": "RS", "Passo Fundo": "RS",
  "Pelotas": "RS", "Veranópolis": "RS", "Rio Grande": "RS", "Santo Ângelo": "RS", "São Luiz": "RS",
  "Avenida": "RS", "Novo Hamburgo": "RS", "Palmeirense": "RS", "Taquariense": "RS",
  "Botafogo": "RJ", "Flamengo": "RJ", "Fluminense": "RJ", "Vasco": "RJ", "Bangu": "RJ",
  "Americano": "RJ", "Olaria": "RJ", "Itaperuna": "RJ", "Cardoso Moreira": "RJ", "Ceres": "RJ",
  "Duque Caxiense": "RJ", "Mesquita": "RJ", "Macaé": "RJ", "Nova Iguaçu": "RJ", "CFZ-RJ": "RJ",
  "Cabofriense": "RJ", "Portuguesa-RJ": "RJ", "Barreira": "RJ", "Bonsucesso": "RJ", "Goytacaz": "RJ",
  "Volta Redonda": "RJ", "Campo Grande-RJ": "RJ", "São Cristóvão": "RJ", "Cosmos-RJ": "RJ", "Internacional-RJ": "RJ",
  "Potiguar": "RN", "ABC": "RN", "América-RN": "RN",
  "Desportiva Ferroviária": "ES", "Serra": "ES",
  "Vila Nova": "GO", "Goiás": "GO", "Atlético Goianiense": "GO", "Anapolina": "GO", "Goiânia": "GO",
  "Sampaio Corrêa": "MA", "Moto Club": "MA", "Sergipe": "SE", "Itabaiana": "SE",
  "Unibol Pernambuco": "PE", "Santa Cruz": "PE", "Sport": "PE", "Náutico": "PE",
  "Castanhal": "PA", "Remo": "PA", "Paysandu": "PA", "Tuna Luso": "PA",
  "São Raimundo-AM": "AM", "Rio Negro-AM": "AM", "Ypiranga-AP": "AP",
  "Picos": "PI", "River-PI": "PI", "Juventude-MT": "MT", "Botafogo-PB": "PB", "CSA": "AL", "CRB": "AL",
  "Lages SC": "SC", "Figueirense": "SC", "Criciúma": "SC", "Avaí": "SC", "Joinville": "SC",
  "Atlético Sorocaba": "SP", "Catanduvense": "SP", "Linense": "SP", "XV de Piracicaba": "SP",
  "Bragantino": "SP", "São Caetano": "SP", "Paulista": "SP", "São José": "SP", "Ituano": "SP",
  "Juventus-SP": "SP", "União São João": "SP", "Botafogo-SP": "SP", "Grêmio Barueri": "SP",
  "Brasiliense": "DF", "CENE": "MS",
};

function resolveBrazilUf(raw: string): string {
  const c = sanitizeClub2000(raw);
  const direct = FULL_UF_MAP[c] ?? FULL_UF_MAP[raw] ?? stateOf(c) ?? stateOf(raw);
  if (direct) return direct;
  const suffix = c.match(/-([A-Z]{2})$/)?.[1];
  if (suffix && ALL_27_STATE_CODES.includes(suffix)) return suffix;
  return "";
}

let cachedStateRef: unknown = null;
let cachedStateStruct: Record<string, { a1: string[]; a2: string[]; a3: string[] }> | null = null;
let cachedKnownClubsRef: unknown = null;
let cachedKnownClubsList: string[] | null = null;

export function buildExactStateStructure(s: State): Record<string, { a1: string[]; a2: string[]; a3: string[] }> {
  if (cachedStateRef === s.participants && cachedStateStruct) return cachedStateStruct;
  const extP = s.participants as typeof s.participants & {
    stateSecondLeagues?: Record<string, string[]>;
    paulistaA3?: string[];
  };
  const customA1 = s.participants.stateLeagues ?? {};
  const fallbackA1 = ensureStateLeagues(s.participants);
  const customA2 = extP.stateSecondLeagues ?? {};
  const fallbackA2 = ensureStateSecondDivisions(s.participants);

  const nationalAll = [
    ...s.participants.sa,
    ...s.participants.sb,
    ...s.participants.scReleg,
    ...s.participants.scReps.map((r) => r.team),
  ].map(sanitizeClub2000);

  const out: Record<string, { a1: string[]; a2: string[]; a3: string[] }> = {};

  for (const uf of ALL_27_STATE_CODES) {
    const targetA1 = uf === "SP" ? 16 : uf === "RJ" || uf === "MG" ? 12 : 8;
    const natInUf = nationalAll.filter((c) => resolveBrazilUf(c) === uf);
    const rawA1 = (uf === "SP" ? s.participants.pau : customA1[uf]) ?? fallbackA1[uf] ?? [];
    const rawA2 = customA2[uf]?.length === 16 ? customA2[uf]! : (fallbackA2[uf] ?? []);

    const poolA1 = [...new Set([...natInUf, ...rawA1, ...(fallbackA1[uf] ?? []), ...rawA2].map(sanitizeClub2000))]
      .filter((c) => c && c !== "TBD" && !/\s+B$/.test(c));
    const a1 = poolA1.slice(0, targetA1);
    const used = new Set(a1);

    const poolA2 = [...new Set([...rawA2, ...(fallbackA2[uf] ?? []), ...(fallbackA1[uf] ?? [])].map(sanitizeClub2000))]
      .filter((c) => c && c !== "TBD" && !/\s+B$/.test(c) && !used.has(c));
    const a2 = poolA2.slice(0, 16);
    a2.forEach((c) => used.add(c));

    let a3: string[] = [];
    if (uf === "SP") {
      const rawA3 = extP.paulistaA3?.length === 16 ? extP.paulistaA3 : ensurePaulistaA3(s.participants);
      const poolA3 = [...new Set(rawA3.map(sanitizeClub2000))]
        .filter((c) => c && c !== "TBD" && !/\s+B$/.test(c) && !used.has(c));
      a3 = poolA3.slice(0, 16);
    }

    out[uf] = { a1, a2, a3 };
  }
  cachedStateRef = s.participants;
  cachedStateStruct = out;
  return out;
}

export function allKnownClubs(s: State): string[] {
  if (cachedKnownClubsRef === s.participants && cachedKnownClubsList) return cachedKnownClubsList;
  const byUf = buildExactStateStructure(s);
  const brClubs = Object.values(byUf).flatMap((st) => [...st.a1, ...st.a2, ...st.a3]);
  const set = new Set<string>([
    ...brClubs.map(canonicalClubName),
    ...ALL_FOREIGN_LEAGUES.flatMap((l) => [...l.divA, ...l.divB]),
  ]);
  const list = [...set].filter((c) => c && c !== "TBD" && c !== "Ríver-PI").sort((a, b) => a.localeCompare(b, "pt-BR"));
  cachedKnownClubsRef = s.participants;
  cachedKnownClubsList = list;
  return list;
}

function foldClubStr(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function resolveOgolClub(s: State, rawName: string): { club: string | null; unmatched: string } {
  const clean = rawName.replace(/\s+/g, " ").trim();
  if (!clean) return { club: null, unmatched: "" };
  const wdb = ensureWorldDb(s);
  const key = clean.toLowerCase();
  const keyFold = foldClubStr(clean);
  if (wdb.ogolClubMap[key]) return { club: wdb.ogolClubMap[key]!, unmatched: "" };
  if (wdb.ogolClubMap[keyFold]) return { club: wdb.ogolClubMap[keyFold]!, unmatched: "" };
  if (OGOL_CLUB_ALIASES[key]) return { club: OGOL_CLUB_ALIASES[key]!, unmatched: "" };
  if (OGOL_CLUB_ALIASES[keyFold]) return { club: OGOL_CLUB_ALIASES[keyFold]!, unmatched: "" };
  const known = allKnownClubs(s);
  const exact = known.find((c) => foldClubStr(c) === keyFold);
  if (exact) return { club: exact, unmatched: "" };
  const base = keyFold.replace(/-[a-z]{2}$/, "").replace(/\b(fc|ec|sc|ac|ca|cd|cf|cr|se|aa|ad)\b/g, "").trim();
  const fuzzy = known.find((c) => foldClubStr(c).replace(/-[a-z]{2}$/, "").trim() === base);
  if (fuzzy) return { club: fuzzy, unmatched: "" };
  return { club: null, unmatched: clean };
}

export function clubLocationInfo(club: string, s?: State): { country: string; continent: string; state: string; division: string } {
  if (club === "(Sem Clube)") return { country: "—", continent: "—", state: "—", division: "Livre" };
  const fCode = foreignCountryOf(club);
  if (fCode) {
    const spec = FOREIGN_LEAGUE_MAP[fCode];
    const div = spec?.divA.includes(club) ? "1ª Divisão" : spec?.divB.includes(club) ? "2ª Divisão" : "Nacional";
    return { country: spec?.name ?? fCode, continent: spec?.region ?? "FIFA", state: "—", division: div };
  }
  const canonical = sanitizeClub2000(club);
  let uf = resolveBrazilUf(canonical);
  if (!uf && s) {
    const byUf = buildExactStateStructure(s);
    for (const [code, st] of Object.entries(byUf)) {
      if (st.a1.includes(canonical) || st.a2.includes(canonical) || st.a3.includes(canonical)) {
        uf = code;
        break;
      }
    }
  }
  return { country: "Brasil", continent: "CONMEBOL", state: uf || "—", division: "Brasil" };
}

export function clubDivisionInState(s: State, club: string): string {
  if (club === "(Sem Clube)") return "Livre";
  const canonical = sanitizeClub2000(club);
  if (s.participants.sa.map(sanitizeClub2000).includes(canonical)) return "Série A";
  if (s.participants.sb.map(sanitizeClub2000).includes(canonical)) return "Série B";
  if ([...s.participants.scReleg, ...s.participants.scReps.map((r) => r.team)].map(sanitizeClub2000).includes(canonical)) return "Série C";
  const fCode = foreignCountryOf(club);
  if (fCode) {
    const spec = FOREIGN_LEAGUE_MAP[fCode];
    if (spec?.divA.includes(club)) return "1ª Divisão";
    if (spec?.divB.includes(club)) return "2ª Divisão";
    return "Nacional";
  }
  const byUf = buildExactStateStructure(s);
  for (const st of Object.values(byUf)) {
    if (st.a1.includes(canonical)) return "Estadual A1";
    if (st.a2.includes(canonical)) return "Estadual A2";
    if (st.a3.includes(canonical)) return "Estadual A3";
  }
  return "Estadual A2";
}

export function sumulaForFixture(s: State, fixtureId: string): Sumula | undefined {
  return s.sumulas[fixtureId] ?? ensureWorldDb(s).globalSumulas[fixtureId];
}

export function saveGlobalSumula(s: State, fixtureId: string, sm: Sumula) {
  const f = s.fixtures.find((x) => x.id === fixtureId);
  if (f && (f.home === "Santos" || f.away === "Santos")) {
    s.sumulas[fixtureId] = normalizeSumula(sm);
  } else {
    ensureWorldDb(s).globalSumulas[fixtureId] = normalizeSumula(sm);
  }
}

export function clubSemesterRoster(s: State, club: string, year: number, semester: Semester): {
  roster: Array<{ athlete: WorldAthlete; slot: WorldCareerSlot; isLoanedIn: boolean; missingParallel: boolean; signedFrom?: string; isLoanReturn?: boolean }>;
  loanedOut: Array<{ athlete: WorldAthlete; slot: WorldCareerSlot }>;
  transfers: WorldTransferRow[];
} {
  const wdb = ensureWorldDb(s);
  const roster: Array<{ athlete: WorldAthlete; slot: WorldCareerSlot; isLoanedIn: boolean; missingParallel: boolean; signedFrom?: string; isLoanReturn?: boolean }> = [];
  const loanedOut: Array<{ athlete: WorldAthlete; slot: WorldCareerSlot }> = [];
  const transfers: WorldTransferRow[] = [];

  const prevYear = semester === 1 ? year - 1 : year;
  const prevSem: Semester = semester === 1 ? 2 : 1;

  const slotAt = (ath: WorldAthlete, y: number, sem: Semester): WorldCareerSlot | undefined => {
    const exact = ath.career.find((c) => c.year === y && c.semester === sem);
    if (exact) return exact;
    const prior = [...ath.career]
      .filter((c) => c.year < y || (c.year === y && c.semester < sem))
      .sort((a, b) => b.year - a.year || b.semester - a.semester)[0];
    if (!prior) return undefined;
    // Se não há registro no ano atual ou posterior, o atleta encerrou a carreira ao final do ano do último registro
    const hasRecordInOrAfterYear = ath.career.some((c) => c.year >= y);
    if (!hasRecordInOrAfterYear) return undefined;
    return {
      ...prior,
      year: y,
      semester: sem,
      origin: prior.origin === "emp." ? "emp." : prior.origin === "Base" ? "Base" : "",
      ...(prior.origin === "emp." && prior.parentClub ? { parentClub: prior.parentClub } : {}),
    };
  };

  for (const ath of wdb.athletes) {
    const cur = slotAt(ath, year, semester);
    const prev = slotAt(ath, prevYear, prevSem);
    const n70 = (cur?.paralelo70s ?? ath.name70s).trim();
    const n00 = (cur?.paralelo00s ?? ath.name00s).trim();
    const p70 = (prev?.paralelo70s ?? ath.name70s).trim();
    const p00 = (prev?.paralelo00s ?? ath.name00s).trim();
    const missingParallel = !n00;

    const prevOwnerClub = prev?.origin === "emp." && prev.parentClub ? prev.parentClub : prev?.club;
    const boughtAfterLoanHere = Boolean(
      cur && prev && cur.club === club && prev.club === club &&
      prev.origin === "emp." && prev.parentClub && cur.origin !== "emp." && cur.origin !== "Base"
    );

    if (cur && cur.club === club && cur.origin !== "Base") {
      const isLoanedIn = cur.origin === "emp.";
      const promotedFromBase = Boolean(prev && prev.club === club && prev.origin === "Base");
      const effectiveSlot: WorldCareerSlot = promotedFromBase && !cur.origin ? { ...cur, origin: "Base" } : cur;
      const isNewArrival = !prev || prev.club !== club || promotedFromBase || boughtAfterLoanHere;
      const wasLoanedToPrev = Boolean(prev && prev.origin === "emp." && prev.parentClub === club);
      const realOriginClub = prevOwnerClub && prevOwnerClub !== "(Sem Clube)" ? prevOwnerClub : "";
      const signedFrom = boughtAfterLoanHere
        ? prev!.parentClub!
        : isNewArrival && !promotedFromBase
          ? (isLoanedIn ? (cur.parentClub || realOriginClub) : wasLoanedToPrev ? prev!.club : realOriginClub)
          : undefined;

      roster.push({ athlete: ath, slot: effectiveSlot, isLoanedIn, missingParallel, ...(signedFrom ? { signedFrom } : {}), ...(wasLoanedToPrev ? { isLoanReturn: true } : {}) });

      if (boughtAfterLoanHere && club !== "(Sem Clube)") {
        transfers.push({
          year, semester, direction: "out", athleteId: ath.id, name70s: p70 || "—", name00s: p00 || "",
          position: ath.cmPosText || ath.sector, otherClub: prev!.parentClub!, kind: "devolvido",
        });
        transfers.push({
          year, semester, direction: "in", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
          position: ath.cmPosText || ath.sector, otherClub: prev!.parentClub!, kind: "definitivo",
        });
      } else if (isNewArrival && club !== "(Sem Clube)") {
        transfers.push({
          year, semester, direction: "in", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
          position: ath.cmPosText || ath.sector, rosterGroup: rosterGroupOf(ath),
          otherClub: promotedFromBase ? "Base" : isLoanedIn ? (cur.parentClub || realOriginClub || "Base / Livre") : wasLoanedToPrev ? prev!.club : (realOriginClub || "Base / Livre"),
          kind: promotedFromBase ? "Base" : isLoanedIn ? "emp." : wasLoanedToPrev ? "ret. emp." : cur.origin === "VE" ? "VE" : "definitivo",
        });
      }
    }

    if (cur && cur.parentClub === club && cur.club !== club) {
      loanedOut.push({ athlete: ath, slot: cur });
      if (prev && prev.origin === "emp." && prev.parentClub === club && prev.club !== cur.club) {
        transfers.push({
          year, semester, direction: "in", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
          position: ath.cmPosText || ath.sector, rosterGroup: rosterGroupOf(ath), otherClub: prev.club, kind: "ret. emp.",
        });
        transfers.push({
          year, semester, direction: "out", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
          position: ath.cmPosText || ath.sector, rosterGroup: rosterGroupOf(ath), otherClub: cur.club, kind: "emp.",
        });
      }
    }

    if (prev && prev.origin === "emp." && prev.parentClub === club && cur && cur.club !== club && cur.parentClub !== club && club !== "(Sem Clube)") {
      transfers.push({
        year, semester, direction: "in", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
        position: ath.cmPosText || ath.sector, rosterGroup: rosterGroupOf(ath), otherClub: prev.club, kind: "ret. emp.",
      });
      transfers.push({
        year, semester, direction: "out", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
        position: ath.cmPosText || ath.sector, rosterGroup: rosterGroupOf(ath), otherClub: cur.club || "(Sem Clube)", kind: cur.origin === "emp." ? "emp." : "definitivo",
      });
    }

    if (prev && prev.club === club && prev.origin !== "Base" && (!cur || cur.club !== club) && club !== "(Sem Clube)") {
      const wasLoanedHere = prev.origin === "emp." && Boolean(prev.parentClub);
      const retired = !cur;
      transfers.push({
        year, semester, direction: "out", athleteId: ath.id, name70s: p70 || "—", name00s: p00 || "",
        position: ath.cmPosText || ath.sector, rosterGroup: rosterGroupOf(ath),
        otherClub: retired ? "Aposentadoria" : wasLoanedHere ? prev.parentClub! : (cur.club || "(Sem Clube)"),
        kind: retired ? "aposentadoria" : wasLoanedHere ? "devolvido" : cur.origin === "emp." ? "emp." : "definitivo",
      });
    }
  }
  const SECTOR_ORDER: RosterGroup[] = ["G", "LD", "Z", "LE", "V", "MC", "M", "A"];
  transfers.sort((a, b) => {
    const sa = SECTOR_ORDER.indexOf(a.rosterGroup ?? "MC");
    const sb = SECTOR_ORDER.indexOf(b.rosterGroup ?? "MC");
    if (sa !== sb) return sa - sb;
    return (a.name00s || a.name70s).localeCompare(b.name00s || b.name70s, "pt-BR");
  });
  return { roster, loanedOut, transfers };
}

export function clubAllFixtures(s: State, club: string): Fixture[] {
  const hist = s.history.flatMap((h) => h.fixtures.filter((f) => f.played && !f.skipped && (f.home === club || f.away === club)));
  const cur = s.fixtures.filter((f) => f.played && !f.skipped && (f.home === club || f.away === club));
  return [...hist, ...cur];
}

export function clubVersusStats(s: State, club: string) {
  const fx = clubAllFixtures(s, club);
  const map = new Map<string, { opp: string; j: number; v: number; e: number; d: number; gp: number; gc: number; goalsByPlayer: Record<string, number> }>();
  for (const f of fx) {
    const isH = f.home === club;
    const opp = isH ? f.away : f.home;
    const gf = (isH ? f.hg : f.ag) ?? 0;
    const ga = (isH ? f.ag : f.hg) ?? 0;
    const row = map.get(opp) ?? { opp, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, goalsByPlayer: {} };
    row.j++; row.gp += gf; row.gc += ga;
    if (gf > ga) row.v++; else if (gf < ga) row.d++; else row.e++;
    const sm = sumulaForFixture(s, f.id);
    if (sm) {
      const n = normalizeSumula(sm);
      for (const [pid, g] of Object.entries(n.goals)) {
        row.goalsByPlayer[pid] = (row.goalsByPlayer[pid] ?? 0) + g;
      }
    }
    map.set(opp, row);
  }
  return [...map.values()].sort((a, b) => b.j - a.j || b.v - a.v || a.opp.localeCompare(b.opp, "pt-BR"));
}
