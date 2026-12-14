const STORAGE_KEYS = {
  matches: "mybet_admin_matches",
  promos: "mybet_admin_promos",
  bets: "mybet_admin_bets",
  settings: "mybet_admin_settings",
  auth: "mybet_admin_auth",
  session: "mybet_admin_session",
};

const JOB_LABELS = {
  withdrawals: "Withdrawals",
  customercare: "Customer Care",
  crash: "Crash Control",
};

/** @type {{ type: "admin"|"agent", id?: string, name: string, username: string, jobs: string[] } | null} */
let currentSession = null;

function loadSession() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEYS.session) || "null");
  } catch {
    return null;
  }
}

function saveSession(session) {
  currentSession = session;
  if (session) sessionStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  else sessionStorage.removeItem(STORAGE_KEYS.session);
}

function isAdmin() {
  return currentSession?.type === "admin";
}

function canAccess(sectionOrJob) {
  if (!currentSession) return false;
  if (currentSession.type === "admin") return true;
  if (sectionOrJob === "overview") return true;
  return (currentSession.jobs || []).includes(sectionOrJob);
}

function jobTagsHtml(jobs) {
  return (jobs || [])
    .map((j) => `<span class="job-tag job-tag--${j}">${JOB_LABELS[j] || j}</span>`)
    .join("");
}

