const crest = (id) => `https://crests.football-data.org/${id}.png`;

const DEMO_MATCHES = [
  {
    id: "m1",
    league: "epl",
    leagueName: "Premier League",
    when: "live",
    kickoff: "67'",
    home: { name: "Arsenal", short: "ARS", color: "#ef0107", logo: crest(57) },
    away: { name: "Chelsea", short: "CHE", color: "#034694", logo: crest(61) },
    score: [2, 1],
    odds: { home: 1.85, draw: 3.4, away: 4.2 },
  },
  {
    id: "m2",
    league: "laliga",
    leagueName: "La Liga",
    when: "live",
    kickoff: "34'",
    home: { name: "Real Madrid", short: "RMA", color: "#febe10", logo: crest(86) },
    away: { name: "Sevilla", short: "SEV", color: "#d4af37", logo: crest(559) },
    score: [1, 0],
    odds: { home: 1.42, draw: 4.5, away: 7.5 },
  },
  {
    id: "m3",
    league: "epl",
    leagueName: "Premier League",
    when: "today",
    kickoff: "Today 17:30",
    home: { name: "Liverpool", short: "LIV", color: "#c8102e", logo: crest(64) },
    away: { name: "Man City", short: "MCI", color: "#6cabdd", logo: crest(65) },
    score: null,
    odds: { home: 2.55, draw: 3.35, away: 2.7 },
  },
  {
    id: "m4",
    league: "ucl",
    leagueName: "Champions League",
    when: "today",
    kickoff: "Today 22:00",
    home: { name: "Bayern Munich", short: "BAY", color: "#dc052d", logo: crest(5) },
    away: { name: "PSG", short: "PSG", color: "#004170", logo: crest(524) },
    score: null,
    odds: { home: 2.1, draw: 3.5, away: 3.3 },
  },
  {
    id: "m5",
    league: "seriea",
    leagueName: "Serie A",
    when: "today",
    kickoff: "Today 19:45",
    home: { name: "Inter", short: "INT", color: "#010e80", logo: crest(108) },
    away: { name: "Napoli", short: "NAP", color: "#12a0d7", logo: crest(113) },
    score: null,
    odds: { home: 2.05, draw: 3.2, away: 3.7 },
  },
  {
    id: "m6",
    league: "bundesliga",
    leagueName: "Bundesliga",
    when: "tomorrow",
    kickoff: "Tomorrow 15:30",
    home: { name: "Dortmund", short: "BVB", color: "#fde100", logo: crest(4) },
    away: { name: "Leipzig", short: "RBL", color: "#dd0741", logo: crest(721) },
    score: null,
    odds: { home: 1.95, draw: 3.6, away: 3.8 },
  },
  {
    id: "m7",
    league: "afcon",
    leagueName: "AFCON Qualifiers",
    when: "today",
    kickoff: "Today 16:00",
    home: {
      name: "Kenya",
      short: "KEN",
      color: "#000000",
      logo: "https://flagcdn.com/w80/ke.png",
    },
    away: {
      name: "Ghana",
      short: "GHA",
      color: "#006b3f",
      logo: "https://flagcdn.com/w80/gh.png",
    },
    score: null,
    odds: { home: 3.1, draw: 2.95, away: 2.35 },
  },
  {
    id: "m8",
    league: "kepl",
    leagueName: "Kenya Premier League",
    when: "tomorrow",
    kickoff: "Tomorrow 15:00",
    home: {
      name: "Gor Mahia",
      short: "GOR",
      color: "#1b5e20",
      logo: "https://r2.thesportsdb.com/images/media/team/badge/8hqogn1583765598.png",
    },
    away: {
      name: "AFC Leopards",
      short: "AFC",
      color: "#1565c0",
      logo: "https://r2.thesportsdb.com/images/media/team/badge/4taj3p1583767536.png",
    },
    score: null,
    odds: { home: 2.2, draw: 2.9, away: 3.4 },
  },
  {
    id: "m9",
    league: "laliga",
    leagueName: "La Liga",
    when: "tomorrow",
    kickoff: "Tomorrow 18:00",
    home: { name: "Barcelona", short: "BAR", color: "#a50044", logo: crest(81) },
    away: { name: "Atletico", short: "ATM", color: "#cb3524", logo: crest(78) },
    score: null,
    odds: { home: 1.9, draw: 3.45, away: 4.0 },
  },
  // --- Premier League (more) ---
  {
    id: "m10",
    league: "epl",
    leagueName: "Premier League",
    when: "live",
    kickoff: "52'",
    home: { name: "Man United", short: "MUN", color: "#da291c", logo: crest(66) },
    away: { name: "Tottenham", short: "TOT", color: "#132257", logo: crest(73) },
    score: [1, 1],
    odds: { home: 2.35, draw: 3.25, away: 2.95 },
  },
  {
    id: "m11",
    league: "epl",
    leagueName: "Premier League",
    when: "today",
    kickoff: "Today 19:30",
    home: { name: "Newcastle", short: "NEW", color: "#241f20", logo: crest(67) },
    away: { name: "Aston Villa", short: "AVL", color: "#670e36", logo: crest(58) },
    score: null,
    odds: { home: 2.0, draw: 3.55, away: 3.65 },
  },
  {
    id: "m12",
    league: "epl",
    leagueName: "Premier League",
    when: "today",
    kickoff: "Today 20:00",
    home: { name: "Brighton", short: "BHA", color: "#0057b8", logo: crest(397) },
    away: { name: "West Ham", short: "WHU", color: "#7a263a", logo: crest(563) },
    score: null,
    odds: { home: 1.88, draw: 3.6, away: 4.1 },
  },
  {
    id: "m13",
    league: "epl",
    leagueName: "Premier League",
    when: "tomorrow",
    kickoff: "Tomorrow 14:30",
    home: { name: "Everton", short: "EVE", color: "#003399", logo: crest(62) },
    away: { name: "Crystal Palace", short: "CRY", color: "#1b458f", logo: crest(354) },
    score: null,
    odds: { home: 2.45, draw: 3.15, away: 3.0 },
  },
  {
    id: "m14",
    league: "epl",
    leagueName: "Premier League",
    when: "tomorrow",
    kickoff: "Tomorrow 17:00",
    home: { name: "Fulham", short: "FUL", color: "#111111", logo: crest(63) },
    away: { name: "Brentford", short: "BRE", color: "#e30613", logo: crest(402) },
    score: null,
    odds: { home: 2.2, draw: 3.4, away: 3.25 },
  },
  {
    id: "m15",
    league: "epl",
    leagueName: "Premier League",
    when: "tomorrow",
    kickoff: "Tomorrow 19:30",
    home: { name: "Wolves", short: "WOL", color: "#fdb913", logo: crest(76) },
    away: { name: "Nottm Forest", short: "NFO", color: "#dd0000", logo: crest(351) },
    score: null,
    odds: { home: 2.65, draw: 3.2, away: 2.75 },
  },
  // --- La Liga (more) ---
  {
    id: "m16",
    league: "laliga",
    leagueName: "La Liga",
    when: "today",
    kickoff: "Today 18:15",
    home: { name: "Real Sociedad", short: "RSO", color: "#0067b1", logo: crest(92) },
    away: { name: "Athletic Club", short: "ATH", color: "#ee2523", logo: crest(77) },
    score: null,
    odds: { home: 2.4, draw: 3.1, away: 3.15 },
  },
  {
    id: "m17",
    league: "laliga",
    leagueName: "La Liga",
    when: "today",
    kickoff: "Today 20:30",
    home: { name: "Villarreal", short: "VIL", color: "#ffe667", logo: crest(94) },
    away: { name: "Real Betis", short: "BET", color: "#00954c", logo: crest(90) },
    score: null,
    odds: { home: 2.1, draw: 3.45, away: 3.45 },
  },
  {
    id: "m18",
    league: "laliga",
    leagueName: "La Liga",
    when: "tomorrow",
    kickoff: "Tomorrow 16:15",
    home: { name: "Valencia", short: "VAL", color: "#ee3524", logo: crest(95) },
    away: { name: "Girona", short: "GIR", color: "#cd2534", logo: crest(298) },
    score: null,
    odds: { home: 2.5, draw: 3.25, away: 2.85 },
  },
  {
    id: "m19",
    league: "laliga",
    leagueName: "La Liga",
    when: "tomorrow",
    kickoff: "Tomorrow 21:00",
    home: { name: "Celta Vigo", short: "CEL", color: "#8ac3ee", logo: crest(558) },
    away: { name: "Osasuna", short: "OSA", color: "#d91a21", logo: crest(79) },
    score: null,
    odds: { home: 2.05, draw: 3.3, away: 3.75 },
  },
  // --- Serie A (more) ---
  {
    id: "m20",
    league: "seriea",
    leagueName: "Serie A",
    when: "live",
    kickoff: "78'",
    home: { name: "AC Milan", short: "MIL", color: "#fb090b", logo: crest(98) },
    away: { name: "Juventus", short: "JUV", color: "#111111", logo: crest(109) },
    score: [0, 0],
    odds: { home: 2.8, draw: 2.45, away: 3.1 },
  },
  {
    id: "m21",
    league: "seriea",
    leagueName: "Serie A",
    when: "today",
    kickoff: "Today 21:45",
    home: { name: "AS Roma", short: "ROM", color: "#8e1f2f", logo: crest(100) },
    away: { name: "Lazio", short: "LAZ", color: "#87d8f7", logo: crest(110) },
    score: null,
    odds: { home: 2.35, draw: 3.2, away: 3.1 },
  },
  {
    id: "m22",
    league: "seriea",
    leagueName: "Serie A",
    when: "tomorrow",
    kickoff: "Tomorrow 16:00",
    home: { name: "Atalanta", short: "ATA", color: "#1e71b8", logo: crest(102) },
    away: { name: "Fiorentina", short: "FIO", color: "#482e92", logo: crest(99) },
    score: null,
    odds: { home: 1.75, draw: 3.7, away: 4.5 },
  },
  {
    id: "m23",
    league: "seriea",
    leagueName: "Serie A",
    when: "tomorrow",
    kickoff: "Tomorrow 19:00",
    home: { name: "Bologna", short: "BOL", color: "#1a2f48", logo: crest(103) },
    away: { name: "Torino", short: "TOR", color: "#8a1e03", logo: crest(586) },
    score: null,
    odds: { home: 2.0, draw: 3.25, away: 3.9 },
  },
  // --- Bundesliga (more) ---
  {
    id: "m24",
    league: "bundesliga",
    leagueName: "Bundesliga",
    when: "live",
    kickoff: "41'",
    home: { name: "Leverkusen", short: "B04", color: "#e32221", logo: crest(3) },
    away: { name: "Stuttgart", short: "VFB", color: "#e32219", logo: crest(10) },
    score: [2, 0],
    odds: { home: 1.25, draw: 5.5, away: 11.0 },
  },
  {
    id: "m25",
    league: "bundesliga",
    leagueName: "Bundesliga",
    when: "today",
    kickoff: "Today 18:30",
    home: { name: "Frankfurt", short: "SGE", color: "#e1000f", logo: crest(19) },
    away: { name: "Freiburg", short: "SCF", color: "#111111", logo: crest(17) },
    score: null,
    odds: { home: 1.95, draw: 3.55, away: 3.75 },
  },
  {
    id: "m26",
    league: "bundesliga",
    leagueName: "Bundesliga",
    when: "tomorrow",
    kickoff: "Tomorrow 17:30",
    home: { name: "Wolfsburg", short: "WOB", color: "#65b32e", logo: crest(11) },
    away: { name: "M'gladbach", short: "BMG", color: "#111111", logo: crest(18) },
    score: null,
    odds: { home: 2.15, draw: 3.5, away: 3.25 },
  },
  {
    id: "m27",
    league: "bundesliga",
    leagueName: "Bundesliga",
    when: "tomorrow",
    kickoff: "Tomorrow 19:30",
    home: { name: "Werder Bremen", short: "SVW", color: "#1d9053", logo: crest(12) },
    away: { name: "Union Berlin", short: "FCU", color: "#eb1923", logo: crest(28) },
    score: null,
    odds: { home: 2.3, draw: 3.3, away: 3.1 },
  },
  // --- Champions League (more) ---
  {
    id: "m28",
    league: "ucl",
    leagueName: "Champions League",
    when: "today",
    kickoff: "Today 22:00",
    home: { name: "Benfica", short: "SLB", color: "#e83030", logo: crest(1903) },
    away: { name: "Porto", short: "POR", color: "#00428c", logo: crest(503) },
    score: null,
    odds: { home: 2.15, draw: 3.3, away: 3.4 },
  },
  {
    id: "m29",
    league: "ucl",
    leagueName: "Champions League",
    when: "tomorrow",
    kickoff: "Tomorrow 22:00",
    home: { name: "Ajax", short: "AJX", color: "#d2122e", logo: crest(678) },
    away: { name: "PSV", short: "PSV", color: "#ed1c24", logo: crest(674) },
    score: null,
    odds: { home: 2.5, draw: 3.45, away: 2.7 },
  },
  {
    id: "m30",
    league: "ucl",
    leagueName: "Champions League",
    when: "tomorrow",
    kickoff: "Tomorrow 22:00",
    home: { name: "Sporting CP", short: "SCP", color: "#008057", logo: crest(498) },
    away: { name: "Marseille", short: "OM", color: "#2faee0", logo: crest(516) },
    score: null,
    odds: { home: 1.92, draw: 3.5, away: 3.9 },
  },
  // --- AFCON Qualifiers (more) ---
  {
    id: "m31",
    league: "afcon",
    leagueName: "AFCON Qualifiers",
    when: "live",
    kickoff: "59'",
    home: { name: "Nigeria", short: "NGA", color: "#008751", logo: "https://flagcdn.com/w80/ng.png" },
    away: { name: "Cameroon", short: "CMR", color: "#007a5e", logo: "https://flagcdn.com/w80/cm.png" },
    score: [1, 0],
    odds: { home: 1.65, draw: 3.3, away: 5.2 },
  },
  {
    id: "m32",
    league: "afcon",
    leagueName: "AFCON Qualifiers",
    when: "today",
    kickoff: "Today 19:00",
    home: { name: "Morocco", short: "MAR", color: "#c1272d", logo: "https://flagcdn.com/w80/ma.png" },
    away: { name: "Senegal", short: "SEN", color: "#00853f", logo: "https://flagcdn.com/w80/sn.png" },
    score: null,
    odds: { home: 2.25, draw: 3.0, away: 3.4 },
  },
  {
    id: "m33",
    league: "afcon",
    leagueName: "AFCON Qualifiers",
    when: "tomorrow",
    kickoff: "Tomorrow 18:00",
    home: { name: "Egypt", short: "EGY", color: "#ce1126", logo: "https://flagcdn.com/w80/eg.png" },
    away: { name: "Ivory Coast", short: "CIV", color: "#f77f00", logo: "https://flagcdn.com/w80/ci.png" },
    score: null,
    odds: { home: 2.4, draw: 2.95, away: 3.1 },
  },
  {
    id: "m34",
    league: "afcon",
    leagueName: "AFCON Qualifiers",
    when: "tomorrow",
    kickoff: "Tomorrow 16:00",
    home: { name: "Tanzania", short: "TAN", color: "#1eb53a", logo: "https://flagcdn.com/w80/tz.png" },
    away: { name: "Uganda", short: "UGA", color: "#d90000", logo: "https://flagcdn.com/w80/ug.png" },
    score: null,
    odds: { home: 2.3, draw: 2.9, away: 3.35 },
  },
  // --- Kenya Premier League (more) ---
  {
    id: "m35",
    league: "kepl",
    leagueName: "Kenya Premier League",
    when: "today",
    kickoff: "Today 15:00",
    home: { name: "Tusker FC", short: "TUS", color: "#f9a825", logo: "" },
    away: { name: "Kenya Police", short: "KPF", color: "#0d47a1", logo: "" },
    score: null,
    odds: { home: 2.35, draw: 2.95, away: 3.1 },
  },
  {
    id: "m36",
    league: "kepl",
    leagueName: "Kenya Premier League",
    when: "today",
    kickoff: "Today 16:00",
    home: { name: "KCB FC", short: "KCB", color: "#2e7d32", logo: "" },
    away: { name: "Bandari FC", short: "BAN", color: "#0277bd", logo: "" },
    score: null,
    odds: { home: 2.1, draw: 3.0, away: 3.55 },
  },
  {
    id: "m37",
    league: "kepl",
    leagueName: "Kenya Premier League",
    when: "tomorrow",
    kickoff: "Tomorrow 15:00",
    home: { name: "Kakamega Homeboyz", short: "KKH", color: "#c62828", logo: "" },
    away: { name: "Shabana FC", short: "SHA", color: "#b71c1c", logo: "" },
    score: null,
    odds: { home: 1.95, draw: 3.1, away: 3.9 },
  },
  {
    id: "m38",
    league: "kepl",
    leagueName: "Kenya Premier League",
    when: "tomorrow",
    kickoff: "Tomorrow 15:00",
    home: { name: "Ulinzi Stars", short: "ULI", color: "#d32f2f", logo: "" },
    away: { name: "Sofapaka", short: "SOF", color: "#1565c0", logo: "" },
    score: null,
    odds: { home: 2.15, draw: 3.05, away: 3.45 },
  },
];

