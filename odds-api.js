/**
 * The Odds API → MyBet match sync (quota-safe).
 * - Cache by league (default 12h TTL)
 * - Fetch 1 league at a time when needed
 * - Merge into existing board (never wipe fresh leagues)
 * - uk + h2h only = 1 credit per league request
 */
(function (global) {
  const ADMIN_MATCHES_KEY = "mybet_admin_matches";
  const SPORTSBOOK_MATCHES_KEY = "mybet_sportsbook_matches";
  const SETTINGS_KEY = "mybet_admin_settings";
  const CACHE_META_KEY = "mybet_odds_cache_meta";
  const EVENT_MARKETS_KEY = "mybet_event_markets";
  const SHARED_DB_URL = "data/sportsbook-db.json";
  const DEFAULT_CACHE_HOURS = 24; // odds board stays warm longer
  const EVENT_MARKETS_TTL_MS = 12 * 60 * 60 * 1000; // 12h per-match markets cache
  // Keep API market pulls cheap: 2 markets × 1 region = ~2 credits
  const EVENT_MARKET_KEYS = "btts,totals";
  let sharedDbHydrated = false;

  const SPORTS = [
    { key: "soccer_epl", league: "epl", name: "Premier League" },
    { key: "soccer_spain_la_liga", league: "laliga", name: "La Liga" },
    { key: "soccer_italy_serie_a", league: "seriea", name: "Serie A" },
    { key: "soccer_germany_bundesliga", league: "bundesliga", name: "Bundesliga" },
    { key: "soccer_uefa_champs_league", league: "ucl", name: "Champions League" },
  ];

  const LEAGUE_ALIASES = { kepl: "kpl", kpl: "kpl" };

  const PREFERRED_BOOKS = ["bet365", "williamhill", "skybet", "paddypower", "unibet_uk", "betfair_ex_uk"];

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveJSON(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function getSettings() {
    return loadJSON(SETTINGS_KEY, {
      defaultStake: 50,
      promoMs: 5500,
      oddsApiKey: "",
      oddsCacheHours: DEFAULT_CACHE_HOURS,
    });
  }

  function getApiKey() {
    const settings = getSettings();
    return (
      (settings.oddsApiKey && String(settings.oddsApiKey).trim()) ||
      (global.MYBET_ODDS_API_KEY && String(global.MYBET_ODDS_API_KEY).trim()) ||
      ""
    );
  }

  function cacheHours() {
    const h = Number(getSettings().oddsCacheHours);
    return Number.isFinite(h) && h >= 1 ? h : DEFAULT_CACHE_HOURS;
  }

  function loadCacheMeta() {
    const meta = loadJSON(CACHE_META_KEY, { leagues: {} });
    meta.leagues = meta.leagues || {};
    // Backfill from previous bulk sync so we don't burn credits again
    if (!Object.keys(meta.leagues).length) {
      const settings = getSettings();
      const board = loadJSON(ADMIN_MATCHES_KEY, []);
      const apiLeagues = [...new Set(board.filter((m) => String(m.id || "").startsWith("odds_")).map((m) => m.league))];
      if (apiLeagues.length && settings.lastOddsSync) {
        for (const league of apiLeagues) {
          meta.leagues[league] = { at: settings.lastOddsSync, count: 0, backfilled: true };
        }
        saveJSON(CACHE_META_KEY, meta);
      }
    }
    return meta;
  }

  function saveCacheMeta(meta) {
    saveJSON(CACHE_META_KEY, meta);
  }

  function normalizeLeague(league) {
    if (!league || league === "all" || league === "live") return null;
    if (LEAGUE_ALIASES[league]) return LEAGUE_ALIASES[league] === "kpl" ? null : league;
    const sport = SPORTS.find((s) => s.league === league);
    return sport ? sport.league : null;
  }

  function sportForLeague(league) {
    const id = normalizeLeague(league);
    return id ? SPORTS.find((s) => s.league === id) : null;
  }

  function isLeagueFresh(league, meta = loadCacheMeta()) {
    const id = normalizeLeague(league);
    if (!id) return true;
    const at = meta.leagues?.[id]?.at;
    if (!at) return false;
    return Date.now() - at < cacheHours() * 3600 * 1000;
  }

  function staleSports(force = false) {
    const meta = loadCacheMeta();
    if (force) return [...SPORTS];
    return SPORTS.filter((s) => !isLeagueFresh(s.league, meta));
  }

  function estimateCredits(options = {}) {
    const list = options.force ? SPORTS : staleSports(false);
    if (options.leagues?.length) {
      const wanted = new Set(options.leagues.map(normalizeLeague).filter(Boolean));
      return list.filter((s) => wanted.has(s.league)).length;
    }
    if (options.league) {
      const sport = sportForLeague(options.league);
      if (!sport) return 0;
      return options.force || !isLeagueFresh(sport.league) ? 1 : 0;
    }
    return list.length;
  }

  function shortName(name) {
    const parts = String(name)
      .replace(/[^a-zA-Z0-9 ]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1].slice(0, 2)).toUpperCase();
    }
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
      return { when: "live", day: "today", live: true, time: `${Math.min(mins, 90)}'`, kickoff: `${Math.min(mins, 90)}'` };
    }
    if (d >= startToday && d < startTomorrow) {
      return { when: "today", day: "today", live: false, time: formatKickoff(d), kickoff: `Today ${formatKickoff(d)}` };
    }
    if (d >= startTomorrow && d < startDayAfter) {
      return {
        when: "tomorrow",
        day: "tomorrow",
        live: false,
        time: formatKickoff(d),
        kickoff: `Tomorrow ${formatKickoff(d)}`,
      };
    }
    const label = d.toLocaleDateString("en-KE", { day: "numeric", month: "short" });
    return { when: "today", day: "today", live: false, time: `${label} ${formatKickoff(d)}`, kickoff: `${label} ${formatKickoff(d)}` };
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
    return {
      home: Number(home),
      draw: Number(draw),
      away: Number(away),
      book: book?.title || "",
    };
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

  function adminToSportsbook(m) {
    const leagueName =
      {
        epl: "Premier League",
        laliga: "La Liga",
        seriea: "Serie A",
        bundesliga: "Bundesliga",
        ucl: "Champions League",
        afcon: "AFCON Qualifiers",
        kpl: "Kenya Premier League",
        kepl: "Kenya Premier League",
      }[m.league] || m.league;

    const when = m.live ? "live" : m.day === "tomorrow" ? "tomorrow" : "today";
    let kickoff = m.time || "";
    if (m.completed && !m.live) {
      kickoff = m.score ? `FT ${m.score}` : "FT";
    } else if (!m.live && when === "today" && !/^today/i.test(kickoff) && kickoff !== "FT") {
      kickoff = `Today ${kickoff}`;
    } else if (!m.live && when === "tomorrow" && !/^tomorrow/i.test(kickoff)) {
      kickoff = `Tomorrow ${kickoff}`;
    }

    let score = null;
    if (m.score) {
      const parts = String(m.score).split(/\s*-\s*/).map((n) => Number(n));
      if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) score = parts;
    }

    return {
      id: m.id,
      eventId: m.eventId || (String(m.id || "").startsWith("odds_") ? String(m.id).slice(5) : null),
      sport_key: m.sport_key || sportForLeague(m.league)?.key || null,
      league: m.league === "kpl" ? "kepl" : m.league,
      leagueName,
      when,
      kickoff,
      home: {
        name: m.home,
        short: shortName(m.home),
        color: teamColor(m.home),
        logo: (global.MyBetLogos && global.MyBetLogos.resolveTeamLogo(m.home)) || "",
      },
      away: {
        name: m.away,
        short: shortName(m.away),
        color: teamColor(m.away),
        logo: (global.MyBetLogos && global.MyBetLogos.resolveTeamLogo(m.away)) || "",
      },
      score,
      odds: {
        home: Number(m.odds?.["1"] ?? m.odds?.home ?? 0),
        draw: Number(m.odds?.X ?? m.odds?.draw ?? 0),
        away: Number(m.odds?.["2"] ?? m.odds?.away ?? 0),
      },
    };
  }

  function publishSportsbook(adminMatches) {
    const sportsbook = (adminMatches || [])
      .map(adminToSportsbook)
      .filter((m) => m.odds.home && m.odds.draw && m.odds.away);
    saveJSON(SPORTSBOOK_MATCHES_KEY, sportsbook);
    return sportsbook;
  }

  function buildSharedDbPayload(adminMatches, extra = {}) {
    const matches = Array.isArray(adminMatches) ? adminMatches : loadJSON(ADMIN_MATCHES_KEY, []);
    const sportsbook = publishSportsbook(matches);
    const meta = loadCacheMeta();
    return {
      version: 1,
      updatedAt: Date.now(),
      source: "the-odds-api",
      creditsUsed: extra.creditsUsed ?? 0,
      remaining: extra.remaining ?? getSettings().lastOddsRemaining ?? null,
      matches,
      sportsbook,
      meta,
    };
  }

  function applySharedDb(db) {
    if (!db || !Array.isArray(db.sportsbook) || !db.sportsbook.length) return null;
    const sportsbook = db.sportsbook.filter((m) => String(m.id || "").startsWith("odds_"));
    if (!sportsbook.length) return null;

    saveJSON(SPORTSBOOK_MATCHES_KEY, sportsbook);
    if (Array.isArray(db.matches) && db.matches.length) {
      saveJSON(ADMIN_MATCHES_KEY, db.matches);
    }
    if (db.meta?.leagues) {
      saveCacheMeta({ leagues: db.meta.leagues });
    } else {
      const leagues = {};
      const at = db.updatedAt || Date.now();
      for (const m of sportsbook) {
        const lg = m.league === "kepl" ? "kpl" : m.league;
        if (!lg || leagues[lg]) continue;
        leagues[lg] = { at, count: 0, fromSharedDb: true };
      }
      for (const lg of Object.keys(leagues)) {
        leagues[lg].count = sportsbook.filter((m) => (m.league === "kepl" ? "kpl" : m.league) === lg).length;
      }
      saveCacheMeta({ leagues });
    }

    const settings = getSettings();
    settings.lastOddsSync = db.updatedAt || Date.now();
    if (db.remaining != null) settings.lastOddsRemaining = db.remaining;
    settings.lastOddsFromSharedDb = true;
    saveJSON(SETTINGS_KEY, settings);
    sharedDbHydrated = true;
    return {
      count: sportsbook.length,
      sportsbook,
      updatedAt: db.updatedAt || Date.now(),
      source: "shared-db",
      creditsUsed: 0,
    };
  }

  /**
   * Load the shared site database (0 Odds API credits).
   * Prefer this over live API for all visitors.
   */
  async function hydrateFromSharedDb(options = {}) {
    const force = !!options.force;
    if (sharedDbHydrated && !force) {
      const board = loadJSON(SPORTSBOOK_MATCHES_KEY, []);
      if (board.some((m) => String(m.id || "").startsWith("odds_"))) {
        return { hydrated: true, skipped: true, reason: "already-hydrated", sportsbook: board, creditsUsed: 0 };
      }
    }

    const local = loadJSON(SPORTSBOOK_MATCHES_KEY, []);
    const localHasApi = local.some((m) => String(m.id || "").startsWith("odds_"));
    const meta = loadCacheMeta();
    const anyFresh = SPORTS.some((s) => isLeagueFresh(s.league, meta));
    if (localHasApi && anyFresh && !force) {
      sharedDbHydrated = true;
      return { hydrated: true, skipped: true, reason: "local-fresh", sportsbook: local, creditsUsed: 0 };
    }

    try {
      const bust = `v=${Date.now()}`;
      const res = await fetch(`${SHARED_DB_URL}?${bust}`, { cache: "no-store" });
      if (!res.ok) {
        return { hydrated: false, reason: `http-${res.status}`, creditsUsed: 0, sportsbook: local };
      }
      const db = await res.json();
      const ageMs = db?.updatedAt ? Date.now() - db.updatedAt : null;
      const maxAgeMs = cacheHours() * 3600 * 1000;
      // Always prefer shared DB over empty local; skip only if local is fresher
      if (localHasApi && anyFresh && ageMs != null && meta) {
        const localAt = Math.max(0, ...Object.values(meta.leagues || {}).map((r) => r?.at || 0));
        if (localAt && db.updatedAt && localAt >= db.updatedAt && !force) {
          sharedDbHydrated = true;
          return { hydrated: true, skipped: true, reason: "local-newer", sportsbook: local, creditsUsed: 0 };
        }
      }
      if (ageMs != null && ageMs > maxAgeMs * 2 && localHasApi && !force) {
        // Shared DB very stale but local has data — keep local
        sharedDbHydrated = true;
        return { hydrated: true, skipped: true, reason: "shared-stale", sportsbook: local, ageMs, creditsUsed: 0 };
      }
      const applied = applySharedDb(db);
      if (!applied) return { hydrated: false, reason: "empty-db", creditsUsed: 0, sportsbook: local };
      return { hydrated: true, ...applied, ageMs };
    } catch (err) {
      return { hydrated: false, reason: err.message || String(err), creditsUsed: 0, sportsbook: local };
    }
  }

  function downloadSharedDb(adminMatches, extra = {}) {
    const payload = buildSharedDbPayload(adminMatches, extra);
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sportsbook-db.json";
    a.click();
    URL.revokeObjectURL(url);
    return payload;
  }

  function mergeAdminMatches(existing, incoming, leagueIds) {
    const drop = new Set(leagueIds);
    const kept = (existing || []).filter((m) => !drop.has(m.league));
    const merged = kept.concat(incoming);
    merged.sort((a, b) => String(a.commence_time || a.time || "").localeCompare(String(b.commence_time || b.time || "")));
    return merged;
  }

  async function fetchSportOdds(sport, apiKey) {
    const url = new URL(`https://api.the-odds-api.com/v4/sports/${sport.key}/odds`);
    // 1 region × 1 market = 1 credit per call
    url.searchParams.set("regions", "uk");
    url.searchParams.set("markets", "h2h");
    url.searchParams.set("oddsFormat", "decimal");
    url.searchParams.set("apiKey", apiKey);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`${sport.name}: ${res.status} ${text.slice(0, 120)}`);
    }
    const remaining = res.headers.get("x-requests-remaining");
    const used = res.headers.get("x-requests-used");
    const data = await res.json();
    return {
      events: Array.isArray(data) ? data : [],
      remaining: remaining != null ? Number(remaining) : null,
      used: used != null ? Number(used) : null,
    };
  }

  /**
   * @param {object} options
   * @param {string} [options.apiKey]
   * @param {string} [options.league] single league id (epl, laliga, …)
   * @param {string[]} [options.leagues]
   * @param {boolean} [options.force] ignore cache TTL
   * @param {boolean} [options.bootstrap] full board: sync all stale leagues
   */
  async function syncLiveOdds(options = {}) {
    const apiKey = options.apiKey || getApiKey();
    if (!apiKey) throw new Error("Add your The Odds API key in Settings first.");

    let sports = [];
    if (options.bootstrap) {
      const board = loadJSON(SPORTSBOOK_MATCHES_KEY, []);
      const hasApi = board.some((m) => String(m.id || "").startsWith("odds_"));
      // Already have real fixtures → use cache (0 credits)
      if (hasApi) {
        return {
          count: board.length,
          fetched: 0,
          creditsUsed: 0,
          remaining: getSettings().lastOddsRemaining ?? null,
          errors: [],
          skipped: true,
          reason: "use-cache",
          adminMatches: loadJSON(ADMIN_MATCHES_KEY, []),
          sportsbook: board,
        };
      }
      // No local fixtures: public site must NOT burn credits — shared DB should hydrate first
      if (!options.allowApiBootstrap) {
        return {
          count: 0,
          fetched: 0,
          creditsUsed: 0,
          remaining: getSettings().lastOddsRemaining ?? null,
          errors: [],
          skipped: true,
          reason: "await-shared-db",
          adminMatches: loadJSON(ADMIN_MATCHES_KEY, []),
          sportsbook: board,
        };
      }
      // Admin / explicit bootstrap may spend credits once
      sports = [...SPORTS];
    } else if (options.league) {
      const sport = sportForLeague(options.league);
      if (!sport) {
        return {
          count: 0,
          fetched: 0,
          creditsUsed: 0,
          remaining: getSettings().lastOddsRemaining ?? null,
          errors: [],
          skipped: true,
          reason: "unsupported-league",
          adminMatches: loadJSON(ADMIN_MATCHES_KEY, []),
          sportsbook: loadJSON(SPORTSBOOK_MATCHES_KEY, []),
        };
      }
      if (!options.force && isLeagueFresh(sport.league)) {
        const board = loadJSON(SPORTSBOOK_MATCHES_KEY, []);
        return {
          count: board.filter((m) => m.league === sport.league || (sport.league === "epl" && m.league === "epl")).length,
          fetched: 0,
          creditsUsed: 0,
          remaining: getSettings().lastOddsRemaining ?? null,
          errors: [],
          skipped: true,
          reason: "cache-fresh",
          adminMatches: loadJSON(ADMIN_MATCHES_KEY, []),
          sportsbook: board,
        };
      }
      sports = [sport];
    } else if (options.leagues?.length) {
      sports = options.leagues.map(sportForLeague).filter(Boolean);
      if (!options.force) sports = sports.filter((s) => !isLeagueFresh(s.league));
    } else {
      sports = staleSports(!!options.force);
    }

    if (!sports.length) {
      const board = loadJSON(SPORTSBOOK_MATCHES_KEY, []);
      return {
        count: board.length,
        fetched: 0,
        creditsUsed: 0,
        remaining: getSettings().lastOddsRemaining ?? null,
        errors: [],
        skipped: true,
        reason: "all-fresh",
        adminMatches: loadJSON(ADMIN_MATCHES_KEY, []),
        sportsbook: board,
      };
    }

    const incoming = [];
    let remaining = null;
    const errors = [];
    let creditsUsed = 0;
    const meta = loadCacheMeta();
    meta.leagues = meta.leagues || {};

    for (const sport of sports) {
      try {
        const { events, remaining: left } = await fetchSportOdds(sport, apiKey);
        creditsUsed += 1;
        if (left != null) remaining = left;
        for (const event of events) {
          const row = toAdminMatch(event, sport);
          if (row) incoming.push(row);
        }
        meta.leagues[sport.league] = { at: Date.now(), count: events.length, sport: sport.key };
      } catch (err) {
        errors.push(err.message || String(err));
      }
    }

    if (!incoming.length && creditsUsed === 0) {
      throw new Error(errors[0] || "No odds returned. Check your key or quota.");
    }

    const leagueIds = sports.map((s) => s.league);
    const existing = loadJSON(ADMIN_MATCHES_KEY, []);
    const adminMatches = mergeAdminMatches(existing, incoming, leagueIds);
    saveJSON(ADMIN_MATCHES_KEY, adminMatches);
    saveCacheMeta(meta);
    const sportsbook = publishSportsbook(adminMatches);

    const settings = getSettings();
    settings.oddsApiKey = apiKey;
    settings.lastOddsSync = Date.now();
    if (remaining != null) settings.lastOddsRemaining = remaining;
    settings.lastOddsCreditsUsed = creditsUsed;
    saveJSON(SETTINGS_KEY, settings);

    return {
      count: adminMatches.length,
      fetched: incoming.length,
      creditsUsed,
      remaining,
      errors,
      skipped: false,
      leagues: leagueIds,
      adminMatches,
      sportsbook,
    };
  }

  function loadSportsbookMatches(fallback) {
    return loadJSON(SPORTSBOOK_MATCHES_KEY, fallback || []);
  }

  function cacheStatus() {
    const meta = loadCacheMeta();
    const hours = cacheHours();
    return SPORTS.map((s) => {
      const row = meta.leagues?.[s.league];
      const ageMs = row?.at ? Date.now() - row.at : null;
      return {
        league: s.league,
        name: s.name,
        fresh: isLeagueFresh(s.league, meta),
        at: row?.at || null,
        ageHours: ageMs != null ? +(ageMs / 3600000).toFixed(1) : null,
        ttlHours: hours,
      };
    });
  }

  const LIVE_SCORE_MIN_MS = 10 * 60 * 1000; // 10 min cooldown between live score pulls

  function parseScorePair(event) {
    if (!event?.scores?.length) return null;
    const home = event.scores.find((s) => s.name === event.home_team);
    const away = event.scores.find((s) => s.name === event.away_team);
    if (!home || !away) return null;
    const h = Number(home.score);
    const a = Number(away.score);
    if (Number.isNaN(h) || Number.isNaN(a)) return null;
    return [h, a];
  }

  function liveMinute(iso) {
    const started = new Date(iso).getTime();
    if (!Number.isFinite(started) || started > Date.now()) return "LIVE";
    const mins = Math.max(1, Math.floor((Date.now() - started) / 60000));
    if (mins <= 45) return `${mins}'`;
    if (mins <= 60) return "HT";
    return `${Math.min(mins, 90)}'`;
  }

  async function fetchSportScores(sport, apiKey) {
    // No daysFrom → 1 credit (live + upcoming only)
    const url = new URL(`https://api.the-odds-api.com/v4/sports/${sport.key}/scores`);
    url.searchParams.set("apiKey", apiKey);
    const res = await fetch(url.toString());
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`${sport.name} scores: ${res.status} ${text.slice(0, 120)}`);
    }
    const remaining = res.headers.get("x-requests-remaining");
    const data = await res.json();
    return {
      events: Array.isArray(data) ? data : [],
      remaining: remaining != null ? Number(remaining) : null,
    };
  }

  /**
   * Sync live scores onto the board. Quota-safe:
   * - 1 credit per league
   * - skips if last live sync < 90s ago (unless force)
   * - only leagues that have fixtures on the board (or all SPORTS if empty)
   */
  async function syncLiveScores(options = {}) {
    const apiKey = options.apiKey || getApiKey();
    if (!apiKey) throw new Error("Add your The Odds API key in Settings first.");

    const settings = getSettings();
    const last = Number(settings.lastLiveScoreSync) || 0;
    if (!options.force && last && Date.now() - last < LIVE_SCORE_MIN_MS) {
      const board = loadJSON(SPORTSBOOK_MATCHES_KEY, []);
      return {
        skipped: true,
        reason: "live-cooldown",
        creditsUsed: 0,
        liveCount: board.filter((m) => m.when === "live").length,
        remaining: settings.lastOddsRemaining ?? null,
        sportsbook: board,
        adminMatches: loadJSON(ADMIN_MATCHES_KEY, []),
      };
    }

    const admin = loadJSON(ADMIN_MATCHES_KEY, []);
    const now = Date.now();
    // Only ask scores for leagues that may already be in-play (saves credits)
    const maybeLiveLeagues = new Set(
      admin
        .filter((m) => {
          const t = m.commence_time ? new Date(m.commence_time).getTime() : 0;
          return m.live || (t && t <= now && t > now - 3 * 60 * 60 * 1000);
        })
        .map((m) => m.league)
    );
    let sports = SPORTS.filter((s) => maybeLiveLeagues.has(s.league));
    if (!sports.length && options.force) {
      const present = new Set(admin.map((m) => m.league));
      sports = SPORTS.filter((s) => present.has(s.league)).slice(0, 2); // cap forced pulls
    }
    if (!sports.length && !options.force) {
      const board = loadJSON(SPORTSBOOK_MATCHES_KEY, []);
      return {
        skipped: true,
        reason: "no-live-candidates",
        creditsUsed: 0,
        liveCount: board.filter((m) => m.when === "live").length,
        remaining: getSettings().lastOddsRemaining ?? null,
        sportsbook: board,
        adminMatches: admin,
      };
    }
    if (options.league) {
      const one = sportForLeague(options.league);
      sports = one ? [one] : [];
    }

    let remaining = null;
    let creditsUsed = 0;
    const errors = [];
    const byId = new Map();

    for (const sport of sports) {
      try {
        const { events, remaining: left } = await fetchSportScores(sport, apiKey);
        creditsUsed += 1;
        if (left != null) remaining = left;
        for (const ev of events) {
          byId.set(`odds_${ev.id}`, { sport, event: ev });
        }
      } catch (err) {
        errors.push(err.message || String(err));
      }
    }

    let liveCount = 0;
    const updated = admin.map((m) => {
      const hit = byId.get(m.id);
      if (!hit) return m;
      const ev = hit.event;
      const pair = parseScorePair(ev);
      const started = new Date(ev.commence_time).getTime() <= now;
      const row = { ...m };

      if (ev.completed) {
        row.live = false;
        row.day = "today";
        if (pair) row.score = `${pair[0]} - ${pair[1]}`;
        row.time = "FT";
        row.completed = true;
      } else if (started && (pair || started)) {
        // In-play: commenced and not completed
        row.live = true;
        row.day = "today";
        row.completed = false;
        row.time = liveMinute(ev.commence_time);
        if (pair) row.score = `${pair[0]} - ${pair[1]}`;
        else if (!row.score) row.score = "0 - 0";
        liveCount += 1;
      } else {
        row.live = false;
        row.completed = false;
      }
      row.commence_time = ev.commence_time || row.commence_time;
      return row;
    });

    // Add brand-new live games that weren't on the odds board yet
    for (const [id, { sport, event: ev }] of byId) {
      if (updated.some((m) => m.id === id)) continue;
      const started = new Date(ev.commence_time).getTime() <= now;
      if (ev.completed || !started) continue;
      const pair = parseScorePair(ev);
      const odds = { "1": 1.9, X: 3.3, "2": 3.8 };
      updated.unshift({
        id,
        league: sport.league,
        home: ev.home_team,
        away: ev.away_team,
        time: liveMinute(ev.commence_time),
        day: "today",
        live: true,
        score: pair ? `${pair[0]} - ${pair[1]}` : "0 - 0",
        odds,
        markets: 80,
        source: "the-odds-api",
        commence_time: ev.commence_time,
      });
      liveCount += 1;
    }

    saveJSON(ADMIN_MATCHES_KEY, updated);
    const sportsbook = publishSportsbook(updated);

    settings.lastLiveScoreSync = Date.now();
    if (remaining != null) settings.lastOddsRemaining = remaining;
    settings.lastLiveCreditsUsed = creditsUsed;
    settings.lastLiveCount = liveCount;
    saveJSON(SETTINGS_KEY, settings);

    return {
      skipped: false,
      creditsUsed,
      liveCount,
      remaining,
      errors,
      adminMatches: updated,
      sportsbook,
    };
  }

  const MARKET_TITLES = {
    h2h: "1X2 · Match Result",
    btts: "Both Teams to Score",
    totals: "Total Goals",
    draw_no_bet: "Draw No Bet",
    double_chance: "Double Chance",
    spreads: "Asian Handicap",
  };

  function loadEventMarketsCache() {
    return loadJSON(EVENT_MARKETS_KEY, {});
  }

  function saveEventMarketsCache(cache) {
    saveJSON(EVENT_MARKETS_KEY, cache);
  }

  function marketGroupFromApi(market, home, away) {
    const key = market.key;
    const outcomes = (market.outcomes || []).map((o, idx) => {
      const point = o.point != null ? Number(o.point) : null;
      let label = o.name;
      if (key === "totals" && point != null) {
        label = `${o.name} ${point}`;
      } else if (key === "spreads" && point != null) {
        const sign = point > 0 ? `+${point}` : String(point);
        label = `${o.name} (${sign})`;
      } else if (key === "btts") {
        label = o.name === "Yes" ? "Yes (BTTS)" : "No (BTTS)";
      } else if (key === "h2h") {
        if (o.name === home) label = `1 · ${home}`;
        else if (o.name === away) label = `2 · ${away}`;
        else if (/draw/i.test(o.name)) label = "X · Draw";
      }
      const id = `${key}:${o.name}:${point ?? ""}:${idx}`.replace(/\s+/g, "_");
      return {
        id,
        name: o.name,
        label,
        price: Number(o.price),
        point,
      };
    }).filter((o) => o.price > 1);

    return {
      key,
      title: MARKET_TITLES[key] || key.replace(/_/g, " "),
      outcomes,
    };
  }

  function syntheticEventMarkets(match) {
    const home = match.home?.name || match.home;
    const away = match.away?.name || match.away;
    const o = match.odds || {};
    const h = Number(o.home ?? o["1"] ?? 2);
    const d = Number(o.draw ?? o.X ?? 3.2);
    const a = Number(o.away ?? o["2"] ?? 3.4);
    const bttsYes = +(1.7 + ((h + a) % 1) * 0.4).toFixed(2);
    const over = +(1.75 + (d % 1) * 0.35).toFixed(2);
    return {
      eventId: match.eventId || match.id,
      at: Date.now(),
      source: "synthetic",
      creditsUsed: 0,
      groups: [
        {
          key: "h2h",
          title: MARKET_TITLES.h2h,
          outcomes: [
            { id: "h2h:home", name: "home", label: `1 · ${home}`, price: h },
            { id: "h2h:draw", name: "draw", label: "X · Draw", price: d },
            { id: "h2h:away", name: "away", label: `2 · ${away}`, price: a },
          ],
        },
        {
          key: "btts",
          title: MARKET_TITLES.btts,
          outcomes: [
            { id: "btts:yes", name: "Yes", label: "Yes (BTTS)", price: bttsYes },
            { id: "btts:no", name: "No", label: "No (BTTS)", price: +(3.1 - bttsYes * 0.35).toFixed(2) },
          ],
        },
        {
          key: "totals",
          title: MARKET_TITLES.totals,
          outcomes: [
            { id: "totals:over:2.5", name: "Over", label: "Over 2.5", price: over, point: 2.5 },
            { id: "totals:under:2.5", name: "Under", label: "Under 2.5", price: +(3.55 - over).toFixed(2), point: 2.5 },
          ],
        },
        {
          key: "double_chance",
          title: MARKET_TITLES.double_chance,
          outcomes: [
            { id: "dc:1x", name: "1X", label: `1X · ${home} or Draw`, price: +Math.max(1.2, (h * d) / (h + d - 1)).toFixed(2) },
            { id: "dc:12", name: "12", label: "12 · Home or Away", price: +Math.max(1.15, (h * a) / (h + a - 1)).toFixed(2) },
            { id: "dc:x2", name: "X2", label: `X2 · Draw or ${away}`, price: +Math.max(1.2, (d * a) / (d + a - 1)).toFixed(2) },
          ],
        },
        {
          key: "draw_no_bet",
          title: MARKET_TITLES.draw_no_bet,
          outcomes: [
            { id: "dnb:home", name: home, label: `DNB · ${home}`, price: +Math.max(1.25, h * 0.72).toFixed(2) },
            { id: "dnb:away", name: away, label: `DNB · ${away}`, price: +Math.max(1.25, a * 0.72).toFixed(2) },
          ],
        },
      ],
    };
  }

  function outcomeCount(payload) {
    return (payload?.groups || []).reduce((n, g) => n + (g.outcomes?.length || 0), 0);
  }

  /**
   * Load markets for one match.
   * Default: synthetic (0 credits) so +N never burns quota.
   * Pass { fromApi: true } to pull bookmaker BTTS + totals (~2 credits), cached 12h.
   */
  async function fetchEventMarkets(match, options = {}) {
    const apiKey = options.apiKey || getApiKey();
    const eventId =
      match.eventId ||
      (String(match.id || "").startsWith("odds_") ? String(match.id).slice(5) : null);
    const sportKey = match.sport_key || sportForLeague(match.league)?.key;
    const cacheKey = eventId || match.id;
    const cache = loadEventMarketsCache();
    const hit = cache[cacheKey];

    // Prefer cached API payload when warm
    if (
      !options.force &&
      hit?.at &&
      Date.now() - hit.at < EVENT_MARKETS_TTL_MS &&
      hit.groups?.length &&
      (hit.source === "the-odds-api" || !options.fromApi)
    ) {
      return { ...hit, cached: true, creditsUsed: 0 };
    }

    // Free path: expand markets with no API spend
    if (!options.fromApi) {
      const synth = syntheticEventMarkets(match);
      // Keep prior API cache if present; don't overwrite with synthetic
      if (!(hit?.source === "the-odds-api" && hit?.groups?.length)) {
        cache[cacheKey] = { ...synth, at: Date.now() };
        saveEventMarketsCache(cache);
      }
      return { ...synth, cached: false, creditsUsed: 0 };
    }

    if (!eventId || !sportKey || !apiKey || !String(match.id || "").startsWith("odds_")) {
      const synth = syntheticEventMarkets(match);
      return { ...synth, cached: false, creditsUsed: 0 };
    }

    const url = new URL(`https://api.the-odds-api.com/v4/sports/${sportKey}/events/${eventId}/odds`);
    url.searchParams.set("regions", "uk");
    url.searchParams.set("markets", EVENT_MARKET_KEYS);
    url.searchParams.set("oddsFormat", "decimal");
    url.searchParams.set("apiKey", apiKey);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const synth = syntheticEventMarkets(match);
      return { ...synth, cached: false, creditsUsed: 0, error: `${res.status} ${text.slice(0, 80)}` };
    }

    const remaining = res.headers.get("x-requests-remaining");
    const last = res.headers.get("x-requests-last");
    const data = await res.json();
    const home = data.home_team || match.home?.name || match.home;
    const away = data.away_team || match.away?.name || match.away;
    const book =
      (data.bookmakers || []).find((b) => PREFERRED_BOOKS.includes(b.key)) ||
      data.bookmakers?.[0];

    const byKey = new Map();
    for (const mkt of book?.markets || []) {
      byKey.set(mkt.key, marketGroupFromApi(mkt, home, away));
    }

    const h2h = {
      key: "h2h",
      title: MARKET_TITLES.h2h,
      outcomes: [
        { id: "h2h:home", name: "home", label: `1 · ${home}`, price: Number(match.odds?.home || 0) },
        { id: "h2h:draw", name: "draw", label: "X · Draw", price: Number(match.odds?.draw || 0) },
        { id: "h2h:away", name: "away", label: `2 · ${away}`, price: Number(match.odds?.away || 0) },
      ].filter((o) => o.price > 1),
    };

    // Merge: board 1X2 + synthetic DNB/DC (free) + API BTTS/totals when present
    const synth = syntheticEventMarkets(match);
    const groups = [h2h];
    for (const g of synth.groups) {
      if (g.key === "h2h") continue;
      if (byKey.has(g.key) && byKey.get(g.key).outcomes.length) groups.push(byKey.get(g.key));
      else groups.push(g);
    }

    const payload = {
      eventId,
      sport_key: sportKey,
      at: Date.now(),
      source: "the-odds-api",
      creditsUsed: last != null ? Number(last) : 2,
      remaining: remaining != null ? Number(remaining) : null,
      bookmaker: book?.title || "",
      groups,
    };

    cache[cacheKey] = payload;
    saveEventMarketsCache(cache);

    const settings = getSettings();
    if (remaining != null) {
      settings.lastOddsRemaining = Number(remaining);
      saveJSON(SETTINGS_KEY, settings);
    }

    return { ...payload, cached: false };
  }

  global.MyBetOdds = {
    SPORTS,
    ADMIN_MATCHES_KEY,
    SPORTSBOOK_MATCHES_KEY,
    SHARED_DB_URL,
    DEFAULT_CACHE_HOURS,
    LIVE_SCORE_MIN_MS,
    EVENT_MARKETS_TTL_MS,
    getApiKey,
    cacheHours,
    estimateCredits,
    staleSports,
    isLeagueFresh,
    syncLiveOdds,
    syncLiveScores,
    fetchEventMarkets,
    syntheticEventMarkets,
    outcomeCount,
    publishSportsbook,
    adminToSportsbook,
    loadSportsbookMatches,
    cacheStatus,
    sportForLeague,
    hydrateFromSharedDb,
    applySharedDb,
    buildSharedDbPayload,
    downloadSharedDb,
  };
})(typeof window !== "undefined" ? window : globalThis);