/** Filled by agents module; safe to call anytime */
let activityLog = [];
function logActivity(entry) {
  const row = {
    id: `ACT-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    at: Date.now(),
    agentId: entry.agentId || currentSession?.id || "admin",
    agentName: entry.agentName || currentSession?.name || "Admin",
    job: entry.job || "admin",
    action: entry.action || "update",
    detail: entry.detail || "",
  };
  activityLog.unshift(row);
  if (activityLog.length > 200) activityLog.length = 200;
  try {
    localStorage.setItem("mybet_admin_activity", JSON.stringify(activityLog));
  } catch {
    /* ignore quota */
  }
}

const LEAGUE_NAMES = {
  epl: "Premier League",
  laliga: "La Liga",
  seriea: "Serie A",
  bundesliga: "Bundesliga",
  ucl: "Champions League",
  afcon: "AFCON Qualifiers",
  kpl: "Kenya Premier League",
};

const DEFAULT_MATCHES = [
  { id: "m1", league: "epl", home: "Arsenal", away: "Chelsea", time: "64'", live: true, day: "today", score: "2 - 1", odds: { "1": 1.85, X: 3.4, "2": 4.2 }, markets: 148 },
  { id: "m2", league: "epl", home: "Liverpool", away: "Man City", time: "20:00", live: false, day: "today", odds: { "1": 2.55, X: 3.35, "2": 2.7 }, markets: 162 },
  { id: "m3", league: "laliga", home: "Real Madrid", away: "Barcelona", time: "21:00", live: false, day: "today", odds: { "1": 2.1, X: 3.45, "2": 3.45 }, markets: 174 },
  { id: "m4", league: "ucl", home: "Bayern Munich", away: "PSG", time: "72'", live: true, day: "today", score: "1 - 1", odds: { "1": 1.95, X: 3.55, "2": 3.75 }, markets: 155 },
  { id: "m5", league: "kpl", home: "Gor Mahia", away: "AFC Leopards", time: "15:00", live: false, day: "today", odds: { "1": 2.1, X: 3.0, "2": 3.55 }, markets: 84 },
];

const DEFAULT_PROMOS = [
  {
    kicker: "Today’s special",
    title: "Boosted odds on EPL",
    text: "Pick 3+ legs and unlock up to 50% odds boost.",
    cta: "Bet now",
    image: "assets/advert-test.svg",
    theme: "a",
  },
  {
    kicker: "Jackpot",
    title: "13-game jackpot",
    text: "Pool standing at KSh 15,240,000",
    cta: "Play jackpot",
    image: "assets/advert-jackpot.svg",
    theme: "b",
  },
  {
    kicker: "Advert",
    title: "Advertise with MyBet",
    text: "Put your brand in front of football fans every day.",
    cta: "Contact us",
    image: "assets/advert-brand.svg",
    theme: "c",
  },
];

const DEFAULT_BETS = [
  { id: "MB-84210", type: "Multi", legs: "Arsenal (1), Real Madrid (1)", stake: 200, odds: 3.89, payout: 778, status: "Pending" },
  { id: "MB-84209", type: "Singles", legs: "Gor Mahia (1)", stake: 500, odds: 2.1, payout: 1050, status: "Won" },
  { id: "MB-84208", type: "Multi", legs: "Liverpool (X), Bayern (1)", stake: 100, odds: 6.53, payout: 653, status: "Lost" },
];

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

function showToast(msg) {
  const el = document.getElementById("adminToast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.hidden = true; }, 2400);
}

let matches = loadJSON(STORAGE_KEYS.matches, DEFAULT_MATCHES);
let promos = loadJSON(STORAGE_KEYS.promos, DEFAULT_PROMOS);
let bets = loadJSON(STORAGE_KEYS.bets, DEFAULT_BETS);
let settings = loadJSON(STORAGE_KEYS.settings, { defaultStake: 50, promoMs: 5500, oddsApiKey: "" });

function publishSportsbookMatches() {
  if (window.MyBetOdds?.publishSportsbook) {
    window.MyBetOdds.publishSportsbook(matches);
  }
}

function fillOddsSettingsFields() {
  const stake = document.getElementById("setDefaultStake");
  const promo = document.getElementById("setPromoMs");
  const keyInput = document.getElementById("setOddsApiKey");
  const cacheInput = document.getElementById("setOddsCacheHours");
  const hint = document.getElementById("oddsSyncHint");
  if (stake) stake.value = settings.defaultStake || 50;
  if (promo) promo.value = settings.promoMs || 5500;
  if (cacheInput) cacheInput.value = settings.oddsCacheHours || window.MyBetOdds?.DEFAULT_CACHE_HOURS || 24;
  if (keyInput) {
    keyInput.value =
      settings.oddsApiKey ||
      (window.MyBetOdds?.getApiKey?.() || window.MYBET_ODDS_API_KEY || "");
  }
  if (hint) {
    const stale = window.MyBetOdds?.estimateCredits?.({ force: false }) ?? 0;
    const ttl = settings.oddsCacheHours || 24;
    const left = settings.lastOddsRemaining != null ? `${settings.lastOddsRemaining} credits left` : "quota unknown";
    const when = settings.lastOddsSync
      ? new Date(settings.lastOddsSync).toLocaleString("en-KE")
      : "never";
    hint.textContent = `Visitors use shared DB (0 credits). Board TTL ${ttl}h. Smart Sync stale leagues: ~${stale} credit(s). Last API: ${when} · ${left}. After sync, Export DB → replace data/sportsbook-db.json → push.`;
  }
}

function exportSportsbookDb() {
  if (!window.MyBetOdds?.downloadSharedDb) {
    showToast("Odds module missing export");
    return;
  }
  const payload = window.MyBetOdds.downloadSharedDb(matches, {
    remaining: settings.lastOddsRemaining,
  });
  showToast(`Exported sportsbook DB · ${payload.sportsbook?.length || 0} matches — replace data/sportsbook-db.json and push`);
}

async function runOddsSync(btn, force = false) {
  if (!window.MyBetOdds?.syncLiveOdds) {
    showToast("Odds API module missing");
    return;
  }
  const keyInput = document.getElementById("setOddsApiKey");
  const apiKey =
    (keyInput?.value || "").trim() ||
    settings.oddsApiKey ||
    window.MyBetOdds.getApiKey() ||
    "";
  if (!apiKey) {
    showToast("Paste your Odds API key in Settings first");
    switchSection("settings");
    return;
  }

  const credits = window.MyBetOdds.estimateCredits?.({ force }) ?? (force ? 5 : 0);
  if (credits === 0) {
    showToast("All leagues still fresh — 0 credits used");
    fillOddsSettingsFields();
    return;
  }
  if (force && !confirm(`Force refresh all leagues? Uses ~${credits} credits.`)) return;
  if (!force && credits > 1 && !confirm(`Smart sync will use ~${credits} credit(s) for stale leagues only. Continue?`)) {
    return;
  }

  const buttons = [btn, document.getElementById("syncOddsBtn"), document.getElementById("syncOddsSettingsBtn")].filter(Boolean);
  buttons.forEach((b) => {
    b.disabled = true;
    b.dataset.label = b.textContent;
    b.textContent = "Syncing…";
  });
  try {
    const result = await window.MyBetOdds.syncLiveOdds({ apiKey, force, allowApiBootstrap: true });
    matches = result.adminMatches;
    settings = loadJSON(STORAGE_KEYS.settings, settings);
    fillOddsSettingsFields();
    renderAll();
    if (result.skipped) {
      showToast(result.reason === "all-fresh" ? "Cache fresh — 0 credits used" : "Nothing to sync");
    } else {
      const left = result.remaining != null ? ` · ${result.remaining} left` : "";
      showToast(`Synced ${result.fetched} fixtures · ${result.creditsUsed} credit(s)${left}`);
      // Keep site-wide DB in sync locally, then download for commit/publish
      window.MyBetOdds.applySharedDb?.(
        window.MyBetOdds.buildSharedDbPayload?.(matches, {
          creditsUsed: result.creditsUsed,
          remaining: result.remaining,
        })
      );
      if (result.creditsUsed > 0) {
        window.MyBetOdds.downloadSharedDb?.(matches, {
          creditsUsed: result.creditsUsed,
          remaining: result.remaining,
        });
        showToast("Downloaded sportsbook-db.json — put it in /data and push to update live site");
      }
    }
  } catch (err) {
    showToast(err.message || "Odds sync failed");
  } finally {
    buttons.forEach((b) => {
      b.disabled = false;
      if (b.dataset.label) b.textContent = b.dataset.label;
    });
  }
}

const SECTION_META = {
  overview: ["Overview", "Live summary of matches, adverts, and bets"],
  matches: ["Matches & Odds", "Add fixtures, toggle live status, and edit 1 / X / 2 odds"],
  adverts: ["Adverts & Promos", "Manage the sportsbook promo carousel slides"],
  bets: ["Bets Monitor", "Review and settle placed demo tickets"],
  settings: ["Settings", "Configure sportsbook defaults and overrides"],
};

function switchSection(id) {
  if (!canAccessSection(id)) {
    showToast("You do not have access to that section");
    return;
  }
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("is-active", b.dataset.section === id));
  document.querySelectorAll(".panel-section").forEach((s) => s.classList.toggle("is-active", s.id === `sec-${id}`));
  const [title, sub] = SECTION_META[id] || ["Admin", ""];
  document.getElementById("sectionTitle").textContent = title;
  document.getElementById("sectionSub").textContent = sub;
}

function canAccessSection(sectionId) {
  if (!currentSession) return false;
  if (currentSession.type === "admin") return true;
  const map = {
    overview: true,
    withdrawals: "withdrawals",
    customercare: "customercare",
    customers: "customercare",
    crash: "crash",
  };
  if (map[sectionId] === true) return true;
  if (typeof map[sectionId] === "string") return canAccess(map[sectionId]);
  return false;
}

function applyAccessControl() {
  currentSession = loadSession();
  const isAgent = currentSession?.type === "agent";

  document.querySelectorAll("[data-access]").forEach((el) => {
    const rules = String(el.dataset.access || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    let ok = false;
    if (currentSession?.type === "admin" && rules.includes("admin")) ok = true;
    if (isAgent && rules.some((r) => r === "agent" || (currentSession.jobs || []).includes(r))) ok = true;
    el.hidden = !ok;
  });

  const roleLabel = document.getElementById("navRoleLabel");
  const chip = document.getElementById("sessionChip");
  if (roleLabel) roleLabel.textContent = isAgent ? "Agent Portfolio" : "Admin Panel";
  if (chip) {
    chip.hidden = !currentSession;
    document.getElementById("sessionName").textContent = currentSession
      ? `${currentSession.name} (${currentSession.type})`
      : "—";
    document.getElementById("sessionJobs").textContent = isAgent
      ? `Jobs: ${(currentSession.jobs || []).map((j) => JOB_LABELS[j] || j).join(" · ") || "None"}`
      : "Full sportsbook control";
  }

  const sync = document.getElementById("syncStatus");
  if (sync) {
    sync.textContent = isAgent ? `Agent: ${currentSession.username}` : "Synced with Sportsbook";
  }
}

function renderOverview() {
  const liveCount = matches.filter((m) => m.live).length;
  const totalStake = bets.reduce((s, b) => s + Number(b.stake || 0), 0);
  const pendingCount = bets.filter((b) => b.status === "Pending").length;

  document.getElementById("kpiGrid").innerHTML = `
    <div class="kpi"><small>Managed Matches</small><strong>${matches.length}</strong></div>
    <div class="kpi"><small>Live Now</small><strong>${liveCount}</strong></div>
    <div class="kpi"><small>Active Adverts</small><strong>${promos.length}</strong></div>
    <div class="kpi"><small>Pending Bets</small><strong>${pendingCount}</strong></div>
    <div class="kpi"><small>Total Stake</small><strong>KSh ${totalStake.toLocaleString()}</strong></div>
  `;

  document.getElementById("overviewBets").innerHTML = bets.slice(0, 5).map((b) => `
    <div class="mini-row">
      <div><strong>${b.id}</strong> · ${b.legs}</div>
      <span class="badge badge--${b.status.toLowerCase()}">${b.status}</span>
    </div>
  `).join("") || "<p>No bets yet.</p>";
}

function renderMatches() {
  const q = (document.getElementById("matchSearch").value || "").toLowerCase();
  const lf = document.getElementById("matchLeagueFilter").value;
  const list = matches.filter((m) => {
    if (lf !== "all" && m.league !== lf) return false;
    const text = `${m.home} ${m.away} ${LEAGUE_NAMES[m.league] || m.league}`.toLowerCase();
    return text.includes(q);
  });

  document.getElementById("matchCount").textContent = String(list.length);
  document.getElementById("matchesTbody").innerHTML = list.map((m) => `
    <tr data-id="${m.id}">
      <td>${LEAGUE_NAMES[m.league] || m.league}</td>
      <td><strong>${m.home}</strong> vs <strong>${m.away}</strong><br><small>${m.time}${m.score ? ` · ${m.score}` : ""}</small></td>
      <td><span class="badge ${m.live ? "badge--live" : "badge--up"}">${m.live ? "LIVE" : m.day || "today"}</span></td>
      <td><input class="odd-edit" data-odd="1" type="number" step="0.01" value="${m.odds["1"]}" /></td>
      <td><input class="odd-edit" data-odd="X" type="number" step="0.01" value="${m.odds.X}" /></td>
      <td><input class="odd-edit" data-odd="2" type="number" step="0.01" value="${m.odds["2"]}" /></td>
      <td>
        <button type="button" class="btn btn-sm btn-gold" data-act="save-match">Save</button>
        <button type="button" class="btn btn-sm btn-danger" data-act="del-match">Delete</button>
      </td>
    </tr>
  `).join("");
}

function renderPromos() {
  document.getElementById("promosList").innerHTML = promos.map((p, idx) => `
    <div class="promo-card" data-idx="${idx}">
      <div class="promo-preview" style="background-image: linear-gradient(90deg, rgba(7,6,15,0.82) 0%, rgba(7,6,15,0.2) 70%), url('${p.image || ""}')">
        <div>
          <small>${p.kicker || ""}</small>
          <h4>${p.title || ""}</h4>
          <p>${p.text || ""}</p>
        </div>
        <span class="btn btn-gold btn-sm">${p.cta || "Learn more"}</span>
      </div>
      <div class="form-grid">
        <label><span>Kicker</span><input data-field="kicker" value="${p.kicker || ""}" /></label>
        <label><span>Title</span><input data-field="title" value="${p.title || ""}" /></label>
        <label><span>Subtitle</span><input data-field="text" value="${p.text || ""}" /></label>
        <label><span>CTA Button</span><input data-field="cta" value="${p.cta || ""}" /></label>
        <label><span>Image Path / URL</span><input data-field="image" value="${p.image || ""}" /></label>
        <div class="form-submit">
          <button type="button" class="btn btn-gold btn-sm" data-act="save-promo">Save Slide</button>
          <button type="button" class="btn btn-danger btn-sm" data-act="del-promo">Remove</button>
        </div>
      </div>
    </div>
  `).join("");
}

function renderBets() {
  const sf = document.getElementById("betStatusFilter").value;
  const list = sf === "all" ? bets : bets.filter((b) => b.status === sf);
  document.getElementById("betsCount").textContent = String(list.length);

  document.getElementById("betsTbody").innerHTML = list.map((b) => `
    <tr data-id="${b.id}">
      <td><strong>${b.id}</strong></td>
      <td>${b.type}</td>
      <td>${b.legs}</td>
      <td>${Number(b.stake).toLocaleString()}</td>
      <td>${Number(b.odds).toFixed(2)}</td>
      <td>KSh ${Number(b.payout).toLocaleString()}</td>
      <td><span class="badge badge--${b.status.toLowerCase()}">${b.status}</span></td>
      <td>
        <select data-act="settle-bet">
          ${["Pending", "Won", "Lost", "Void"].map((st) => `<option value="${st}" ${b.status === st ? "selected" : ""}>${st}</option>`).join("")}
        </select>
      </td>
    </tr>
  `).join("");
}

function renderAll() {
  renderOverview();
  renderMatches();
  renderPromos();
  renderBets();
  fillOddsSettingsFields();
  publishSportsbookMatches();
}

async function initAdmin() {
  document.getElementById("loginGate").hidden = true;
  document.getElementById("adminShell").hidden = false;
  applyAccessControl();
  try {
    const shared = await window.MyBetOdds?.hydrateFromSharedDb?.();
    if (shared?.hydrated && Array.isArray(shared.sportsbook) && shared.sportsbook.length) {
      matches = loadJSON(STORAGE_KEYS.matches, matches);
      settings = loadJSON(STORAGE_KEYS.settings, settings);
    }
  } catch {
    /* keep local */
  }
  renderAll();
  const firstNav = [...document.querySelectorAll(".nav-item")].find((b) => !b.hidden);
  if (firstNav) switchSection(firstNav.dataset.section);
}

// Login — admin or assigned agent
document.getElementById("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const u = document.getElementById("loginUser").value.trim().toLowerCase();
  const p = document.getElementById("loginPass").value.trim();
  const err = document.getElementById("loginErr");

  if (u === "admin" && p.toLowerCase() === "babyblaq555@") {
    sessionStorage.setItem(STORAGE_KEYS.auth, "1");
    saveSession({ type: "admin", name: "Super Admin", username: "admin", jobs: [] });
    err.hidden = true;
    logActivity({
      agentId: "admin",
      agentName: "Super Admin",
      job: "admin",
      action: "login",
      detail: "Admin signed in",
    });
    initAdmin();
    return;
  }

  const pool = typeof agents !== "undefined" && Array.isArray(agents)
    ? agents
    : loadJSON("mybet_admin_agents", typeof DEFAULT_AGENTS !== "undefined" ? DEFAULT_AGENTS : []);
  const agent = pool.find(
    (a) => String(a.username).toLowerCase() === u && String(a.password) === p && a.status !== "Suspended"
  );
  if (agent) {
    sessionStorage.setItem(STORAGE_KEYS.auth, "1");
    saveSession({
      type: "agent",
      id: agent.id,
      name: agent.name,
      username: agent.username,
      jobs: [...(agent.jobs || [])],
    });
    err.hidden = true;
    logActivity({
      agentId: agent.id,
      agentName: agent.name,
      job: "portfolio",
      action: "login",
      detail: `Opened portfolio (${(agent.jobs || []).map((j) => JOB_LABELS[j] || j).join(", ") || "no jobs"})`,
    });
    initAdmin();
    return;
  }

  err.hidden = false;
  err.textContent = "Invalid credentials. Use admin / babyblaq555@ or an agent login.";
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(STORAGE_KEYS.auth);
  saveSession(null);
  location.reload();
});

// Nav & jumps
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});
document.querySelectorAll("[data-jump]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.jump));
});

// Add match
document.getElementById("addMatchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const live = document.getElementById("mLive").value === "true";
  const match = {
    id: `admin_${Date.now()}`,
    league: document.getElementById("mLeague").value,
    home: document.getElementById("mHome").value.trim(),
    away: document.getElementById("mAway").value.trim(),
    time: document.getElementById("mTime").value.trim(),
    day: document.getElementById("mDay").value,
    live,
    score: live ? "0 - 0" : undefined,
    odds: {
      "1": parseFloat(document.getElementById("mOdd1").value),
      X: parseFloat(document.getElementById("mOddX").value),
      "2": parseFloat(document.getElementById("mOdd2").value),
    },
    markets: 120,
  };
  matches.unshift(match);
  saveJSON(STORAGE_KEYS.matches, matches);
  publishSportsbookMatches();
  e.target.reset();
  renderAll();
  showToast("Match added & synced to sportsbook");
});

// Match table actions
document.getElementById("matchesTbody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const tr = btn.closest("tr");
  const id = tr.dataset.id;
  if (btn.dataset.act === "save-match") {
    const m = matches.find((x) => x.id === id);
    if (!m) return;
    m.odds["1"] = parseFloat(tr.querySelector('[data-odd="1"]').value) || m.odds["1"];
    m.odds.X = parseFloat(tr.querySelector('[data-odd="X"]').value) || m.odds.X;
    m.odds["2"] = parseFloat(tr.querySelector('[data-odd="2"]').value) || m.odds["2"];
    saveJSON(STORAGE_KEYS.matches, matches);
    publishSportsbookMatches();
    showToast(`Saved odds for ${m.home} vs ${m.away}`);
  } else if (btn.dataset.act === "del-match") {
    matches = matches.filter((x) => x.id !== id);
    saveJSON(STORAGE_KEYS.matches, matches);
    publishSportsbookMatches();
    renderAll();
    showToast("Match removed");
  }
});

document.getElementById("matchSearch").addEventListener("input", renderMatches);
document.getElementById("matchLeagueFilter").addEventListener("change", renderMatches);

// Promos actions
document.getElementById("addPromoBtn").addEventListener("click", () => {
  promos.push({
    kicker: "New Promo",
    title: "Weekend Cashback",
    text: "Get 10% cashback on multi-bets every weekend.",
    cta: "Claim now",
    image: "assets/advert-test.svg",
    theme: "a",
  });
  saveJSON(STORAGE_KEYS.promos, promos);
  renderAll();
  showToast("New advert slide added");
});

document.getElementById("promosList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const card = btn.closest(".promo-card");
  const idx = Number(card.dataset.idx);
  if (btn.dataset.act === "save-promo") {
    card.querySelectorAll("[data-field]").forEach((inp) => {
      promos[idx][inp.dataset.field] = inp.value.trim();
    });
    saveJSON(STORAGE_KEYS.promos, promos);
    renderAll();
    showToast("Advert slide saved & synced");
  } else if (btn.dataset.act === "del-promo") {
    promos.splice(idx, 1);
    saveJSON(STORAGE_KEYS.promos, promos);
    renderAll();
    showToast("Advert slide removed");
  }
});

// Bets actions
document.getElementById("betStatusFilter").addEventListener("change", renderBets);
document.getElementById("betsTbody").addEventListener("change", (e) => {
  const sel = e.target.closest('[data-act="settle-bet"]');
  if (!sel) return;
  const id = sel.closest("tr").dataset.id;
  const bet = bets.find((b) => b.id === id);
  if (!bet) return;
  bet.status = sel.value;
  saveJSON(STORAGE_KEYS.bets, bets);
  renderAll();
  showToast(`Ticket ${id} marked ${bet.status}`);
});

// Settings & reset
document.getElementById("settingsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  settings = {
    ...settings,
    defaultStake: Number(document.getElementById("setDefaultStake").value) || 50,
    promoMs: Number(document.getElementById("setPromoMs").value) || 5500,
    oddsApiKey: (document.getElementById("setOddsApiKey")?.value || "").trim(),
    oddsCacheHours: Math.max(1, Number(document.getElementById("setOddsCacheHours")?.value) || 12),
  };
  saveJSON(STORAGE_KEYS.settings, settings);
  fillOddsSettingsFields();
  showToast("Settings saved");
});

document.getElementById("syncOddsBtn")?.addEventListener("click", (e) => {
  runOddsSync(e.currentTarget, e.shiftKey);
});
document.getElementById("syncOddsSettingsBtn")?.addEventListener("click", (e) => {
  runOddsSync(e.currentTarget, false);
});
document.getElementById("forceOddsSyncBtn")?.addEventListener("click", (e) => {
  runOddsSync(e.currentTarget, true);
});
document.getElementById("exportSportsbookDbBtn")?.addEventListener("click", exportSportsbookDb);
document.getElementById("exportSportsbookDbBtn2")?.addEventListener("click", exportSportsbookDb);

async function runLiveScoreSync(btn) {
  if (!window.MyBetOdds?.syncLiveScores) {
    showToast("Odds API module missing");
    return;
  }
  const apiKey =
    (document.getElementById("setOddsApiKey")?.value || "").trim() ||
    settings.oddsApiKey ||
    window.MyBetOdds.getApiKey() ||
    "";
  if (!apiKey) {
    showToast("Paste your Odds API key in Settings first");
    switchSection("settings");
    return;
  }
  if (btn) {
    btn.disabled = true;
    btn.dataset.label = btn.textContent;
    btn.textContent = "Live…";
  }
  try {
    const result = await window.MyBetOdds.syncLiveScores({ apiKey, force: true });
    matches = result.adminMatches || matches;
    settings = loadJSON(STORAGE_KEYS.settings, settings);
    fillOddsSettingsFields();
    renderAll();
    if (result.skipped) {
      showToast("Live scores still fresh");
    } else {
      const left = result.remaining != null ? ` · ${result.remaining} left` : "";
      showToast(`Live · ${result.liveCount} in-play · ${result.creditsUsed} credit(s)${left}`);
    }
  } catch (err) {
    showToast(err.message || "Live sync failed");
  } finally {
    if (btn) {
      btn.disabled = false;
      if (btn.dataset.label) btn.textContent = btn.dataset.label;
    }
  }
}

document.getElementById("syncLiveScoresBtn")?.addEventListener("click", (e) => {
  runLiveScoreSync(e.currentTarget);
});

function resetAll() {
  const keepKey = settings.oddsApiKey || window.MyBetOdds?.getApiKey?.() || "";
  Object.values(STORAGE_KEYS).forEach((k) => {
    if (k !== STORAGE_KEYS.auth) localStorage.removeItem(k);
  });
  Object.values(EXTRA_KEYS || {}).forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem("mybet_sportsbook_matches");
  matches = structuredClone(DEFAULT_MATCHES);
  promos = structuredClone(DEFAULT_PROMOS);
  bets = structuredClone(DEFAULT_BETS);
  settings = {
    defaultStake: 50,
    promoMs: 5500,
    oddsApiKey: keepKey,
    oddsCacheHours: settings.oddsCacheHours || 24,
  };
  if (typeof DEFAULT_CUSTOMERS !== "undefined") customers = structuredClone(DEFAULT_CUSTOMERS);
  if (typeof DEFAULT_LIVE_BETS !== "undefined") liveBets = structuredClone(DEFAULT_LIVE_BETS);
  if (typeof DEFAULT_WITHDRAWALS !== "undefined") withdrawals = structuredClone(DEFAULT_WITHDRAWALS);
  if (typeof DEFAULT_AGENTS !== "undefined") {
    agents = structuredClone(DEFAULT_AGENTS);
    saveJSON(EXTRA_KEYS.agents, agents);
  }
  if (typeof DEFAULT_ACTIVITY !== "undefined") {
    activityLog = structuredClone(DEFAULT_ACTIVITY);
    saveJSON(EXTRA_KEYS.activity, activityLog);
  }
  if (typeof DEFAULT_CARE_TICKETS !== "undefined") {
    careTickets = structuredClone(DEFAULT_CARE_TICKETS);
    saveJSON(EXTRA_KEYS.careTickets, careTickets);
  }
  if (typeof DEFAULT_CUSTOMERS !== "undefined") saveJSON(EXTRA_KEYS.customers, customers);
  if (typeof DEFAULT_LIVE_BETS !== "undefined") saveJSON(EXTRA_KEYS.liveBets, liveBets);
  if (typeof DEFAULT_WITHDRAWALS !== "undefined") saveJSON(EXTRA_KEYS.withdrawals, withdrawals);
  saveJSON(STORAGE_KEYS.matches, matches);
  saveJSON(STORAGE_KEYS.promos, promos);
  saveJSON(STORAGE_KEYS.bets, bets);
  saveJSON(STORAGE_KEYS.settings, settings);
  publishSportsbookMatches();
  renderAll();
  showToast("Demo data reset to defaults");
}

document.getElementById("resetAllBtn").addEventListener("click", resetAll);
document.getElementById("resetSettingsBtn").addEventListener("click", resetAll);

if (sessionStorage.getItem(STORAGE_KEYS.auth) === "1") {
  currentSession = loadSession();
  if (!currentSession) {
    saveSession({ type: "admin", name: "Super Admin", username: "admin", jobs: [] });
  }
  initAdmin();
}

/* ===== Site Analytics, Live Bets, and Customer Accounts ===== */
const EXTRA_KEYS = {
  customers: "mybet_admin_customers",
  liveBets: "mybet_admin_live_bets",
  withdrawals: "mybet_admin_withdrawals",
  agents: "mybet_admin_agents",
  activity: "mybet_admin_activity",
  careTickets: "mybet_admin_care_tickets",
};

const DEFAULT_CUSTOMERS = [
  // Balances already hold pending withdrawals (Brian 1500 + Kevin 3200)
  { id: "CUS-1041", name: "Brian Otieno", phone: "+254 712 489 201", balance: 3350, bets: 34, status: "VIP" },
  { id: "CUS-1042", name: "Faith Wanjiku", phone: "+254 723 901 445", balance: 1250, bets: 18, status: "Active" },
  { id: "CUS-1043", name: "Kevin Kipchoge", phone: "+254 701 334 812", balance: 6000, bets: 61, status: "VIP" },
  { id: "CUS-1044", name: "Mercy Achieng", phone: "+254 798 112 009", balance: 350, bets: 7, status: "Active" },
  { id: "CUS-1045", name: "Dennis Mwangi", phone: "+254 745 660 123", balance: 0, bets: 12, status: "Suspended" },
];

const DEFAULT_LIVE_BETS = [
  { id: "LV-9012", customer: "Brian Otieno", match: "Arsenal vs Chelsea (64' · 2-1)", pick: "1 (Arsenal)", odds: 1.85, stake: 500, payout: 925 },
  { id: "LV-9013", customer: "Kevin Kipchoge", match: "Bayern vs PSG (72' · 1-1)", pick: "X (Draw)", odds: 3.55, stake: 300, payout: 1065 },
  { id: "LV-9014", customer: "Faith Wanjiku", match: "Arsenal vs Chelsea (64' · 2-1)", pick: "Over 3.5 Goals", odds: 2.15, stake: 200, payout: 430 },
];

Object.assign(SECTION_META, {
  analytics: ["Site Analytics", "Visitors, betting volume, conversion rate, and top leagues"],
  livebets: ["Live Bets", "Real-time in-play tickets and instant settlement"],
  customers: ["Customer Accounts", "Manage all registered MyBet player accounts and balances"],
  withdrawals: ["Withdrawals", "Review and pay out customer M-Pesa / bank withdrawal requests"],
  agents: ["Agents & Jobs", "Create agents and assign Withdrawals, Customer Care, or Crash Control"],
  agentactivity: ["Agent Activity", "Track what each agent is doing across assigned jobs"],
  customercare: ["Customer Care", "Open support tickets and resolve player issues"],
});

const DEFAULT_AGENTS = [
  {
    id: "AG-101",
    name: "Jane Wanjiru",
    username: "jane",
    password: "agent123",
    phone: "+254 712 111 222",
    jobs: ["withdrawals"],
    status: "Active",
    actions: 0,
  },
  {
    id: "AG-102",
    name: "Mike Otieno",
    username: "mike",
    password: "agent123",
    phone: "+254 722 333 444",
    jobs: ["customercare"],
    status: "Active",
    actions: 0,
  },
  {
    id: "AG-103",
    name: "Aisha Hassan",
    username: "aisha",
    password: "agent123",
    phone: "+254 733 555 666",
    jobs: ["crash", "withdrawals"],
    status: "Active",
    actions: 0,
  },
];

const DEFAULT_CARE_TICKETS = [
  {
    id: "CC-501",
    customer: "Faith Wanjiku",
    phone: "+254 723 901 445",
    subject: "Deposit delayed — M-Pesa STK",
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 40,
  },
  {
    id: "CC-500",
    customer: "Brian Otieno",
    phone: "+254 712 489 201",
    subject: "Odds changed after bet slip",
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 95,
  },
  {
    id: "CC-498",
    customer: "Mercy Achieng",
    phone: "+254 798 112 009",
    subject: "Account verification help",
    status: "resolved",
    createdAt: Date.now() - 1000 * 60 * 60 * 8,
    resolvedAt: Date.now() - 1000 * 60 * 60 * 7,
    resolvedBy: "Mike Otieno",
  },
];

const DEFAULT_ACTIVITY = [
  {
    id: "ACT-seed-1",
    at: Date.now() - 1000 * 60 * 30,
    agentId: "AG-101",
    agentName: "Jane Wanjiru",
    job: "withdrawals",
    action: "paid",
    detail: "Paid WD-2198 · KSh 800",
  },
  {
    id: "ACT-seed-2",
    at: Date.now() - 1000 * 60 * 70,
    agentId: "AG-102",
    agentName: "Mike Otieno",
    job: "customercare",
    action: "resolved",
    detail: "Resolved CC-498 · Account verification help",
  },
];

const DEFAULT_WITHDRAWALS = [
  {
    id: "WD-2201",
    customerId: "CUS-1041",
    customer: "Brian Otieno",
    phone: "+254 712 489 201",
    method: "M-Pesa",
    amount: 1500,
    status: "pending",
    createdAt: Date.now() - 1000 * 60 * 18,
  },
  {
    id: "WD-2200",
    customerId: "CUS-1043",
    customer: "Kevin Kipchoge",
    phone: "+254 701 334 812",
    method: "M-Pesa",
    amount: 3200,
    status: "pending",
    createdAt: Date.now() - 1000 * 60 * 55,
  },
  {
    id: "WD-2198",
    customerId: "CUS-1042",
    customer: "Faith Wanjiku",
    phone: "+254 723 901 445",
    method: "Airtel Money",
    amount: 800,
    status: "paid",
    createdAt: Date.now() - 1000 * 60 * 60 * 5,
    paidAt: Date.now() - 1000 * 60 * 60 * 4,
  },
  {
    id: "WD-2195",
    customerId: "CUS-1044",
    customer: "Mercy Achieng",
    phone: "+254 798 112 009",
    method: "M-Pesa",
    amount: 200,
    status: "rejected",
    createdAt: Date.now() - 1000 * 60 * 60 * 26,
    rejectedAt: Date.now() - 1000 * 60 * 60 * 25,
  },
];

let customers = loadJSON(EXTRA_KEYS.customers, DEFAULT_CUSTOMERS);
let liveBets = loadJSON(EXTRA_KEYS.liveBets, DEFAULT_LIVE_BETS);
let withdrawals = loadJSON(EXTRA_KEYS.withdrawals, DEFAULT_WITHDRAWALS);
let agents = loadJSON(EXTRA_KEYS.agents, DEFAULT_AGENTS);
activityLog = loadJSON(EXTRA_KEYS.activity, DEFAULT_ACTIVITY);
let careTickets = loadJSON(EXTRA_KEYS.careTickets, DEFAULT_CARE_TICKETS);

// Re-seed demo rows if storage was wiped to an empty list
if (!Array.isArray(customers) || !customers.length) customers = structuredClone(DEFAULT_CUSTOMERS);
if (!Array.isArray(withdrawals) || !withdrawals.length) withdrawals = structuredClone(DEFAULT_WITHDRAWALS);
if (!Array.isArray(agents) || !agents.length) {
  agents = structuredClone(DEFAULT_AGENTS);
  saveJSON(EXTRA_KEYS.agents, agents);
}
if (!Array.isArray(activityLog) || !activityLog.length) {
  activityLog = structuredClone(DEFAULT_ACTIVITY);
  saveJSON(EXTRA_KEYS.activity, activityLog);
}
if (!Array.isArray(careTickets) || !careTickets.length) {
  careTickets = structuredClone(DEFAULT_CARE_TICKETS);
  saveJSON(EXTRA_KEYS.careTickets, careTickets);
}

function formatWhen(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  return d.toLocaleString("en-KE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderAnalytics() {
  const totalCustomerBal = customers.reduce((s, c) => s + Number(c.balance || 0), 0);
  const liveExposure = liveBets.reduce((s, b) => s + Number(b.payout || 0), 0);
  document.getElementById("analyticsKpis").innerHTML = `
    <div class="kpi"><small>Daily Visitors</small><strong>14,820</strong></div>
    <div class="kpi"><small>Active Sessions</small><strong>642</strong></div>
    <div class="kpi"><small>Conversion Rate</small><strong>18.4%</strong></div>
    <div class="kpi"><small>Customer Balances</small><strong>KSh ${totalCustomerBal.toLocaleString()}</strong></div>
    <div class="kpi"><small>Live Exposure</small><strong>KSh ${liveExposure.toLocaleString()}</strong></div>
  `;

  const days = [
    { d: "Mon", v: 185 },
    { d: "Tue", v: 240 },
    { d: "Wed", v: 310 },
    { d: "Thu", v: 275 },
    { d: "Fri", v: 420 },
    { d: "Sat", v: 640 },
    { d: "Sun", v: 580 },
  ];
  const max = Math.max(...days.map((x) => x.v));
  document.getElementById("volumeChart").innerHTML = days.map((x) => `
    <div class="bar-col">
      <span class="bar-val">${x.v}k</span>
      <div class="bar-fill" style="height:${Math.round((x.v / max) * 140)}px"></div>
      <span class="bar-label">${x.d}</span>
    </div>
  `).join("");

  const breakdown = [
    { label: "Premier League", pct: 42 },
    { label: "Champions League", pct: 24 },
    { label: "Kenya Premier League", pct: 16 },
    { label: "La Liga & Serie A", pct: 12 },
    { label: "Mobile Traffic Share", pct: 78 },
  ];
  document.getElementById("leagueBreakdown").innerHTML = breakdown.map((b) => `
    <div class="prog-item">
      <div class="prog-head"><span>${b.label}</span><span>${b.pct}%</span></div>
      <div class="prog-track"><div class="prog-bar" style="width:${b.pct}%"></div></div>
    </div>
  `).join("");
}

function renderLiveBets() {
  document.getElementById("liveBetsCount").textContent = String(liveBets.length);
  document.getElementById("liveBetsTbody").innerHTML = liveBets.map((b) => `
    <tr data-id="${b.id}">
      <td><strong>${b.id}</strong></td>
      <td>${b.customer}</td>
      <td>${b.match}</td>
      <td>${b.pick}</td>
      <td>${Number(b.odds).toFixed(2)}</td>
      <td>${Number(b.stake).toLocaleString()}</td>
      <td>KSh ${Number(b.payout).toLocaleString()}</td>
      <td>
        <button type="button" class="btn btn-sm btn-gold" data-live-act="won">Won</button>
        <button type="button" class="btn btn-sm btn-danger" data-live-act="lost">Lost</button>
      </td>
    </tr>
  `).join("") || '<tr><td colspan="8">No active live bets.</td></tr>';
}

function renderCustomers() {
  const q = (document.getElementById("customerSearch").value || "").toLowerCase();
  const sf = document.getElementById("customerStatusFilter").value;
  const list = customers.filter((c) => {
    if (sf !== "all" && c.status !== sf) return false;
    return `${c.id} ${c.name} ${c.phone}`.toLowerCase().includes(q);
  });
  document.getElementById("customerCount").textContent = String(list.length);
  document.getElementById("customersTbody").innerHTML = list.map((c) => `
    <tr data-id="${c.id}">
      <td><strong>${c.id}</strong></td>
      <td>${c.name}</td>
      <td>${c.phone}</td>
      <td><strong>KSh ${Number(c.balance).toLocaleString()}</strong></td>
      <td>${c.bets}</td>
      <td><span class="badge badge--${c.status.toLowerCase()}">${c.status}</span></td>
      <td>
        <button type="button" class="btn btn-sm btn-gold" data-cust-act="credit">+500</button>
        <button type="button" class="btn btn-sm btn-danger" data-cust-act="toggle">${c.status === "Suspended" ? "Activate" : "Suspend"}</button>
      </td>
    </tr>
  `).join("");
}

function renderWithdrawals() {
  const pending = withdrawals.filter((w) => w.status === "pending");
  const paid = withdrawals.filter((w) => w.status === "paid");
  const pendingAmt = pending.reduce((s, w) => s + Number(w.amount || 0), 0);
  const paidAmt = paid.reduce((s, w) => s + Number(w.amount || 0), 0);

  const badge = document.getElementById("navWithdrawBadge");
  if (badge) {
    badge.textContent = String(pending.length);
    badge.hidden = pending.length === 0;
  }

  const kpiEl = document.getElementById("withdrawKpis");
  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="kpi"><small>Pending Requests</small><strong>${pending.length}</strong></div>
      <div class="kpi"><small>Pending Amount</small><strong>KSh ${pendingAmt.toLocaleString()}</strong></div>
      <div class="kpi"><small>Paid Out</small><strong>KSh ${paidAmt.toLocaleString()}</strong></div>
      <div class="kpi"><small>All Requests</small><strong>${withdrawals.length}</strong></div>
    `;
  }

  const sf = document.getElementById("withdrawStatusFilter")?.value || "pending";
  const list = withdrawals.filter((w) => (sf === "all" ? true : w.status === sf));
  const countEl = document.getElementById("withdrawCount");
  if (countEl) countEl.textContent = String(list.length);

  const tbody = document.getElementById("withdrawalsTbody");
  if (!tbody) return;
  tbody.innerHTML = list.map((w) => `
    <tr data-id="${w.id}">
      <td><strong>${w.id}</strong></td>
      <td>${w.customer}</td>
      <td>${w.phone}</td>
      <td>${w.method}</td>
      <td><strong>KSh ${Number(w.amount).toLocaleString()}</strong></td>
      <td>${formatWhen(w.createdAt)}</td>
      <td><span class="badge badge--${w.status}">${w.status}</span></td>
      <td>
        ${w.status === "pending" ? `
          <button type="button" class="btn btn-sm btn-gold" data-wd-act="paid">Mark Paid</button>
          <button type="button" class="btn btn-sm btn-danger" data-wd-act="rejected">Reject</button>
        ` : `<span class="muted">${w.status === "paid" ? formatWhen(w.paidAt) : formatWhen(w.rejectedAt)}</span>`}
      </td>
    </tr>
  `).join("") || `<tr><td colspan="8">No ${sf === "all" ? "" : sf + " "}withdrawal requests.</td></tr>`;
}