function mergeBoard(apiMatches) {
  const api = (Array.isArray(apiMatches) ? apiMatches : []).filter((m) =>
    String(m.id || "").startsWith("odds_")
  );
  if (!api.length) return [];
  return window.MyBetLogos?.applyLogosToSportsbook
    ? window.MyBetLogos.applyLogosToSportsbook(api)
    : api;
}

function loadMatchBoard() {
  try {
    if (window.MyBetOdds?.loadSportsbookMatches) {
      const live = window.MyBetOdds.loadSportsbookMatches([]);
      const merged = mergeBoard(live);
      if (merged.length) return merged;
    }
    const raw = localStorage.getItem("mybet_sportsbook_matches");
    if (raw) {
      const merged = mergeBoard(JSON.parse(raw));
      if (merged.length) return merged;
    }
  } catch {
    /* fetch real odds below */
  }
  // Prefer empty over fake demo fixtures when API key is present
  if (window.MyBetOdds?.getApiKey?.()) return [];
  return structuredClone(DEMO_MATCHES);
}

let MATCHES = loadMatchBoard();

let oddsFetchBusy = false;

async function refreshOddsIfNeeded() {
  if (oddsFetchBusy) return;
  oddsFetchBusy = true;
  try {
    const hasApi = MATCHES.some((m) => String(m.id || "").startsWith("odds_"));
    if (!hasApi) {
      els.matches.innerHTML = `<div class="match-empty">Loading live fixtures…</div>`;
    }

    // Shared DB first — 0 Odds API credits for every visitor
    if (window.MyBetOdds?.hydrateFromSharedDb) {
      const shared = await window.MyBetOdds.hydrateFromSharedDb();
      if (shared?.sportsbook?.length) {
        MATCHES = mergeBoard(shared.sportsbook);
        if (MATCHES.length) {
          state.league = "all";
          state.filter = "all";
          document.querySelectorAll(".league").forEach((b) => {
            b.classList.toggle("is-active", b.dataset.league === "all");
          });
          document.querySelectorAll(".tab").forEach((t) => {
            t.classList.toggle("is-active", t.dataset.filter === "all");
          });
          renderMatches();
          return;
        }
      }
    }

    // Fallback: local cache only (still 0 credits). Admin Smart Sync spends credits on purpose.
    MATCHES = loadMatchBoard();
    if (MATCHES.length) {
      renderMatches();
      return;
    }
    els.matches.innerHTML = `<div class="match-empty">Fixtures updating. Open Admin → Smart Sync Odds, then publish the sportsbook DB.</div>`;
  } catch (err) {
    if (!MATCHES.length) {
      els.matches.innerHTML = `<div class="match-empty">Could not load fixtures from cache.</div>`;
    }
  } finally {
    oddsFetchBusy = false;
  }
}

