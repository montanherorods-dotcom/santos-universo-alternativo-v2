import type { Semester, State } from "./engine";
import {
  formatCmPosition, resolveOgolClub, sectorFromCmLines,
  type CmLine, type CmSide, type WorldCareerSlot,
} from "./worldDb";

export interface ParsedClubPlayer {
  number: number;
  name: string;
  birthYear: number;
  country: string;
  cmLines: CmLine[];
  cmSides: CmSide[];
  cmPosText: string;
  isLoaned: boolean;
  ogolUrl?: string;
}

export interface ParsedClubResult {
  rawClubName: string;
  matchedClub: string | null;
  unmatchedClub: string;
  players: ParsedClubPlayer[];
}

export interface ParsedCareerRow {
  year: number;
  semester: Semester;
  rawClub: string;
  matchedClub: string | null;
  unmatchedClub: string;
  isLoan: boolean;
  rawParentClub: string;
  matchedParentClub: string | null;
  j: number;
  g: number;
}

export interface ParsedAthleteResult {
  name: string;
  birthYear: number;
  country: string;
  cmLines: CmLine[];
  cmSides: CmSide[];
  cmPosText: string;
  career: ParsedCareerRow[];
  unmatchedClubs: string[];
}

export async function fetchOgolHtml(input: string): Promise<string> {
  const raw = input.trim();
  if (!/^https?:\/\//i.test(raw) && raw.length > 40) return raw;

  const jinaUrl = ["https:/", "r.jina.ai", raw].join("/");
  const allOriginsUrl = `https://allorigins.win{encodeURIComponent(raw)}`;
  const corsProxyUrl = `https://corsproxy.io{encodeURIComponent(raw)}`;
  const endpoints = [jinaUrl, allOriginsUrl, corsProxyUrl, `/api/ogol?url=${encodeURIComponent(raw)}`];


  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, { headers: { accept: "text/plain, text/html, application/json" } });
      if (!res.ok) continue;
      const text = await res.text();
      if (text.trim().startsWith("{")) {
        const json = JSON.parse(text) as { ok?: boolean; html?: string; contents?: string };
        const body = json.html ?? json.contents ?? "";
        if (body.length > 250 && !/Just a moment|cf-browser-verification|Access denied/i.test(body)) return body;
      } else if (text.length > 250 && !/Just a moment|cf-browser-verification|Access denied/i.test(text)) {
        return text;
      }
    } catch {
      // tenta próximo endpoint
    }
  }
  throw new Error("Não foi possível acessar esta URL do Ogol no momento. Verifique se o link está correto ou cole o texto da página.");
}

function mapOgolPosToCm(raw: string): { lines: CmLine[]; sides: CmSide[]; text: string } {
  const t = raw.toLowerCase();
  const lines: CmLine[] = [];
  const sides: CmSide[] = [];
  if (/goleiro|guarda-redes|gk/.test(t)) lines.push("GK");
  if (/zagueiro|defensor|lateral|defesa/.test(t)) lines.push("D");
  if (/volante|médio defensivo|trinco/.test(t)) lines.push("DM");
  if (/meia|médio|centrocampista/.test(t) && !/ofensivo|defensivo/.test(t)) lines.push("M");
  if (/meia atacante|médio ofensivo|extremo|ponta/.test(t)) lines.push("AM");
  if (/atacante|avançado|centroavante|ponta de lança/.test(t)) lines.push("A");
  if (!lines.length) lines.push("M");
  if (/direit/.test(t)) sides.push("D");
  if (/esquerd/.test(t)) sides.push("E");
  if (/central|centro|zagueiro|volante|centroavante/.test(t)) sides.push("C");
  if (!sides.length && !lines.includes("GK")) sides.push("C");
  return { lines, sides, text: formatCmPosition(lines, sides, raw.trim()) };
}

function normalizeBirthYear(rawYear: number, targetSeason: number): number {
  if (!rawYear || rawYear < 1900) return targetSeason - 23;
  // Se o atleta nasceu nos anos 40/50/60 (década de 70), soma +30 anos para espelhar os anos 2000
  if (rawYear < 1968 && targetSeason >= 2000) return rawYear + 30;
  return rawYear;
}