function bumpAgentActions(agentId) {
  const a = agents.find((x) => x.id === agentId);
  if (!a) return;
  a.actions = Number(a.actions || 0) + 1;
  saveJSON(EXTRA_KEYS.agents, agents);
}

function renderAgents() {
  const countEl = document.getElementById("agentCount");
  const tbody = document.getElementById("agentsTbody");
  if (!tbody) return;
  if (countEl) countEl.textContent = String(agents.length);
  tbody.innerHTML = agents.map((a) => `
    <tr data-id="${a.id}">
      <td><strong>${a.name}</strong></td>
      <td><code>${a.username}</code></td>
      <td>${a.phone}</td>
      <td>${jobTagsHtml(a.jobs) || "<span class='muted'>No jobs</span>"}</td>
      <td>${Number(a.actions || 0)}</td>
      <td><span class="badge badge--${String(a.status).toLowerCase()}">${a.status}</span></td>
      <td>
        <button type="button" class="btn btn-sm btn-gold" data-ag-act="edit">Edit jobs</button>
        <button type="button" class="btn btn-sm btn-danger" data-ag-act="toggle">${a.status === "Suspended" ? "Activate" : "Suspend"}</button>
      </td>
    </tr>
  `).join("") || "<tr><td colspan='7'>No agents yet — create one above.</td></tr>";
}