async function ensureLeagueOdds(league) {
  // League clicks stay on shared/local cache only — never spend Odds API credits here
  if (!league || league === "all" || league === "live") return;
  if (window.MyBetOdds?.isLeagueFresh?.(league)) return;
  if (MATCHES.some((m) => m.league === league || (league === "kepl" && m.league === "kepl"))) return;
}

let livePollTimer = null;

function stopLivePolling() {
  if (livePollTimer) {
    clearInterval(livePollTimer);
    livePollTimer = null;
  }
}

function startLivePolling() {
  stopLivePolling();
  // Sparse polling — live scores cost 1 credit per league
  livePollTimer = setInterval(() => {
    if (state.filter === "live" || state.league === "live") {
      syncLiveNow({ quiet: true });
    } else {
      stopLivePolling();
    }
  }, 10 * 60 * 1000);
}

async function syncLiveNow(options = {}) {
  // Public site: live board uses shared/local DB only (0 credits).
  // Admin "Sync Live Scores" is the only place that spends score credits.
  if (!options.force) {
    MATCHES = loadMatchBoard();
    renderMatches();
    if (!options.quiet) showToast("Live board from cache · 0 credits");
    return;
  }
  if (!window.MyBetOdds?.syncLiveScores || oddsFetchBusy) return;
  const key = window.MyBetOdds.getApiKey?.();
  if (!key) return;
  oddsFetchBusy = true;
  try {
    const result = await window.MyBetOdds.syncLiveScores({
      apiKey: key,
      force: true,
    });
    if (result?.sportsbook) {
      MATCHES = mergeBoard(result.sportsbook);
      renderMatches();
    }
    if (!options.quiet) {
      if (result?.skipped) {
        showToast("Live scores still fresh");
      } else {
        const left = result.remaining != null ? ` · ${result.remaining} left` : "";
        showToast(
          result.liveCount
            ? `Live synced · ${result.liveCount} in-play · ${result.creditsUsed} credit(s)${left}`
            : `Live synced · no in-play games now · ${result.creditsUsed} credit(s)${left}`
        );
      }
    }
  } catch (err) {
    if (!options.quiet) showToast(err.message || "Live sync failed");
  } finally {
    oddsFetchBusy = false;
  }
}

