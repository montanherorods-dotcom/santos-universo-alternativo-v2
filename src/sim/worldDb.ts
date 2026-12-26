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
  origin?: "" | "emp." | "VE";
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

export interface WorldTransferRow {
  year: number;
  semester: Semester;
  direction: "in" | "out";
  athleteId: string;
  name70s: string;
  name00s: string;
  position: string;
  otherClub: string;
  kind: "definitivo" | "emp." | "VE" | "ret. emp." | "devolvido";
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
  "paraná clube": "Paraná", "américa fc (rn)": "América-RN", "américa mineiro": "América-MG",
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

export function persistWorldDb(wdb: WorldDbState) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(WORLD_DB_KEY, JSON.stringify(wdb));
    }
  } catch {}
}

export function athleteDisplayInfo(ath: WorldAthlete, slot?: WorldCareerSlot): { label: string; isPending: boolean; isLoaned: boolean } {
  const n70 = (slot?.paralelo70s ?? ath.name70s ?? "").trim();
  const n00 = (slot?.paralelo00s ?? ath.name00s ?? "").trim();
  const isPending = !n00;
  const isLoaned = slot?.origin === "emp." || Boolean(slot?.parentClub && slot.parentClub !== slot.club);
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
          ext.worldDb = parsed;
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

export function allKnownClubs(s: State): string[] {
  const extP = s.participants as typeof s.participants & {
    stateSecondLeagues?: Record<string, string[]>;
    paulistaA3?: string[];
  };
  const customA2 = extP.stateSecondLeagues ?? {};
  const fallbackA2 = ensureStateSecondDivisions(s.participants);
  const allA2Clubs = Object.keys({ ...fallbackA2, ...customA2 }).flatMap((uf) =>
    customA2[uf]?.length === 16 ? customA2[uf]! : (fallbackA2[uf] ?? []),
  );
  const allA3Clubs = extP.paulistaA3?.length === 16 ? extP.paulistaA3 : ensurePaulistaA3(s.participants);

  const rawList = [
    ...s.participants.sa, ...s.participants.sb, ...s.participants.scReleg,
    ...s.participants.scReps.map((r) => r.team),
    ...s.participants.pau, ...s.participants.lib, ...s.participants.mer, ...s.participants.merPre,
    ...Object.values(s.participants.stateLeagues ?? {}).flat(),
    ...Object.values(ensureStateLeagues(s.participants)).flat(),
    ...allA2Clubs,
    ...allA3Clubs,
    ...ALL_FOREIGN_LEAGUES.flatMap((l) => [...l.divA, ...l.divB]),
  ];
  const set = new Set<string>();
  for (const c of rawList) {
    const norm = canonicalClubName(c);
    if (norm && norm !== "TBD" && !/\s+B$/.test(norm)) set.add(norm);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function resolveOgolClub(s: State, rawName: string): { club: string | null; unmatched: string } {
  const clean = rawName.replace(/\s+/g, " ").trim();
  if (!clean) return { club: null, unmatched: "" };
  const wdb = ensureWorldDb(s);
  const key = clean.toLowerCase();
  if (wdb.ogolClubMap[key]) return { club: wdb.ogolClubMap[key]!, unmatched: "" };
  if (OGOL_CLUB_ALIASES[key]) return { club: OGOL_CLUB_ALIASES[key]!, unmatched: "" };
  const known = allKnownClubs(s);
  const exact = known.find((c) => c.toLowerCase() === key);
  if (exact) return { club: exact, unmatched: "" };
  const base = key.replace(/-[a-z]{2}$/, "").replace(/\b(fc|ec|sc|ac|ca|cd|cf|cr|se|aa|ad)\b/g, "").trim();
  const fuzzy = known.find((c) => c.toLowerCase().replace(/-[a-z]{2}$/, "").trim() === base);
  if (fuzzy) return { club: fuzzy, unmatched: "" };
  return { club: null, unmatched: clean };
}

const EXTRA_UF_MAP: Record<string, string> = {
  "Atlético Mineiro": "MG", "América Mineiro": "MG", "Cruzeiro": "MG", "Villa Nova-MG": "MG",
  "Atlético Paranaense": "PR", "Coritiba": "PR", "Paraná": "PR", "Londrina": "PR", "Prudentópolis": "PR", "Matsubara": "PR",
  "Potiguar": "RN", "ABC": "RN", "América-RN": "RN",
  "Desportiva Ferroviária": "ES", "Serra": "ES",
  "Vila Nova": "GO", "Goiás": "GO", "Atlético Goianiense": "GO", "Anapolina": "GO", "Goiânia": "GO",
  "Botafogo": "RJ", "Flamengo": "RJ", "Fluminense": "RJ", "Vasco": "RJ", "Bangu": "RJ", "Americano": "RJ", "Olaria": "RJ",
  "GE Brasil": "RS", "Caxias": "RS", "Juventude": "RS", "Grêmio": "RS", "Internacional": "RS",
  "Sampaio Corrêa": "MA", "Moto Club": "MA",
  "Sergipe": "SE", "Itabaiana": "SE",
  "Unibol Pernambuco": "PE", "Santa Cruz": "PE", "Sport": "PE", "Náutico": "PE",
  "Castanhal": "PA", "Remo": "PA", "Paysandu": "PA", "Tuna Luso": "PA",
  "São Raimundo-AM": "AM", "Rio Negro-AM": "AM",
  "Ypiranga-AP": "AP", "Picos": "PI", "River-PI": "PI", "Juventude-MT": "MT", "Botafogo-PB": "PB", "CSA": "AL", "CRB": "AL",
  "Bragantino": "SP", "São Caetano": "SP", "Paulista": "SP", "Juventus-SP": "SP", "União São João": "SP", "XV de Piracicaba": "SP", "Botafogo-SP": "SP",
};

const FULL_UF_MAP: Record<string, string> = {
  "Atlético Mineiro": "MG", "América Mineiro": "MG", "Cruzeiro": "MG", "Villa Nova-MG": "MG",
  "Democrata-GV": "MG", "Mamoré": "MG", "Rio Branco de Andradas": "MG", "Ipatinga": "MG",
  "URT": "MG", "Uberlândia": "MG", "Caldense": "MG", "Guarani-MG": "MG", "Atlético-TC": "MG",
  "Atl. Três Corações": "MG", "Minas Futebol": "MG", "Tupi": "MG", "Valeriodoce": "MG", "Uberaba": "MG",
  "Atlético Paranaense": "PR", "Coritiba": "PR", "Paraná": "PR", "Londrina": "PR",
  "Prudentópolis": "PR", "Matsubara": "PR", "Toledo": "PR", "Nacional-PR": "PR", "Nacional PR": "PR",
  "Operário-PR": "PR", "Operário Ferroviário": "PR", "Portuguesa Londrinense": "PR",
  "Roma Apucarana": "PR", "Apucarana": "PR", "Engenheiro Beltrão": "PR", "Francisco Beltrão": "PR",
  "Auritânia PR": "PR", "Rio Branco-PR": "PR", "Malutrom": "PR", "União Bandeirante": "PR", "Ponta Grossa": "PR",
  "Internacional": "RS", "Grêmio": "RS", "Juventude": "RS", "Caxias": "RS", "GE Brasil": "RS",
  "15 de Novembro": "RS", "Esportivo": "RS", "Santa Cruz-RS": "RS", "Bagé": "RS", "Gaúcho": "RS",
  "Guarani V. Aires": "RS", "Guarany de Bagé": "RS", "Inter SM": "RS", "Passo Fundo": "RS",
  "Pelotas": "RS", "Veranópolis": "RS", "Rio Grande": "RS", "Santo Ângelo": "RS", "São Luiz": "RS",
  "Avenida": "RS", "Novo Hamburgo": "RS", "Palmeirense": "RS", "Taquariense": "RS",
  "Botafogo": "RJ", "Flamengo": "RJ", "Fluminense": "RJ", "Vasco": "RJ", "Bangu": "RJ",
  "Americano": "RJ", "Olaria": "RJ", "Itaperuna": "RJ", "Cardoso Moreira": "RJ", "Ceres": "RJ",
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
  "Juventus-SP": "SP", "União São João": "SP", "Botafogo-SP": "SP",
};

export function clubLocationInfo(club: string, s?: State): { country: string; continent: string; state: string; division: string } {
  if (club === "(Sem Clube)") return { country: "—", continent: "—", state: "—", division: "Livre" };
  const fCode = foreignCountryOf(club);
  if (fCode) {
    const spec = FOREIGN_LEAGUE_MAP[fCode];
    const div = spec?.divA.includes(club) ? "1ª Divisão" : spec?.divB.includes(club) ? "2ª Divisão" : "Nacional";
    return { country: spec?.name ?? fCode, continent: spec?.region ?? "FIFA", state: "—", division: div };
  }
  const canonical = canonicalClubName(club);
  let uf = FULL_UF_MAP[canonical] ?? FULL_UF_MAP[club] ?? EXTRA_UF_MAP[canonical] ?? stateOf(canonical) ?? stateOf(club);
  if (!uf && s) {
    for (const [code, list] of Object.entries(s.participants.stateLeagues ?? {})) {
      if (list.includes(canonical) || list.includes(club)) { uf = code; break; }
    }
    if (!uf) {
      const extP = s.participants as typeof s.participants & { stateSecondLeagues?: Record<string, string[]> };
      for (const [code, list] of Object.entries(extP.stateSecondLeagues ?? {})) {
        if (list.includes(canonical) || list.includes(club)) { uf = code; break; }
      }
    }
  }
  return { country: "Brasil", continent: "CONMEBOL", state: uf || "—", division: "Brasil" };
}

export function clubDivisionInState(s: State, club: string): string {
  if (club === "(Sem Clube)") return "Livre";
  if (s.participants.sa.includes(club)) return "Série A";
  if (s.participants.sb.includes(club)) return "Série B";
  if (s.participants.scReleg.includes(club) || s.participants.scReps.some((r) => r.team === club)) return "Série C";
  const fCode = foreignCountryOf(club);
  if (fCode) {
    const spec = FOREIGN_LEAGUE_MAP[fCode];
    if (spec?.divA.includes(club)) return "1ª Divisão";
    if (spec?.divB.includes(club)) return "2ª Divisão";
    return "Nacional";
  }
  const extP = s.participants as typeof s.participants & { stateSecondLeagues?: Record<string, string[]>; paulistaA3?: string[] };
  if (extP.paulistaA3?.includes(club)) return "Estadual A3";
  if (Object.values(extP.stateSecondLeagues ?? {}).some((list) => list.includes(club))) return "Estadual A2";
  if (Object.values(s.participants.stateLeagues ?? {}).some((list) => list.includes(club)) || s.participants.pau.includes(club)) return "Estadual A1";
  return "Outras / Estadual";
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
  roster: Array<{ athlete: WorldAthlete; slot: WorldCareerSlot; isLoanedIn: boolean; missingParallel: boolean; signedFrom?: string }>;
  loanedOut: Array<{ athlete: WorldAthlete; slot: WorldCareerSlot }>;
  transfers: WorldTransferRow[];
} {
  const wdb = ensureWorldDb(s);
  const roster: Array<{ athlete: WorldAthlete; slot: WorldCareerSlot; isLoanedIn: boolean; missingParallel: boolean; signedFrom?: string }> = [];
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
    if (!prior || prior.club === "(Sem Clube)") return prior;
    return {
      ...prior,
      year: y,
      semester: sem,
      origin: prior.origin === "emp." ? "emp." : "",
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

    if (cur && cur.club === club) {
      const isLoanedIn = cur.origin === "emp." || Boolean(cur.parentClub && cur.parentClub !== club);
      const isNewArrival = !prev || prev.club !== club;
      const wasLoanedToPrev = Boolean(prev && prev.origin === "emp." && prev.parentClub === club);
      const signedFrom = isNewArrival
        ? (isLoanedIn ? (cur.parentClub || prev?.club || "") : wasLoanedToPrev ? prev!.club : (prev?.club && prev.club !== "(Sem Clube)" ? prev.club : ""))
        : undefined;

      roster.push({ athlete: ath, slot: cur, isLoanedIn, missingParallel, ...(signedFrom ? { signedFrom } : {}) });

      if (isNewArrival && club !== "(Sem Clube)") {
        transfers.push({
          year, semester, direction: "in", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
          position: ath.cmPosText || ath.sector,
          otherClub: isLoanedIn ? (cur.parentClub || prev?.club || "Base / Livre") : wasLoanedToPrev ? prev!.club : (prev?.club || "Base / Livre"),
          kind: isLoanedIn ? "emp." : wasLoanedToPrev ? "ret. emp." : cur.origin === "VE" ? "VE" : "definitivo",
        });
      }
    }

    if (cur && cur.parentClub === club && cur.club !== club) {
      loanedOut.push({ athlete: ath, slot: cur });
      if (prev && prev.origin === "emp." && prev.parentClub === club && prev.club !== cur.club) {
        transfers.push({
          year, semester, direction: "in", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
          position: ath.cmPosText || ath.sector, otherClub: prev.club, kind: "ret. emp.",
        });
        transfers.push({
          year, semester, direction: "out", athleteId: ath.id, name70s: n70 || "—", name00s: n00 || "",
          position: ath.cmPosText || ath.sector, otherClub: cur.club, kind: "emp.",
        });
      }
    }

    if (prev && prev.club === club && (!cur || cur.club !== club) && club !== "(Sem Clube)") {
      const wasLoanedHere = prev.origin === "emp." && Boolean(prev.parentClub);
      const returnedToOwner = wasLoanedHere && (cur?.club === prev.parentClub || cur?.parentClub === prev.parentClub);
      transfers.push({
        year, semester, direction: "out", athleteId: ath.id, name70s: p70 || "—", name00s: p00 || "",
        position: ath.cmPosText || ath.sector,
        otherClub: returnedToOwner ? prev.parentClub! : (cur?.club || "(Sem Clube)"),
        kind: returnedToOwner ? "devolvido" : cur?.origin === "emp." ? "emp." : "definitivo",
      });
    }
  }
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