function renderAgentActivity() {
  const paidWd = activityLog.filter((a) => a.job === "withdrawals").length;
  const careActs = activityLog.filter((a) => a.job === "customercare").length;
  const crashActs = activityLog.filter((a) => a.job === "crash").length;
  const kpi = document.getElementById("agentActivityKpis");
  if (kpi) {
    kpi.innerHTML = `
      <div class="kpi"><small>Active Agents</small><strong>${agents.filter((a) => a.status === "Active").length}</strong></div>
      <div class="kpi"><small>Logged Actions</small><strong>${activityLog.length}</strong></div>
      <div class="kpi"><small>Withdrawal Actions</small><strong>${paidWd}</strong></div>
      <div class="kpi"><small>Care + Crash Actions</small><strong>${careActs + crashActs}</strong></div>
    `;
  }

  const maxActs = Math.max(1, ...agents.map((a) => Number(a.actions || 0)));
  const workload = document.getElementById("agentWorkload");
  if (workload) {
    workload.innerHTML = agents.map((a) => {
      const pct = Math.round((Number(a.actions || 0) / maxActs) * 100);
      return `
        <div class="prog-item">
          <div class="prog-head"><span>${a.name}</span><span>${Number(a.actions || 0)} actions</span></div>
          <div class="prog-track"><div class="prog-bar" style="width:${pct}%"></div></div>
        </div>`;
    }).join("") || "<p class='muted'>No agents yet.</p>";
  }

  const jobCounts = {
    withdrawals: activityLog.filter((a) => a.job === "withdrawals").length,
    customercare: activityLog.filter((a) => a.job === "customercare").length,
    crash: activityLog.filter((a) => a.job === "crash").length,
  };
  const jobMax = Math.max(1, ...Object.values(jobCounts));
  const breakdown = document.getElementById("agentJobBreakdown");
  if (breakdown) {
    breakdown.innerHTML = Object.entries(jobCounts).map(([job, n]) => `
      <div class="prog-item">
        <div class="prog-head"><span>${JOB_LABELS[job]}</span><span>${n}</span></div>
        <div class="prog-track"><div class="prog-bar" style="width:${Math.round((n / jobMax) * 100)}%"></div></div>
      </div>
    `).join("");
  }

  const filter = document.getElementById("activityAgentFilter");
  if (filter) {
    const cur = filter.value || "all";
    filter.innerHTML = `<option value="all">All Agents</option>` + agents.map((a) =>
      `<option value="${a.id}">${a.name}</option>`
    ).join("");
    filter.value = [...filter.options].some((o) => o.value === cur) ? cur : "all";
  }
  const sf = filter?.value || "all";
  const rows = activityLog.filter((a) => (sf === "all" ? true : a.agentId === sf)).slice(0, 40);
  const tbody = document.getElementById("agentActivityTbody");
  if (tbody) {
    tbody.innerHTML = rows.map((a) => `
      <tr>
        <td>${formatWhen(a.at)}</td>
        <td>${a.agentName}</td>
        <td>${JOB_LABELS[a.job] || a.job}</td>
        <td><span class="badge badge--${a.action === "paid" || a.action === "resolved" ? "paid" : a.action === "rejected" ? "rejected" : "pending"}">${a.action}</span></td>
        <td>${a.detail}</td>
      </tr>
    `).join("") || "<tr><td colspan='5'>No agent activity yet.</td></tr>";
  }
}