function showLiveBoard() {
  state.league = "live";
  state.filter = "live";
  document.querySelectorAll(".league").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.league === "live");
  });
  document.querySelectorAll(".tab").forEach((t) => {
    t.classList.toggle("is-active", t.dataset.filter === "live");
  });
  renderMatches();
  // Only hit scores API if something may be in-play (cooldown inside sync)
  syncLiveNow({ quiet: true });
  startLivePolling();
}

const PICK_LABELS = { home: "1", draw: "X", away: "2" };

const state = {
  league: "all",
  filter: "all",
  search: "",
  slipMode: "multi",
  selections: new Map(),
  stake: 50,
  balance: 2500,
};

const els = {
  matches: document.getElementById("matches"),
  slipList: document.getElementById("slipList"),
  slipEmpty: document.getElementById("slipEmpty"),
  slipFooter: document.getElementById("slipFooter"),
  slipCount: document.getElementById("slipCount"),
  fabCount: document.getElementById("fabCount"),
  totalOdds: document.getElementById("totalOdds"),
  potentialWin: document.getElementById("potentialWin"),
  stakeInput: document.getElementById("stakeInput"),
  balanceLabel: document.getElementById("balanceLabel"),
  toast: document.getElementById("toast"),
  betslip: document.querySelector(".betslip"),
  searchInput: document.getElementById("searchInput"),
};

