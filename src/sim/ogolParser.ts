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
  const titleRaw = (doc.querySelector("h1")?.textContent ?? doc.title ?? "").split("-")[0]?.trim() ?? "";
  const resolved = resolveOgolClub(s, titleRaw);
  const players: ParsedClubPlayer[] = [];
  const seen = new Set<string>();

  doc.querySelectorAll("table tr, .zz-tpl-row, .player, .entity").forEach((row) => {
    const link = row.querySelector("a[href*='jogador.php'], a[href*='/jogador/']");
    if (!link) return;
    const name = (link.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!name || seen.has(name.toLowerCase())) return;
    seen.add(name.toLowerCase());

    const rowText = (row.textContent ?? "").replace(/\s+/g, " ");
    const numMatch = rowText.match(/^\s*(\d{1,2})\b/);
    const number = numMatch ? Number(numMatch[1]) : players.length + 1;
    const yearMatch = rowText.match(/\b(19\d{2}|20\d{2})\b/);
    const ageMatch = rowText.match(/\b(1[6-9]|[2-4]\d)\s*anos\b/i);
    let birthYear = yearMatch ? Number(yearMatch[1]) : ageMatch ? targetYear - Number(ageMatch[1]) : targetYear - 24;
    if (is70sEra && birthYear < 1968) birthYear += 30;

    const posCell = row.querySelector("[class*='pos'], td:nth-child(3), td:nth-child(4)")?.textContent ?? rowText;
    const cm = mapOgolPosToCm(posCell);
    const flagImg = row.querySelector("img[title], img[alt]");
    const country = flagImg?.getAttribute("title") || flagImg?.getAttribute("alt") || "Brasil";
    const isLoaned = /empr[ée]stimo|\(emp/i.test(rowText);
    const href = link.getAttribute("href") ?? "";
    const ogolUrl = href.startsWith("http") ? href : href ? `https://ogol.com.br${href.startsWith("/") ? "" : "/"}${href}` : undefined;

    players.push({
      number, name, birthYear, country,
      cmLines: cm.lines, cmSides: cm.sides, cmPosText: cm.text, isLoaned,
      ...(ogolUrl ? { ogolUrl } : {}),
    });
  });

  if (players.length === 0) {
    const mdLines = html.split(/\r?\n/);
    for (const line of mdLines) {
      const linkM = line.match(/\[([^\]]{2,45})\]\((https?:\/\/[^\s)]*ogol\.com\.br\/jogador\/[^\s)]+)\)/i);
      if (!linkM) continue;
      const name = linkM[1]!.replace(/\s+/g, " ").trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const numM = line.match(/^\s*\|?\s*(\d{1,2})\b/);
      const number = numM ? Number(numM[1]) : players.length + 1;
      const ageM = line.match(/\b(1[6-9]|[2-4]\d)\s*anos\b/i);
      const yrM = line.match(/\b(19\d{2}|20\d{2})\b/);
      let birthYear = yrM ? Number(yrM[1]) : ageM ? targetYear - Number(ageM[1]) : targetYear - 24;
      if (is70sEra && birthYear < 1968) birthYear += 30;
      const cm = mapOgolPosToCm(line);
      const isLoaned = /empr[ée]stimo|\(emp/i.test(line);
      players.push({ number, name, birthYear, country: "Brasil", cmLines: cm.lines, cmSides: cm.sides, cmPosText: cm.text, isLoaned, ogolUrl: linkM[2]! });
    }
  }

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
  const natMatch = bodyText.match(/(?:Nacionalidade|Pa[íi]s de nascimento)[^\w]{0,15}([A-Za-zÀ-ÿ\s]{3,30})/i);
  const country = natMatch?.[1]?.trim() || "Brasil";

  const rawRows: ParsedCareerRow[] = [];
  const unmatchedSet = new Set<string>();

  doc.querySelectorAll("table tr").forEach((tr) => {
    const cells = [...tr.querySelectorAll("td")].map((td) => td.textContent?.replace(/\s+/g, " ").trim() ?? "");
    if (cells.length < 2) return;
    const yrMatch = cells[0]?.match(/^(19\d{2}|20\d{2})(?:\s*[/-]\s*(\d{2,4}))?$/);
    if (!yrMatch) return;
    const baseYr = Number(yrMatch[1]);
    const year = is70sEra && baseYr < 1988 ? baseYr + 30 : baseYr;
    const semester: Semester = yrMatch[2] ? 2 : 1;

    const clubRawFull = cells[1] ?? "";
    const loanMatch = clubRawFull.match(/^(.+?)\s*\(emp\.?\s*([^)]+)\)/i) || clubRawFull.match(/^(.+?)\s*\[emp\.?\s*([^\]]+)\]/i);
    const rawClub = (loanMatch ? loanMatch[1]! : clubRawFull).trim();
    const rawParent = (loanMatch ? loanMatch[2]! : "").trim();
    if (!rawClub || /^(total|época|ano)/i.test(rawClub)) return;

    const resClub = resolveOgolClub(s, rawClub);
    if (!resClub.club && resClub.unmatched) unmatchedSet.add(resClub.unmatched);
    const resParent = rawParent ? resolveOgolClub(s, rawParent) : { club: null, unmatched: "" };
    if (!resParent.club && resParent.unmatched) unmatchedSet.add(resParent.unmatched);

    const nums = cells.slice(2).map((c) => (/^\d+$/.test(c) ? Number(c) : null)).filter((n): n is number => n !== null);
    rawRows.push({
      year, semester, rawClub, matchedClub: resClub.club, unmatchedClub: resClub.unmatched,
      isLoan: Boolean(loanMatch), rawParentClub: rawParent, matchedParentClub: resParent.club,
      j: nums[0] ?? 0, g: nums[1] ?? 0,
    });
  });

  // Regra de 1 clube por semestre: prioriza o clube com maior número de jogos no Ogol
  const bySem = new Map<string, ParsedCareerRow>();
  for (const r of rawRows) {
    const k = `${r.year}|${r.semester}`;
    const prev = bySem.get(k);
    if (!prev || r.j > prev.j) bySem.set(k, r);
  }

  return {
    name, birthYear, country,
    cmLines: cm.lines, cmSides: cm.sides, cmPosText: cm.text,
    career: [...bySem.values()].sort((a, b) => b.year - a.year || b.semester - a.semester),
    unmatchedClubs: [...unmatchedSet],
  };
}

export function careerRowsToWorldSlots(rows: ParsedCareerRow[], name70s: string, name00s: string): WorldCareerSlot[] {
  return rows
    .filter((r) => Boolean(r.matchedClub))
    .map((r) => ({
      year: r.year,
      semester: r.semester,
      club: r.matchedClub!,
      paralelo70s: name70s,
      paralelo00s: name00s,
      origin: r.isLoan ? "emp." : "",
      ...(r.isLoan && r.matchedParentClub ? { parentClub: r.matchedParentClub } : {}),
      j: r.j,
      g: r.g,
    }));
}

export { sectorFromCmLines };