function renderCustomerCare() {
  const open = careTickets.filter((t) => t.status === "open");
  const badge = document.getElementById("navCareBadge");
  if (badge) {
    badge.textContent = String(open.length);
    badge.hidden = open.length === 0;
  }
  const kpi = document.getElementById("careKpis");
  if (kpi) {
    kpi.innerHTML = `
      <div class="kpi"><small>Open Tickets</small><strong>${open.length}</strong></div>
      <div class="kpi"><small>Resolved</small><strong>${careTickets.filter((t) => t.status === "resolved").length}</strong></div>
      <div class="kpi"><small>All Tickets</small><strong>${careTickets.length}</strong></div>
    `;
  }
  const sf = document.getElementById("careStatusFilter")?.value || "open";
  const list = careTickets.filter((t) => (sf === "all" ? true : t.status === sf));
  const countEl = document.getElementById("careCount");
  if (countEl) countEl.textContent = String(list.length);
  const tbody = document.getElementById("careTbody");
  if (!tbody) return;
  tbody.innerHTML = list.map((t) => `
    <tr data-id="${t.id}">
      <td><strong>${t.id}</strong></td>
      <td>${t.customer}</td>
      <td>${t.phone}</td>
      <td>${t.subject}</td>
      <td>${formatWhen(t.createdAt)}</td>
      <td><span class="badge badge--${t.status === "open" ? "pending" : "paid"}">${t.status}</span></td>
      <td>
        ${t.status === "open"
          ? `<button type="button" class="btn btn-sm btn-gold" data-care-act="resolve">Resolve</button>`
          : `<span class="muted">${t.resolvedBy || "—"} · ${formatWhen(t.resolvedAt)}</span>`}
      </td>
    </tr>
  `).join("") || `<tr><td colspan="7">No ${sf === "all" ? "" : sf + " "}tickets.</td></tr>`;
}