function money(n) {
  return `KSh ${n.toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function showToast(msg) {
  els.toast.hidden = false;
  els.toast.textContent = msg;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
}

function filteredMatches() {
  return MATCHES.filter((m) => {
    if (state.league === "live" && m.when !== "live") return false;
    if (state.league !== "all" && state.league !== "live" && m.league !== state.league) {
      return false;
    }
    if (state.filter === "live" && m.when !== "live") return false;
    if (state.filter === "today" && m.when !== "today") return false;
    if (state.filter === "tomorrow" && m.when !== "tomorrow") return false;

    if (state.search) {
      const q = state.search.toLowerCase();
      const hay = `${m.home.name} ${m.away.name} ${m.leagueName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function selectionKey(matchId, pick) {
  return `${matchId}:${pick}`;
}

function teamCrest(team) {
  const fallback = team.short.slice(0, 2);
  if (!team.logo) {
    return `<span class="crest crest--fallback" style="--crest:${team.color}">${fallback}</span>`;
  }
  return `
    <span class="crest" style="--crest:${team.color}">
      <img
        src="${team.logo}"
        alt=""
        width="28"
        height="28"
        loading="lazy"
        decoding="async"
        onerror="this.remove();this.parentElement.classList.add('crest--fallback');this.parentElement.textContent='${fallback}';"
      />
    </span>`;
}

const openMarketPanels = new Set();
const marketCacheMem = new Map();

function moreMarketsCount(id) {
  const cached = marketCacheMem.get(id);
  if (cached?.groups) {
    return window.MyBetOdds?.outcomeCount?.(cached) || cached.groups.reduce((n, g) => n + g.outcomes.length, 0);
  }
  const hash = [...String(id)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return 12 + (hash % 20);
}

function renderMarketsPanel(matchId, payload, loading = false, error = "") {
  if (loading) {
    return `<div class="markets-panel is-loading" data-markets-for="${matchId}"><p>Loading all markets…</p></div>`;
  }
  if (error && !payload?.groups?.length) {
    return `<div class="markets-panel" data-markets-for="${matchId}"><p class="markets-error">${error}</p></div>`;
  }
  if (!payload?.groups?.length) {
    return `<div class="markets-panel" data-markets-for="${matchId}"><p class="markets-error">No extra markets available.</p></div>`;
  }
  const isApi = payload.source === "the-odds-api";
  const creditNote = payload.cached
    ? `<span class="markets-meta">Cached · 0 credits</span>`
    : isApi && payload.creditsUsed
      ? `<span class="markets-meta">${payload.creditsUsed} credit(s)${payload.remaining != null ? ` · ${payload.remaining} left` : ""}</span>`
      : `<span class="markets-meta">Free markets · 0 credits</span>`;
  const apiBtn =
    isApi && !payload.forceNeeded
      ? ""
      : `<button type="button" class="btn-markets-api" data-api-markets="${matchId}" title="Uses ~2 credits, then cached 12h">Refresh bookmaker BTTS/Totals (~2 credits)</button>`;

  return `
    <div class="markets-panel" data-markets-for="${matchId}">
      <div class="markets-panel__head">
        <strong>All markets</strong>
        ${creditNote}
        ${apiBtn}
        <button type="button" class="markets-close" data-close-markets="${matchId}" aria-label="Close markets">×</button>
      </div>
      ${payload.groups
        .map(
          (g) => `
        <div class="market-group" data-market="${g.key}">
          <h4 class="market-group__title">${g.title}</h4>
          <div class="market-group__odds">
            ${g.outcomes
              .map((o) => {
                const key = selectionKey(matchId, o.id);
                const selected = state.selections.has(key) ? "is-selected" : "";
                return `
                  <button type="button" class="odd-btn market-odd ${selected}"
                    data-match="${matchId}" data-pick="${o.id}" data-odd="${o.price}"
                    data-pick-label="${String(o.label).replace(/"/g, "&quot;")}"
                    data-market="${g.key}">
                    <span class="odd-label">${o.label}</span>
                    <span class="odd-value">${Number(o.price).toFixed(2)}</span>
                  </button>`;
              })
              .join("")}
          </div>
        </div>`
        )
        .join("")}
    </div>`;
}

function renderMatchRow(m) {
  const picks = [
    ["home", m.odds.home],
    ["draw", m.odds.draw],
    ["away", m.odds.away],
  ];
  const isLive = m.when === "live";
  const timeLabel = isLive ? m.kickoff : m.kickoff.replace(/^Today\s+/i, "").replace(/^Tomorrow\s+/i, "");
  const dayTag =
    m.when === "today" ? "Today" : m.when === "tomorrow" ? "Tomorrow" : "";
  const open = openMarketPanels.has(m.id);
  const panel = open
    ? renderMarketsPanel(m.id, marketCacheMem.get(m.id), !marketCacheMem.has(m.id))
    : "";

  return `
    <article class="match-row ${isLive ? "is-live" : ""} ${open ? "is-markets-open" : ""}" data-id="${m.id}">
      <div class="match-meta">
        ${
          isLive
            ? `<span class="match-time match-time--live"><span class="live-dot"></span>${m.kickoff}</span>`
            : `<span class="match-time">${dayTag ? `<em>${dayTag}</em> ` : ""}${timeLabel}</span>`
        }
      </div>

      <div class="match-fixture">
        <div class="match-side match-side--home">
          ${teamCrest(m.home)}
          <span class="match-team">${m.home.name}</span>
          ${isLive && m.score ? `<span class="match-score">${m.score[0]}</span>` : ""}
        </div>
        <div class="match-mid" aria-hidden="true">
          ${isLive ? `<span class="match-live-label">LIVE</span>` : `<span class="match-vs">VS</span>`}
        </div>
        <div class="match-side match-side--away">
          ${teamCrest(m.away)}
          <span class="match-team">${m.away.name}</span>
          ${isLive && m.score ? `<span class="match-score">${m.score[1]}</span>` : ""}
        </div>
      </div>

      <div class="odds-row" role="group" aria-label="1X2 odds">
        ${picks
          .map(([pick, odd]) => {
            const key = selectionKey(m.id, pick);
            const selected = state.selections.has(key) ? "is-selected" : "";
            return `
              <button class="odd-btn ${selected}" type="button"
                data-match="${m.id}" data-pick="${pick}" data-odd="${odd}"
                data-pick-label="${pick === "home" ? m.home.name : pick === "away" ? m.away.name : "Draw"}">
                <span class="odd-label">${PICK_LABELS[pick]}</span>
                <span class="odd-value">${odd.toFixed(2)}</span>
              </button>`;
          })
          .join("")}
        <button class="more-markets ${open ? "is-open" : ""}" type="button" data-more="${m.id}" aria-expanded="${open}" aria-label="All markets for this match">+${moreMarketsCount(m.id)}</button>
      </div>
      ${panel}
    </article>`;
}

function renderMatches() {
  const list = filteredMatches();
  if (!list.length) {
    els.matches.innerHTML = `<div class="match-empty">No matches found for this filter.</div>`;
    return;
  }

  const groups = new Map();
  for (const m of list) {
    if (!groups.has(m.leagueName)) groups.set(m.leagueName, []);
    groups.get(m.leagueName).push(m);
  }

  els.matches.innerHTML = [...groups.entries()]
    .map(([league, matches]) => {
      const liveCount = matches.filter((m) => m.when === "live").length;
      return `
        <section class="league-board">
          <header class="league-board__head">
            <div class="league-board__title">
              <span class="league-board__mark" aria-hidden="true"></span>
              <h3>${league}</h3>
            </div>
            <div class="league-board__meta">
              ${liveCount ? `<span class="league-board__live">${liveCount} live</span>` : ""}
              <span class="league-board__market" aria-hidden="true">
                <span>1</span><span>X</span><span>2</span><span>+</span>
              </span>
            </div>
          </header>
          <div class="league-board__list">
            ${matches.map(renderMatchRow).join("")}
          </div>
        </section>`;
    })
    .join("");
}

function renderSlip() {
  const items = [...state.selections.values()];
  const count = items.length;
  els.slipCount.textContent = String(count);
  els.fabCount.textContent = String(count);
  els.slipEmpty.hidden = count > 0;
  els.slipFooter.hidden = count === 0;

  els.slipList.innerHTML = items
    .map((s) => {
      return `
        <li class="slip-item">
          <div class="slip-item-top">
            <div class="slip-item-copy">
              <span class="slip-league">${s.leagueName}</span>
              <strong>${s.home} vs ${s.away}</strong>
            </div>
            <button class="remove-sel" type="button" data-key="${s.key}" aria-label="Remove">×</button>
          </div>
          <div class="slip-meta">${s.kickoff}</div>
          <div class="slip-pick">
            <span class="slip-pick-label">${PICK_LABELS[s.pick] ? `<em>${PICK_LABELS[s.pick]}</em> ` : ""}${s.pickLabel}</span>
            <span class="slip-odd">${s.odd.toFixed(2)}</span>
          </div>
        </li>`;
    })
    .join("");

  updateTotals();
}

function updateTotals() {
  const items = [...state.selections.values()];
  let totalOdds = 0;
  if (!items.length) {
    totalOdds = 0;
  } else if (state.slipMode === "multi") {
    totalOdds = items.reduce((acc, s) => acc * s.odd, 1);
  } else {
    totalOdds = items.reduce((acc, s) => acc + s.odd, 0) / items.length;
  }

  const win =
    state.slipMode === "multi"
      ? state.stake * totalOdds
      : items.reduce((acc, s) => acc + state.stake * s.odd, 0);

  els.totalOdds.textContent = items.length ? totalOdds.toFixed(2) : "0.00";
  els.potentialWin.textContent = money(win || 0);
}

function toggleSelection(matchId, pick, odd, pickLabel) {
  const match = MATCHES.find((m) => m.id === matchId);
  if (!match) return;

  const key = selectionKey(matchId, pick);

  // One pick per match in multi (typical bookmaker UX)
  for (const [k, sel] of state.selections) {
    if (sel.matchId === matchId && k !== key) state.selections.delete(k);
  }

  if (state.selections.has(key)) {
    state.selections.delete(key);
  } else {
    const fallbackLabel =
      pick === "home" ? match.home.name : pick === "away" ? match.away.name : pick === "draw" ? "Draw" : String(pick);
    state.selections.set(key, {
      key,
      matchId,
      pick,
      odd: Number(odd),
      home: match.home.name,
      away: match.away.name,
      leagueName: match.leagueName,
      kickoff: match.kickoff,
      pickLabel: pickLabel || fallbackLabel,
    });
  }

  renderMatches();
  renderSlip();
}

async function openMatchMarkets(matchId, fromApi = false) {
  if (!fromApi && openMarketPanels.has(matchId)) {
    openMarketPanels.delete(matchId);
    renderMatches();
    return;
  }
  openMarketPanels.add(matchId);
  if (fromApi) marketCacheMem.delete(matchId);
  renderMatches();

  const match = MATCHES.find((m) => m.id === matchId);
  if (!match || !window.MyBetOdds?.fetchEventMarkets) return;

  try {
    if (fromApi) {
      const ok = confirm("Load bookmaker BTTS & Totals? Uses about 2 credits (cached 12 hours).");
      if (!ok) {
        renderMatches();
        return;
      }
    }
    const payload = await window.MyBetOdds.fetchEventMarkets(match, { fromApi });
    marketCacheMem.set(matchId, payload);
    if (payload.creditsUsed > 0) {
      showToast(`Bookmaker markets · ${payload.creditsUsed} credit(s)`);
    }
  } catch (err) {
    marketCacheMem.set(matchId, {
      groups: window.MyBetOdds.syntheticEventMarkets?.(match)?.groups || [],
      source: "synthetic",
      creditsUsed: 0,
      error: err.message,
    });
    showToast(err.message || "Using free markets");
  }
  if (openMarketPanels.has(matchId)) renderMatches();
}

function placeBet() {
  const items = [...state.selections.values()];
  if (!items.length) return;

  const stakeTotal =
    state.slipMode === "multi" ? state.stake : state.stake * items.length;

  if (stakeTotal > state.balance) {
    showToast("Insufficient balance");
    return;
  }
  if (state.stake < 10) {
    showToast("Minimum stake is KSh 10");
    return;
  }

  state.balance -= stakeTotal;
  els.balanceLabel.textContent = money(state.balance);
  state.selections.clear();
  renderMatches();
  renderSlip();
  showToast(`Bet placed · ${money(stakeTotal)} staked`);
}

function soccerHubBase() {
  return "https://soccer.co.ke";
}

function soccerHubUrl(path = "/fixtures") {
  const raw = path.startsWith("/") ? path : `/${path}`;
  const clean = raw === "/" ? "/fixtures" : raw;
  const url = new URL(clean, soccerHubBase());
  url.searchParams.set("embed", "mybet");
  url.searchParams.set("v", "13");
  return url.toString();
}

const newsState = {
  topic: "european-leagues",
  videoOnly: false,
  imageCache: new Map(),
};

const NEWS_CHIPS = [
  { topic: "european-leagues", label: "All Europe" },
  { topic: "kenyan-football", label: "Kenya" },
  { topic: "transfers", label: "Transfers" },
  { topic: "all", label: "Everything" },
  { topic: "premier-league", label: "Premier League" },
  { topic: "la-liga", label: "La Liga" },
  { topic: "bundesliga", label: "Bundesliga" },
  { topic: "serie-a", label: "Serie A" },
  { topic: "ligue-1", label: "Ligue 1" },
];

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isFragileNewsImage(url) {
  if (!url) return true;
  return /news\.google\.com|encrypted-tbn|gstatic\.com\/images|googleusercontent\.com\/news|lh3\.googleusercontent/i.test(
    url
  );
}

function proxyNewsImage(url) {
  if (!url) return "";
  if (url.startsWith("/")) return `${soccerHubBase()}${url}`;
  return `${soccerHubBase()}/api/image?url=${encodeURIComponent(url)}`;
}

function formatNewsWhen(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

async function resolveArticleImage(article) {
  const cached = newsState.imageCache.get(article.id);
  if (cached !== undefined) return cached;
  let url = article.image && !isFragileNewsImage(article.image) ? article.image : null;
  if (!url && article.link) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    try {
      const q = new URLSearchParams({
        link: article.link,
        id: article.id || "",
        title: (article.title || "").slice(0, 180),
      });
      const res = await fetch(`${soccerHubBase()}/api/news-image?${q}`, {
        signal: ctrl.signal,
      });
      const data = await res.json();
      url = data.image && !isFragileNewsImage(data.image) ? data.image : null;
    } catch {
      url = null;
    } finally {
      clearTimeout(timer);
    }
  }
  newsState.imageCache.set(article.id, url);
  return url;
}

const NEWS_PLACEHOLDER = `${soccerHubBase()}/news-placeholder.svg`;

function bindNewsThumb(root, article) {
  const img = root.querySelector(`[data-id="${CSS.escape(article.id)}"] .sc-news-thumb`);
  if (!img) return;
  img.src = NEWS_PLACEHOLDER;
  img.classList.add("is-placeholder");
  resolveArticleImage(article).then((resolved) => {
    if (!resolved) return;
    const proxied = proxyNewsImage(resolved);
    img.onerror = () => {
      if (img.dataset.triedDirect) {
        img.src = NEWS_PLACEHOLDER;
        img.classList.add("is-placeholder");
        return;
      }
      img.dataset.triedDirect = "1";
      img.src = resolved;
    };
    img.onload = () => {
      if (img.src.includes("news-placeholder")) return;
      img.classList.remove("is-placeholder");
    };
    img.src = proxied;
  });
}

function newsCardHtml(a, variant = "") {
  const video = a.videoUrl ? " is-video" : "";
  return `
    <article class="sc-news-card${video}${variant ? ` ${variant}` : ""}" data-id="${escapeHtml(a.id)}">
      <a class="sc-news-media" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">
        <img class="sc-news-thumb" alt="" loading="lazy" referrerpolicy="no-referrer" />
        <span class="sc-news-shade" aria-hidden="true"></span>
        ${a.videoUrl ? '<span class="sc-news-play" aria-hidden="true"></span>' : ""}
      </a>
      <div class="sc-news-body">
        <div class="sc-news-meta">
          ${a.videoUrl ? '<span class="sc-news-badge">VIDEO</span>' : ""}
          <span class="sc-news-source">${escapeHtml(a.source || "Football")}</span>
          <span class="sc-news-date">${escapeHtml(formatNewsWhen(a.pubDate))}</span>
        </div>
        <h3 class="sc-news-title"><a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.title)}</a></h3>
        <p class="sc-news-desc">${escapeHtml(a.description || "")}</p>
        <a class="sc-news-open" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">Open &amp; read →</a>
      </div>
    </article>`;
}

function renderNewsChips(activeTopic) {
  const chips = document.getElementById("mybetNewsChips");
  if (!chips) return;
  chips.innerHTML = NEWS_CHIPS.map(
    (c) =>
      `<button type="button" class="sc-news-chip${c.topic === activeTopic ? " is-active" : ""}" data-topic="${c.topic}">${c.label}</button>`
  ).join("");
}

function renderNewsCards(articles) {
  const grid = document.getElementById("mybetNewsGrid");
  if (!grid) return;
  if (!articles.length) {
    grid.innerHTML = `<div class="sc-news-empty">No stories right now — try another filter.</div>`;
    return;
  }
  const [hero, ...rest] = articles;
  const side = rest.slice(0, 3);
  const more = rest.slice(3);
  grid.innerHTML = `
    <div class="sc-news-top">
      ${newsCardHtml(hero, "is-hero")}
      <div class="sc-news-side">
        ${side.map((a) => newsCardHtml(a, "is-side")).join("")}
      </div>
    </div>
    <div class="sc-news-grid">${more.map((a) => newsCardHtml(a)).join("")}</div>`;
  articles.forEach((a) => bindNewsThumb(grid, a));
}

async function loadMyBetNews(topic, videoOnly = false) {
  const status = document.getElementById("mybetNewsStatus");
  const grid = document.getElementById("mybetNewsGrid");
  newsState.topic = topic;
  newsState.videoOnly = videoOnly;
  if (status) status.textContent = "Loading stories…";
  try {
    const res = await fetch(
      `${soccerHubBase()}/api/news?limit=20&topic=${encodeURIComponent(topic)}`
    );
    if (!res.ok) throw new Error(`News ${res.status}`);
    const data = await res.json();
    let articles = Array.isArray(data.articles) ? data.articles : [];
    if (videoOnly) {
      const vids = articles.filter((a) => a.videoUrl);
      articles = vids.length ? vids : articles.slice(0, 8);
    }
    articles = articles.map((a) => {
      const prev = newsState.imageCache.get(a.id);
      if ((!a.image || isFragileNewsImage(a.image)) && prev) return { ...a, image: prev };
      return a;
    });
    articles.sort((a, b) => {
      const score = (x) =>
        (x.videoUrl ? 2 : 0) + (x.image && !isFragileNewsImage(x.image) ? 1 : 0);
      return score(b) - score(a);
    });
    renderNewsChips(topic);
    renderNewsCards(articles);
    if (status) {
      const videos = articles.filter((a) => a.videoUrl).length;
      status.textContent = articles.length
        ? `${articles.length} stories${videos ? ` · ${videos} with video` : ""} · auto-updates`
        : "No stories right now.";
    }
  } catch (err) {
    console.warn(err);
    if (status) status.textContent = "Could not load news. Try again.";
    if (grid) grid.innerHTML = "";
  }
}

function setNewsMode(btn) {
  const feed = document.getElementById("mybetNews");
  const frame = document.getElementById("soccerHubFrame");
  const iframe = document.getElementById("soccerHub");
  document.querySelectorAll("#newsHubNav button").forEach((b) => b.classList.remove("is-active"));
  btn?.classList.add("is-active");

  if (btn?.dataset.mode === "frame") {
    feed.hidden = true;
    frame.hidden = false;
    if (iframe) iframe.src = soccerHubUrl(btn.dataset.hub || "/fixtures");
    return;
  }

  feed.hidden = false;
  frame.hidden = true;
  if (iframe) iframe.removeAttribute("src");
  loadMyBetNews(btn?.dataset.topic || "european-leagues", btn?.dataset.video === "1");
}

function setView(view) {
  const app = document.querySelector(".app");
  const newsView = document.getElementById("newsView");
  const isNews = view === "news";

  app.classList.toggle("is-news", isNews);
  newsView.hidden = !isNews;

  document.querySelectorAll(".product-nav a").forEach((a) => a.classList.remove("is-active"));
  document.querySelectorAll(".mobile-nav button").forEach((b) => b.classList.remove("is-active"));
  if (isNews) {
    document.getElementById("navNews").classList.add("is-active");
    document.querySelector('.mobile-nav button[data-mobile="news"]')?.classList.add("is-active");
    const active =
      document.querySelector("#newsHubNav button.is-active") ||
      document.querySelector("#newsHubNav button[data-mode='feed']");
    setNewsMode(active);
  } else {
    document.getElementById("navSports").classList.add("is-active");
    document.querySelector('.mobile-nav button[data-mobile="home"]')?.classList.add("is-active");
  }

  if (isNews) history.replaceState(null, "", "#news");
  else if (location.hash === "#news") history.replaceState(null, "", location.pathname + location.search);
}

function bindUI() {
  document.querySelector(".product-nav").addEventListener("click", (e) => {
    const link = e.target.closest("a[data-view]");
    if (!link) return;
    e.preventDefault();
    setView(link.dataset.view);
    if (link.dataset.live === "1") showLiveBoard();
    else stopLivePolling();
  });

  document.getElementById("newsHubNav").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-mode]");
    if (!btn) return;
    setNewsMode(btn);
  });

  document.getElementById("mybetNewsChips")?.addEventListener("click", (e) => {
    const chip = e.target.closest("button[data-topic]");
    if (!chip) return;
    document.querySelectorAll("#newsHubNav button").forEach((b) => b.classList.remove("is-active"));
    document.querySelector("#newsHubNav button[data-mode='feed']")?.classList.add("is-active");
    loadMyBetNews(chip.dataset.topic, false);
  });

  document.getElementById("leagueList").addEventListener("click", (e) => {
    const btn = e.target.closest(".league");
    if (!btn) return;
    document.querySelectorAll(".league").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.league = btn.dataset.league;
    if (btn.dataset.league === "live") {
      showLiveBoard();
      return;
    }
    stopLivePolling();
    if (btn.dataset.league === "all") state.filter = "all";
    renderMatches();
    // League clicks use cache only — Smart Sync in admin spends credits on purpose
    if (btn.dataset.league === "all") {
      refreshOddsIfNeeded();
    }
  });

  document.querySelector(".tabs").addEventListener("click", (e) => {
    const tab = e.target.closest(".tab");
    if (!tab) return;
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("is-active"));
    tab.classList.add("is-active");
    state.filter = tab.dataset.filter;
    renderMatches();
    if (tab.dataset.filter === "live") {
      state.league = "live";
      document.querySelectorAll(".league").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.league === "live");
      });
      syncLiveNow();
      startLivePolling();
    } else {
      stopLivePolling();
    }
  });

  els.matches.addEventListener("click", (e) => {
    const closeBtn = e.target.closest("[data-close-markets]");
    if (closeBtn) {
      openMarketPanels.delete(closeBtn.dataset.closeMarkets);
      renderMatches();
      return;
    }
    const apiBtn = e.target.closest("[data-api-markets]");
    if (apiBtn) {
      openMatchMarkets(apiBtn.dataset.apiMarkets, true);
      return;
    }
    const more = e.target.closest(".more-markets");
    if (more) {
      openMatchMarkets(more.dataset.more, false);
      return;
    }
    const btn = e.target.closest(".odd-btn");
    if (!btn) return;
    toggleSelection(btn.dataset.match, btn.dataset.pick, btn.dataset.odd, btn.dataset.pickLabel);
  });

  els.slipList.addEventListener("click", (e) => {
    const btn = e.target.closest(".remove-sel");
    if (!btn) return;
    state.selections.delete(btn.dataset.key);
    renderMatches();
    renderSlip();
  });

  document.getElementById("clearSlip").addEventListener("click", () => {
    state.selections.clear();
    renderMatches();
    renderSlip();
  });

  document.querySelector(".slip-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    document.querySelectorAll(".slip-tabs button").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.slipMode = btn.dataset.slip;
    updateTotals();
  });

  els.stakeInput.addEventListener("input", () => {
    state.stake = Number(els.stakeInput.value) || 0;
    updateTotals();
  });

  document.querySelector(".quick-stakes").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-stake]");
    if (!btn) return;
    state.stake = Number(btn.dataset.stake);
    els.stakeInput.value = String(state.stake);
    updateTotals();
  });

  document.getElementById("placeBet").addEventListener("click", placeBet);

  els.searchInput.addEventListener("input", () => {
    state.search = els.searchInput.value.trim();
    renderMatches();
  });

  document.getElementById("loginBtn").addEventListener("click", () => {
    showToast("Demo login — explore freely");
  });
  document.getElementById("registerBtn").addEventListener("click", () => {
    showToast("Registration is demo-only");
  });

  document.querySelector(".mobile-nav").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const view = btn.dataset.mobile;
    if (view === "news") {
      setView("news");
      return;
    }
    if (view === "home" || view === "live" || view === "account") {
      setView("sports");
    }

    document.querySelectorAll(".mobile-nav button").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    if (view === "slip") {
      els.betslip.classList.toggle("is-open-mobile");
    } else {
      els.betslip.classList.remove("is-open-mobile");
    }
    if (view === "live") {
      showLiveBoard();
    } else {
      stopLivePolling();
    }
  });
}