export function parseOgolClubHtml(s: State, html: string, targetYear: number, is70sEra = true): ParsedClubResult {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const titleRaw = (doc.querySelector("h1")?.textContent ?? doc.title ?? "")
    .split("-")[0]
    ?.replace(/\b(19\d{2}|20\d{2})\b/g, "")
    .trim() ?? "";
  const resolved = resolveOgolClub(s, titleRaw);
  const players: ParsedClubPlayer[] = [];
  const seen = new Set<string>();

  const squadRoot =
    doc.querySelector("#coach_players, .squad, [id*='squad'], [class*='squad']") ??
    doc.querySelector("#page_main, main, #content") ??
    doc.body;

  const classifyHeader = (raw: string): string | null => {
    const clean = raw.replace(/\(\d+\)/g, "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length > 40) return null;
    if (/treinador|comiss[ãa]o|t[ée]cnico|staff/i.test(clean)) return "COACH";
    if (/goleiro|guarda-redes/i.test(clean)) return "Goleiro";
    if (/defensor|defesa|zagueiro|lateral/i.test(clean)) return "Defensor";
    if (/m[ée]dio|meia|centrocampista/i.test(clean)) return "Meia";
    if (/atacante|avan[çc]ado/i.test(clean)) return "Atacante";
    return null;
  };

  const findNearestSection = (el: Element): string => {
    let cur: Element | null = el;
    while (cur && cur !== squadRoot) {
      let prev = cur.previousElementSibling;
      while (prev) {
        const heading = prev.matches("h1,h2,h3,h4,h5,th,.subtitle,.title")
          ? prev
          : prev.querySelector("h1,h2,h3,h4,h5,th,.subtitle,.title");
        const sec = classifyHeader((heading ?? prev).textContent ?? "");
        if (sec) return sec;
        prev = prev.previousElementSibling;
      }
      cur = cur.parentElement;
    }
    return "Meia";
  };

  squadRoot.querySelectorAll("a[href*='jogador.php'], a[href*='/jogador/']").forEach((link) => {
    if (link.closest("aside, nav, footer, .sidebar, .zz-box-info")) return;
    const section = findNearestSection(link);
    if (section === "COACH") return;

    const href = link.getAttribute("href") ?? "";
    const name = (link.textContent ?? "").replace(/\s+/g, " ").trim();
    const idMatch = href.match(/[?&]id=(\d+)/i) ?? href.match(/\/(\d{4,})(?:[/?#]|$)/);
    const dedupKey = idMatch ? `id:${idMatch[1]}` : `name:${name.toLowerCase()}`;
    if (!name || name.length < 2 || /^\d+$/.test(name) || seen.has(dedupKey)) return;
    seen.add(dedupKey);

    const card = link.closest("tr, .player, .entity, .zz-tpl-row, li, dd, .staff") ?? link.parentElement?.parentElement ?? link.parentElement!;
    const cardText = (card.textContent ?? "").replace(/\s+/g, " ").trim();
    const numEl = card.querySelector("[class*='num'], [class*='shirt'], .number");
    const numMatch = (numEl?.textContent ?? cardText).match(/(?:^|\s)(\d{1,2})(?:\s|$)/);
    const number = numMatch ? Number(numMatch[1]) : players.length + 1;
    const yearMatch = cardText.match(/\b(19[3-9]\d|20[0-2]\d)\b/);
    const ageMatch = cardText.match(/\b(1[6-9]|[2-4]\d)\s*(?:anos?|a\.?)\b/i) ?? cardText.match(/\((\d{2})\)/);
    let birthYear = yearMatch
      ? Number(yearMatch[1])
      : ageMatch
        ? targetYear - Number(ageMatch[1])
        : targetYear - 24;
    if (is70sEra && birthYear < 1968) birthYear += 30;

    const specificPos = card.querySelector("[class*='pos']")?.textContent?.trim() || section;
    const cm = mapOgolPosToCm(specificPos);
    const flagImg = card.querySelector("img[title], img[alt]");
    const rawCountry = flagImg?.getAttribute("title") || flagImg?.getAttribute("alt") || "";
    const country = rawCountry && !/foto|logo|escudo|botafogo|santos/i.test(rawCountry) ? rawCountry : "Brasil";
    const isLoaned = /empr[ée]stimo|\(emp/i.test(cardText);
    const ogolUrl = href.startsWith("http") ? href : `https://ogol.com.br${href.startsWith("/") ? "" : "/"}${href}`;

    players.push({
      number, name, birthYear, country,
      cmLines: cm.lines, cmSides: cm.sides, cmPosText: cm.text, isLoaned, ogolUrl,
    });
  });

  return { rawClubName: titleRaw, matchedClub: resolved.club, unmatchedClub: resolved.unmatched, players };
}

export function parseOgolAthleteHtml(s: State, html: string, targetYear: number, is70sEra = true): ParsedAthleteResult {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const name = (doc.querySelector("h1")?.textContent ?? doc.title ?? "").split("-")[0]?.replace(/\s+/g, " ").trim() ?? "";
  const bodyText = doc.body?.textContent ?? "";

  const dobMatch = bodyText.match(/(?:Nascimento|Data de nascimento)[^\d]{0,20}(\d{1,2}[/-]\d{1,2}[/-](19\d{2}|20\d{2})|(19\d{2}|20\d{2}))/i);
  const rawBirth = dobMatch ? Number(dobMatch[2] || dobMatch[3] || dobMatch[1]) : targetYear - 23;
  const birthYear = is70sEra ? normalizeBirthYear(rawBirth, targetYear) : rawBirth;

  const posMatch = bodyText.match(/(?:Posi[çc][ãa]o)[^\w]{0,15}([A-Za-zÀ-ÿ\s/()-]{3,40})/i);
  const cm = mapOgolPosToCm(posMatch?.[1] ?? "Meia");
  const natMatch = bodyText.match(/(?:Nacionalidade|Pa[íi]s de nascimento)[^\wÀ-ÿ]{0,15}([A-Za-zÀ-ÿ\s]{3,35})/i);
  const country = (natMatch?.[1] ?? "Brasil")
    .split(/Pa[íi]s de|Nacionalidade|Naturalidade|Posi[çc][ãa]o|Altura|Peso|P[ée] preferido/i)[0]!
    .replace(/\s+/g, " ")
    .trim() || "Brasil";

  const rawRows: ParsedCareerRow[] = [];
  const unmatchedSet = new Set<string>();
  let lastBaseYear: number | null = null;
  let lastSubIdx = 0;

  doc.querySelectorAll("table tr").forEach((tr) => {
    const cells = [...tr.querySelectorAll("td")].map((td) => td.textContent?.replace(/\s+/g, " ").trim() ?? "");
    if (cells.length < 2) return;
    const yrCellIdx = cells.findIndex((c) => /^(19\d{2}|20\d{2})(?:\s*[/-]\s*(\d{2,4}))?$/.test(c));
    let baseYr: number | null = null;
    let semester: Semester = 1;
    let clubColIdx = 1;

    if (yrCellIdx >= 0) {
      const yrMatch = cells[yrCellIdx]!.match(/^(19\d{2}|20\d{2})(?:\s*[/-]\s*(\d{2,4}))?$/)!;
      baseYr = Number(yrMatch[1]);
      lastBaseYear = baseYr;
      lastSubIdx = 0;
      semester = yrMatch[2] ? 2 : 1;
      clubColIdx = yrCellIdx + 1;
    } else if (lastBaseYear !== null && tr.querySelector("a[href*='equipe'], a[href*='/clube']")) {
      baseYr = lastBaseYear;
      lastSubIdx++;
      semester = 1;
      clubColIdx = cells.findIndex((c) => c.length >= 2 && !/^\d+$/.test(c) && c !== "-");
      if (clubColIdx < 0) return;
    } else {
      return;
    }

    const year = is70sEra && baseYr < 1988 ? baseYr + 30 : baseYr;
    const clubRawFull = cells[clubColIdx] ?? "";
    const loanMatch =
      clubRawFull.match(/^(.+?)\s*\(E\)\s*\[([^\]]+)\]/i) ||
      clubRawFull.match(/^(.+?)\s*\(emp\.?\s*([^)]+)\)/i) ||
      clubRawFull.match(/^(.+?)\s*\[emp\.?\s*([^\]]+)\]/i);
    const isSimpleLoan = !loanMatch && /\(E\)\s*$/i.test(clubRawFull);
    const rawClub = (loanMatch ? loanMatch[1]! : isSimpleLoan ? clubRawFull.replace(/\(E\)\s*$/i, "") : clubRawFull).trim();
    const rawParent = (loanMatch ? loanMatch[2]! : "").trim();
    if (!rawClub || /^(total|época|ano)/i.test(rawClub)) return;

    const resClub = resolveOgolClub(s, rawClub);
    if (!resClub.club && resClub.unmatched) unmatchedSet.add(resClub.unmatched);
    const resParent = rawParent ? resolveOgolClub(s, rawParent) : { club: null, unmatched: "" };
    if (!resParent.club && resParent.unmatched) unmatchedSet.add(resParent.unmatched);

    const nums = cells.slice(clubColIdx + 1).map((c) => (/^\d+$/.test(c) ? Number(c) : null)).filter((n): n is number => n !== null);
    rawRows.push({
      year, semester, rawClub, matchedClub: resClub.club, unmatchedClub: resClub.unmatched,
      isLoan: Boolean(loanMatch || isSimpleLoan), rawParentClub: rawParent, matchedParentClub: resParent.club,
      j: 0, g: 0,
    });
  });

  // Agrupa por ano: 1 clube no ano = 1º semestre; 2 clubes no ano (ordem decrescente Ogol) = baixo 1º sem. / cima 2º sem.
  const byYear = new Map<number, ParsedCareerRow[]>();
  for (const r of rawRows) {
    const arr = byYear.get(r.year) ?? [];
    arr.push(r);
    byYear.set(r.year, arr);
  }
  const bySem = new Map<string, ParsedCareerRow>();
  for (const [yr, list] of byYear.entries()) {
    if (list.length === 1) {
      bySem.set(`${yr}|1`, { ...list[0]!, semester: 1 as Semester });
    } else {
      bySem.set(`${yr}|1`, { ...list[list.length - 1]!, semester: 1 as Semester });
      bySem.set(`${yr}|2`, { ...list[0]!, semester: 2 as Semester });
    }
  }

  return {
    name, birthYear, country,
    cmLines: cm.lines, cmSides: cm.sides, cmPosText: cm.text,
    career: [...bySem.values()]
      .filter((r) => r.year >= 1999)
      .sort((a, b) => b.year - a.year || b.semester - a.semester),
    unmatchedClubs: [...unmatchedSet],
  };
}

export function careerRowsToWorldSlots(rows: ParsedCareerRow[], name70s: string, name00s: string): WorldCareerSlot[] {
  const slots: WorldCareerSlot[] = rows
    .filter((r) => Boolean(r.matchedClub) && r.year >= 1999)
    .map((r) => ({
      year: r.year,
      semester: r.semester,
      club: r.matchedClub!,
      paralelo70s: name70s,
      paralelo00s: name00s,
      origin: r.isLoan ? ("emp." as const) : ("" as const),
      ...(r.isLoan && r.matchedParentClub ? { parentClub: r.matchedParentClub } : {}),
      j: 0,
      g: 0,
    }))
    .sort((a, b) => a.year - b.year || a.semester - b.semester);

  if (slots.length > 0) {
    // 1) Somente ANTES do 1º registro: adiciona ano anterior (1º Sem.) como Base
    const first = slots[0]!;
    if (first.year >= 2000 && first.club && first.club !== "(Sem Clube)") {
      slots.unshift({
        year: first.year - 1,
        semester: 1,
        club: first.club,
        paralelo70s: name70s,
        paralelo00s: name00s,
        origin: "Base",
        j: 0,
        g: 0,
      });
    }

    // 2) Anos pulados NO MEIO da carreira: adiciona apenas 1º Semestre como (Sem Clube)
    const yearsPresent = new Set(slots.map((x) => x.year));
    const minY = Math.min(...yearsPresent);
    const maxY = Math.max(...yearsPresent);
    for (let y = minY + 1; y < maxY; y++) {
      if (!yearsPresent.has(y)) {
        slots.push({
          year: y,
          semester: 1,
          club: "(Sem Clube)",
          paralelo70s: name70s,
          paralelo00s: name00s,
          origin: "",
          j: 0,
          g: 0,
        });
      }
    }
  }

  return slots.sort((a, b) => b.year - a.year || b.semester - a.semester);
}

export { sectorFromCmLines };