function renderAgentOverviewExtras() {
  if (!currentSession || currentSession.type !== "agent") return;
  const pendingWd = withdrawals.filter((w) => w.status === "pending").length;
  const openCare = careTickets.filter((t) => t.status === "open").length;
  const myActs = activityLog.filter((a) => a.agentId === currentSession.id).length;
  const grid = document.getElementById("kpiGrid");
  if (!grid) return;
  grid.innerHTML = `
    <div class="kpi"><small>Your Jobs</small><strong>${(currentSession.jobs || []).length}</strong></div>
    <div class="kpi"><small>Pending Withdrawals</small><strong>${canAccess("withdrawals") ? pendingWd : "—"}</strong></div>
    <div class="kpi"><small>Open Care Tickets</small><strong>${canAccess("customercare") ? openCare : "—"}</strong></div>
    <div class="kpi"><small>Your Actions</small><strong>${myActs}</strong></div>
    <div class="kpi"><small>Crash Access</small><strong>${canAccess("crash") ? "Yes" : "No"}</strong></div>
  `;
}

const _origRenderAll = renderAll;
renderAll = function () {
  _origRenderAll();
  renderAnalytics();
  renderLiveBets();
  renderCustomers();
  renderWithdrawals();
  renderAgents();
  renderAgentActivity();
  renderCustomerCare();
  renderAgentOverviewExtras();
  applyAccessControl();
};