bindUI();
renderMatches();
renderSlip();
els.balanceLabel.textContent = money(state.balance);
if (location.hash === "#news") setView("news");
refreshOddsIfNeeded();

/* Advert / promo carousel.
   Desktop: classic text/gradient slides (pre image-banner).
   Mobile: full-bleed image ads + animated brand (unchanged). */
const PROMO_SLIDES_DESKTOP = [
  {
    kicker: "Today’s special",
    title: "Boosted odds on EPL",
    text: "Pick 3+ legs and unlock up to 50% odds boost.",
    cta: "Bet now",
    theme: "a",
  },
  {
    kicker: "Jackpot",
    title: "13-game jackpot",
    text: "Pool standing at KSh 15,240,000",
    cta: "Play jackpot",
    theme: "b",
  },
  {
    kicker: "Advert",
    title: "Advertise with MyBet",
    text: "Put your brand in front of football fans every day.",
    cta: "Contact us",
    theme: "c",
  },
];

const PROMO_SLIDES_MOBILE = [
  {
    kicker: "Odds Boost",
    title: "Boost your odds every day",
    text: "Get boosted prices on selected football markets.",
    cta: "Bet now",
    image: "assets/odds-boost.jpg?v=1",
    theme: "a",
    fullBleed: true,
  },
  {
    kicker: "Jackpot",
    title: "13-game jackpot",
    text: "Pool standing at KSh 15,240,000",
    cta: "Play jackpot",
    image: "assets/advert-jackpot.svg?v=2",
    theme: "b",
    fullBleed: true,
  },
  {
    kicker: "Advertise",
    title: "Advertise with MyBet",
    text: "Put your brand in front of football fans every day.",
    cta: "Bet now",
    theme: "brand",
    animatedBrand: true,
  },
];

