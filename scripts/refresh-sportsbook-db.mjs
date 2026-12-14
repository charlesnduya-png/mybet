/**
 * Pull Odds API once and write data/sportsbook-db.json (shared site cache).
 * Usage: ODDS_API_KEY=... node scripts/refresh-sportsbook-db.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "data", "sportsbook-db.json");
const API_KEY = process.env.ODDS_API_KEY || process.env.MYBET_ODDS_API_KEY || "";

const SPORTS = [
  { key: "soccer_epl", league: "epl", name: "Premier League" },
  { key: "soccer_spain_la_liga", league: "laliga", name: "La Liga" },
  { key: "soccer_italy_serie_a", league: "seriea", name: "Serie A" },
  { key: "soccer_germany_bundesliga", league: "bundesliga", name: "Bundesliga" },
  { key: "soccer_uefa_champs_league", league: "ucl", name: "Champions League" },
];

const PREFERRED_BOOKS = ["bet365", "williamhill", "skybet", "paddypower", "unibet_uk", "betfair_ex_uk"];

const LEAGUE_NAMES = {
  epl: "Premier League",
  laliga: "La Liga",
  seriea: "Serie A",
  bundesliga: "Bundesliga",
  ucl: "Champions League",
};

function shortName(name) {
  const parts = String(name).replace(/[^a-zA-Z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1].slice(0, 2)).toUpperCase();
  return String(name).replace(/\s+/g, "").slice(0, 3).toUpperCase() || "TBD";
}

function teamColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360} 52% 38%)`;
}

function formatKickoff(d) {
  return d.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function dayInfo(iso) {
  const d = new Date(iso);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTomorrow = new Date(startToday);
  startTomorrow.setDate(startTomorrow.getDate() + 1);
  const startDayAfter = new Date(startTomorrow);
  startDayAfter.setDate(startDayAfter.getDate() + 1);

  if (d < now && now - d < 3 * 60 * 60 * 1000) {
    const mins = Math.max(1, Math.floor((now - d) / 60000));
    return { day: "today", live: true, time: `${Math.min(mins, 90)}'`, when: "live", kickoff: `${Math.min(mins, 90)}'` };
  }
  if (d >= startToday && d < startTomorrow) {
    return { day: "today", live: false, time: formatKickoff(d), when: "today", kickoff: `Today ${formatKickoff(d)}` };
  }
  if (d >= startTomorrow && d < startDayAfter) {
    return { day: "tomorrow", live: false, time: formatKickoff(d), when: "tomorrow", kickoff: `Tomorrow ${formatKickoff(d)}` };
  }
  const label = d.toLocaleDateString("en-KE", { day: "numeric", month: "short" });
  return { day: "today", live: false, time: `${label} ${formatKickoff(d)}`, when: "today", kickoff: `${label} ${formatKickoff(d)}` };
}

function pickBookmaker(event) {
  const books = event.bookmakers || [];
  for (const key of PREFERRED_BOOKS) {
    const hit = books.find((b) => b.key === key && b.markets?.some((m) => m.key === "h2h"));
    if (hit) return hit;
  }
  return books.find((b) => b.markets?.some((m) => m.key === "h2h")) || books[0];
}

function extractOdds(event) {
  const book = pickBookmaker(event);
  const market = book?.markets?.find((m) => m.key === "h2h");
  const outcomes = market?.outcomes || [];
  const home = outcomes.find((o) => o.name === event.home_team)?.price;
  const away = outcomes.find((o) => o.name === event.away_team)?.price;
  const draw = outcomes.find((o) => /draw/i.test(o.name))?.price;
  if (!home || !away || !draw) return null;
  return { home: Number(home), draw: Number(draw), away: Number(away), book: book?.title || "" };
}

function toAdminMatch(event, sport) {
  const odds = extractOdds(event);
  if (!odds) return null;
  const info = dayInfo(event.commence_time);
  return {
    id: `odds_${event.id}`,
    eventId: event.id,
    sport_key: sport.key,
    league: sport.league,
    home: event.home_team,
    away: event.away_team,
    time: info.time,
    day: info.day,
    live: info.live,
    score: info.live ? "0 - 0" : undefined,
    odds: { "1": odds.home, X: odds.draw, "2": odds.away },
    markets: 120,
    source: "the-odds-api",
    bookmaker: odds.book,
    commence_time: event.commence_time,
  };
}

function toSportsbook(m) {
  const when = m.live ? "live" : m.day === "tomorrow" ? "tomorrow" : "today";
  return {
    id: m.id,
    eventId: m.eventId,
    sport_key: m.sport_key,
    league: m.league,
    leagueName: LEAGUE_NAMES[m.league] || m.league,
    when,
    kickoff: m.live ? m.time : m.day === "tomorrow" ? `Tomorrow ${m.time}` : /^Today|^\d/i.test(m.time) ? m.time : `Today ${m.time}`,
    home: { name: m.home, short: shortName(m.home), color: teamColor(m.home), logo: "" },
    away: { name: m.away, short: shortName(m.away), color: teamColor(m.away), logo: "" },
    score: null,
    odds: {
      home: Number(m.odds["1"]),
      draw: Number(m.odds.X),
      away: Number(m.odds["2"]),
    },
  };
}

async function fetchSport(sport, apiKey) {
  const url = new URL(`https://api.the-odds-api.com/v4/sports/${sport.key}/odds`);
  url.searchParams.set("apiKey", apiKey);
  url.searchParams.set("regions", "uk");
  url.searchParams.set("markets", "h2h");
  url.searchParams.set("oddsFormat", "decimal");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${sport.name}: ${res.status} ${await res.text()}`);
  const remaining = res.headers.get("x-requests-remaining");
  const events = await res.json();
  return { events: Array.isArray(events) ? events : [], remaining: remaining != null ? Number(remaining) : null };
}

async function main() {
  if (!API_KEY) {
    console.error("Set ODDS_API_KEY (or MYBET_ODDS_API_KEY)");
    process.exit(1);
  }

  const adminMatches = [];
  const leagues = {};
  let remaining = null;
  let creditsUsed = 0;

  for (const sport of SPORTS) {
    const { events, remaining: left } = await fetchSport(sport, API_KEY);
    creditsUsed += 1;
    if (left != null) remaining = left;
    let count = 0;
    for (const event of events) {
      const row = toAdminMatch(event, sport);
      if (row) {
        adminMatches.push(row);
        count += 1;
      }
    }
    leagues[sport.league] = { at: Date.now(), count, sport: sport.key };
    console.log(`${sport.league}: ${count} fixtures (raw ${events.length}), remaining=${remaining}`);
  }

  adminMatches.sort((a, b) => String(a.commence_time || "").localeCompare(String(b.commence_time || "")));
  const sportsbook = adminMatches.map(toSportsbook).filter((m) => m.odds.home && m.odds.draw && m.odds.away);

  const db = {
    version: 1,
    updatedAt: Date.now(),
    source: "the-odds-api",
    creditsUsed,
    remaining,
    matches: adminMatches,
    sportsbook,
    meta: { leagues },
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(db));
  console.log(`Wrote ${sportsbook.length} sportsbook rows → ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