document.getElementById("simLiveBetBtn").addEventListener("click", () => {
  const sampleCust = customers[Math.floor(Math.random() * customers.length)] || { name: "Walk-in Player" };
  const stake = [100, 200, 500, 1000][Math.floor(Math.random() * 4)];
  const odds = +(1.6 + Math.random() * 2.1).toFixed(2);
  liveBets.unshift({
    id: `LV-${Math.floor(1000 + Math.random() * 9000)}`,
    customer: sampleCust.name,
    match: "Gor Mahia vs AFC Leopards (58' · 1-0)",
    pick: "1 (Gor Mahia)",
    odds,
    stake,
    payout: Math.round(stake * odds),
  });
  saveJSON(EXTRA_KEYS.liveBets, liveBets);
  renderAll();
  showToast("New live bet received");
});

document.getElementById("liveBetsTbody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-live-act]");
  if (!btn) return;
  const id = btn.closest("tr").dataset.id;
  const b = liveBets.find((x) => x.id === id);
  if (!b) return;
  bets.unshift({
    id: b.id,
    type: "Live",
    legs: `${b.match} — ${b.pick}`,
    stake: b.stake,
    odds: b.odds,
    payout: b.payout,
    status: btn.dataset.liveAct === "won" ? "Won" : "Lost",
  });
  liveBets = liveBets.filter((x) => x.id !== id);
  saveJSON(STORAGE_KEYS.bets, bets);
  saveJSON(EXTRA_KEYS.liveBets, liveBets);
  renderAll();
  showToast(`Live ticket ${id} settled`);
});

document.getElementById("addCustomerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  customers.unshift({
    id: `CUS-${Math.floor(1100 + Math.random() * 8900)}`,
    name: document.getElementById("cName").value.trim(),
    phone: document.getElementById("cPhone").value.trim(),
    balance: Number(document.getElementById("cBalance").value) || 0,
    bets: 0,
    status: document.getElementById("cTier").value,
  });
  saveJSON(EXTRA_KEYS.customers, customers);
  e.target.reset();
  renderAll();
  showToast("Customer account created");
});

document.getElementById("customersTbody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cust-act]");
  if (!btn) return;
  const id = btn.closest("tr").dataset.id;
  const c = customers.find((x) => x.id === id);
  if (!c) return;
  if (btn.dataset.custAct === "credit") {
    c.balance = Number(c.balance || 0) + 500;
    showToast(`Credited KSh 500 to ${c.name}`);
  } else if (btn.dataset.custAct === "toggle") {
    c.status = c.status === "Suspended" ? "Active" : "Suspended";
    showToast(`${c.name} is now ${c.status}`);
  }
  saveJSON(EXTRA_KEYS.customers, customers);
  renderAll();
});

document.getElementById("customerSearch").addEventListener("input", renderCustomers);
document.getElementById("customerStatusFilter").addEventListener("change", renderCustomers);

document.getElementById("withdrawStatusFilter")?.addEventListener("change", renderWithdrawals);