const promoState = { index: 0, timer: null, paused: false, mobile: null };

function isPromoMobile() {
  return window.matchMedia("(max-width: 780px)").matches;
}

function getPromoSlides() {
  return isPromoMobile() ? PROMO_SLIDES_MOBILE : PROMO_SLIDES_DESKTOP;
}

function renderPromo() {
  const track = document.getElementById("promoTrack");
  const dots = document.getElementById("promoDots");
  if (!track) return;

  promoState.mobile = isPromoMobile();
  const slides = getPromoSlides();

  track.innerHTML = slides.map((s, i) => {
    const fullBleed = !!s.fullBleed && !!s.image;
    const bg = s.image
      ? fullBleed
        ? `background-image: url('${escapeHtml(s.image)}');`
        : `background-image: linear-gradient(90deg, rgba(7,6,15,0.85) 0%, rgba(7,6,15,0.2) 70%), url('${escapeHtml(s.image)}');`
      : "";
    if (fullBleed) {
      return `
      <article class="promo-slide promo-slide--image${i === 0 ? " is-active" : ""}" style="${bg}" aria-hidden="${i === 0 ? "false" : "true"}" role="button" tabindex="0" data-promo-cta="${i}" aria-label="${escapeHtml(s.title || s.kicker || "Advert")}">
      </article>`;
    }
    if (s.animatedBrand) {
      return `
      <article class="promo-slide promo-slide--brand${i === 0 ? " is-active" : ""}" aria-hidden="${i === 0 ? "false" : "true"}" data-promo-cta="${i}">
        <div class="brand-ad">
          <div class="brand-ad__copy">
            <p class="brand-ad__kicker">Advertise with</p>
            <h2 class="brand-ad__logo" aria-label="MyBet">
              <span class="brand-ad__my">My</span><span class="brand-ad__bet">Bet</span>
            </h2>
            <p class="brand-ad__text">Put your brand in front of football fans every day.</p>
          </div>
          <button class="brand-ad__cta" type="button" data-promo-cta="${i}">
            <span class="brand-ad__cta-pulse" aria-hidden="true"></span>
            <span class="brand-ad__cta-label">Bet now</span>
          </button>
        </div>
      </article>`;
    }
    return `
      <article class="promo-slide promo-slide--${s.theme || "a"}${i === 0 ? " is-active" : ""}" style="${bg}" aria-hidden="${i === 0 ? "false" : "true"}">
        <div class="promo-copy">
          <p class="promo-kicker">${escapeHtml(s.kicker || "")}</p>
          <h2>${escapeHtml(s.title || "")}</h2>
          <p class="promo-text">${escapeHtml(s.text || "")}</p>
        </div>
        <button class="btn btn-dark promo-cta" type="button" data-promo-cta="${i}">${escapeHtml(s.cta || "Learn more")}</button>
      </article>`;
  }).join("");

  if (dots) dots.innerHTML = "";
  promoState.index = 0;
}