document.getElementById("simWithdrawBtn")?.addEventListener("click", () => {
  const sample = customers.filter((c) => c.status !== "Suspended" && Number(c.balance) > 0);
  const cust = sample[Math.floor(Math.random() * sample.length)] || customers[0];
  if (!cust) {
    showToast("No customers available for a withdrawal");
    return;
  }
  const maxAmt = Math.max(100, Math.floor(Number(cust.balance) || 0));
  const amount = Math.min(maxAmt, [200, 500, 1000, 1500, 2000][Math.floor(Math.random() * 5)]);
  if (amount > Number(cust.balance || 0)) {
    showToast(`${cust.name} has insufficient balance`);
    return;
  }
  cust.balance = Number(cust.balance || 0) - amount;
  withdrawals.unshift({
    id: `WD-${Math.floor(2200 + Math.random() * 7000)}`,
    customerId: cust.id,
    customer: cust.name,
    phone: cust.phone,
    method: "M-Pesa",
    amount,
    status: "pending",
    createdAt: Date.now(),
  });
  saveJSON(EXTRA_KEYS.customers, customers);
  saveJSON(EXTRA_KEYS.withdrawals, withdrawals);
  renderAll();
  showToast(`New withdrawal request from ${cust.name}`);
});

document.getElementById("withdrawalsTbody")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-wd-act]");
  if (!btn) return;
  const id = btn.closest("tr")?.dataset.id;
  const row = withdrawals.find((w) => w.id === id);
  if (!row || row.status !== "pending") return;

  const cust = customers.find((c) => c.id === row.customerId || c.name === row.customer);

  if (btn.dataset.wdAct === "paid") {
    row.status = "paid";
    row.paidAt = Date.now();
    row.handledBy = currentSession?.name || "Admin";
    logActivity({
      job: "withdrawals",
      action: "paid",
      detail: `Paid ${row.id} · KSh ${Number(row.amount).toLocaleString()} to ${row.customer}`,
    });
    if (currentSession?.type === "agent") bumpAgentActions(currentSession.id);
    showToast(`Paid KSh ${Number(row.amount).toLocaleString()} to ${row.customer}`);
  } else if (btn.dataset.wdAct === "rejected") {
    row.status = "rejected";
    row.rejectedAt = Date.now();
    row.handledBy = currentSession?.name || "Admin";
    if (cust) {
      cust.balance = Number(cust.balance || 0) + Number(row.amount || 0);
      saveJSON(EXTRA_KEYS.customers, customers);
    }
    logActivity({
      job: "withdrawals",
      action: "rejected",
      detail: `Rejected ${row.id} · refunded KSh ${Number(row.amount).toLocaleString()}`,
    });
    if (currentSession?.type === "agent") bumpAgentActions(currentSession.id);
    showToast(`Rejected ${row.id} — balance refunded`);
  }

  saveJSON(EXTRA_KEYS.withdrawals, withdrawals);
  renderAll();
});

document.getElementById("addAgentForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!isAdmin()) return;
  const username = document.getElementById("agUser").value.trim().toLowerCase();
  const jobs = [...document.querySelectorAll('input[name="agJob"]:checked')].map((c) => c.value);
  if (!jobs.length) {
    showToast("Pick at least one job for the agent");
    return;
  }
  const existing = agents.find((a) => a.username === username);
  if (existing) {
    existing.name = document.getElementById("agName").value.trim();
    existing.phone = document.getElementById("agPhone").value.trim();
    existing.password = document.getElementById("agPass").value.trim() || existing.password;
    existing.jobs = jobs;
    existing.status = "Active";
    showToast(`Updated agent ${existing.name}`);
    logActivity({
      job: "admin",
      action: "assign",
      detail: `Updated jobs for ${existing.name}: ${jobs.map((j) => JOB_LABELS[j]).join(", ")}`,
    });
  } else {
    const agent = {
      id: `AG-${Math.floor(200 + Math.random() * 800)}`,
      name: document.getElementById("agName").value.trim(),
      username,
      password: document.getElementById("agPass").value.trim() || "agent123",
      phone: document.getElementById("agPhone").value.trim(),
      jobs,
      status: "Active",
      actions: 0,
    };
    agents.unshift(agent);
    showToast(`Created agent ${agent.name}`);
    logActivity({
      job: "admin",
      action: "assign",
      detail: `Created ${agent.name} (${agent.username}) · ${jobs.map((j) => JOB_LABELS[j]).join(", ")}`,
    });
  }
  saveJSON(EXTRA_KEYS.agents, agents);
  e.target.reset();
  document.getElementById("agPass").value = "agent123";
  renderAll();
});

document.getElementById("agentsTbody")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-ag-act]");
  if (!btn || !isAdmin()) return;
  const id = btn.closest("tr")?.dataset.id;
  const agent = agents.find((a) => a.id === id);
  if (!agent) return;
  if (btn.dataset.agAct === "toggle") {
    agent.status = agent.status === "Suspended" ? "Active" : "Suspended";
    logActivity({
      job: "admin",
      action: "update",
      detail: `${agent.name} is now ${agent.status}`,
    });
    saveJSON(EXTRA_KEYS.agents, agents);
    renderAll();
    showToast(`${agent.name} → ${agent.status}`);
  } else if (btn.dataset.agAct === "edit") {
    document.getElementById("agName").value = agent.name;
    document.getElementById("agUser").value = agent.username;
    document.getElementById("agPhone").value = agent.phone;
    document.getElementById("agPass").value = agent.password;
    document.querySelectorAll('input[name="agJob"]').forEach((c) => {
      c.checked = (agent.jobs || []).includes(c.value);
    });
    switchSection("agents");
    showToast(`Editing ${agent.name} — update jobs and save`);
  }
});

document.getElementById("activityAgentFilter")?.addEventListener("change", renderAgentActivity);

document.getElementById("simCareBtn")?.addEventListener("click", () => {
  const cust = customers[Math.floor(Math.random() * customers.length)] || {
    name: "Walk-in Player",
    phone: "+254 700 000 000",
  };
  const subjects = [
    "Cannot withdraw to M-Pesa",
    "Wrong odds settled",
    "Need account unlock",
    "Bonus not credited",
    "App login issue",
  ];
  careTickets.unshift({
    id: `CC-${Math.floor(600 + Math.random() * 900)}`,
    customer: cust.name,
    phone: cust.phone,
    subject: subjects[Math.floor(Math.random() * subjects.length)],
    status: "open",
    createdAt: Date.now(),
  });
  saveJSON(EXTRA_KEYS.careTickets, careTickets);
  renderAll();
  showToast("New customer care ticket opened");
});

document.getElementById("careStatusFilter")?.addEventListener("change", renderCustomerCare);

document.getElementById("careTbody")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-care-act]");
  if (!btn) return;
  const id = btn.closest("tr")?.dataset.id;
  const ticket = careTickets.find((t) => t.id === id);
  if (!ticket || ticket.status !== "open") return;
  ticket.status = "resolved";
  ticket.resolvedAt = Date.now();
  ticket.resolvedBy = currentSession?.name || "Admin";
  logActivity({
    job: "customercare",
    action: "resolved",
    detail: `Resolved ${ticket.id} · ${ticket.subject}`,
  });
  if (currentSession?.type === "agent") bumpAgentActions(currentSession.id);
  saveJSON(EXTRA_KEYS.careTickets, careTickets);
  renderAll();
  showToast(`Ticket ${ticket.id} resolved`);
});

if (sessionStorage.getItem(STORAGE_KEYS.auth) === "1") {
  renderAll();
}

/* ===== AviatorPro Control (Duplicated) ===== */
Object.assign(SECTION_META, {
  crash: ["Crash Control", "AviatorPro control dashboard (MyBet duplicate)"],
});

document.getElementById("reloadAviatorBtn")?.addEventListener("click", () => {
  const f = document.getElementById("aviatorProFrame");
  if (f) {
    f.src = "aviatorpro/index.html?admin=1&direct=1&t=" + Date.now();
    logActivity({
      job: "crash",
      action: "reload",
      detail: "Reloaded AviatorPro crash control",
    });
    if (currentSession?.type === "agent") bumpAgentActions(currentSession.id);
    showToast("AviatorPro Control reloaded");
    renderAgentActivity();
  }
});