function showPromo(next) {
  const slides = document.querySelectorAll(".promo-slide");
  if (!slides.length) return;
  const count = slides.length;
  promoState.index = ((next % count) + count) % count;
  slides.forEach((el, i) => {
    const active = i === promoState.index;
    el.classList.toggle("is-active", active);
    el.setAttribute("aria-hidden", String(!active));
  });
}

function startPromoTimer() {
  stopPromoTimer();
  promoState.timer = setInterval(() => {
    if (!promoState.paused) showPromo(promoState.index + 1);
  }, 5000);
}

function stopPromoTimer() {
  if (promoState.timer) clearInterval(promoState.timer);
  promoState.timer = null;
}

function bindPromo() {
  const root = document.getElementById("promo");
  if (!root) return;

  document.getElementById("promoPrev").addEventListener("click", () => {
    showPromo(promoState.index - 1);
    startPromoTimer();
  });
  document.getElementById("promoNext").addEventListener("click", () => {
    showPromo(promoState.index + 1);
    startPromoTimer();
  });
  document.getElementById("promoTrack").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-promo-cta]");
    if (!btn) return;
    const slide = getPromoSlides()[Number(btn.dataset.promoCta)];
    if (slide?.href) window.open(slide.href, "_blank", "noopener");
    else showToast(`${slide?.cta || "Advert"} · demo`);
  });

  root.addEventListener("mouseenter", () => (promoState.paused = true));
  root.addEventListener("mouseleave", () => (promoState.paused = false));
  root.addEventListener("focusin", () => (promoState.paused = true));
  root.addEventListener("focusout", () => (promoState.paused = false));

  window.matchMedia("(max-width: 780px)").addEventListener("change", () => {
    if (promoState.mobile === isPromoMobile()) return;
    renderPromo();
    startPromoTimer();
  });

  startPromoTimer();
}

renderPromo();
bindPromo();

/* Interactive polish: header state, ripples, pulse on totals, promo swipe */
(function initPolish() {
  const header = document.querySelector(".header");
  const onScroll = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Entrance animation runs only on first load
  setTimeout(() => document.querySelector(".app")?.classList.add("is-ready"), 1500);

  // Ripple feedback on press
  document.addEventListener("pointerdown", (e) => {
    const target = e.target.closest(
      ".btn, .promo-cta, .quick-stakes button, .slip-tabs button, .tab, .odd-btn, .mobile-nav button, .link-btn"
    );
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.1;
    const span = document.createElement("span");
    span.className = "ripple";
    span.style.width = span.style.height = `${size}px`;
    span.style.left = `${e.clientX - rect.left - size / 2}px`;
    span.style.top = `${e.clientY - rect.top - size / 2}px`;
    target.appendChild(span);
    span.addEventListener("animationend", () => span.remove());
  });

  // Pulse totals whenever they change
  const pulse = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    new MutationObserver(() => {
      el.classList.remove("is-bump");
      void el.offsetWidth;
      el.classList.add("is-bump");
    }).observe(el, { childList: true, characterData: true, subtree: true });
  };
  pulse("totalOdds");
  pulse("potentialWin");

  // Swipe between adverts on touch screens
  const promo = document.getElementById("promo");
  if (promo) {
    let startX = null;
    promo.addEventListener("touchstart", (e) => {
      startX = e.touches[0].clientX;
    }, { passive: true });
    promo.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) < 40) return;
      showPromo(promoState.index + (dx < 0 ? 1 : -1));
      startPromoTimer();
    });
  }
})();

/* Footer link interactions */
document.querySelector(".footer")?.addEventListener("click", (e) => {
  const nav = e.target.closest("[data-footer-nav]");
  if (nav) {
    e.preventDefault();
    const dest = nav.dataset.footerNav;
    if (dest === "news") {
      setView("news");
    } else {
      setView("sports");
      if (dest === "live") showLiveBoard();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  const link = e.target.closest("[data-footer-link]");
  if (link) {
    e.preventDefault();
    showToast(`${link.textContent.trim()} · coming soon`);
  }
});
