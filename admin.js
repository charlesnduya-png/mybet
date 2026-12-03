const STORAGE_KEYS = {
  matches: "mybet_admin_matches",
  promos: "mybet_admin_promos",
  bets: "mybet_admin_bets",
  settings: "mybet_admin_settings",
  auth: "mybet_admin_auth",
};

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
let settings = loadJSON(STORAGE_KEYS.settings, { defaultStake: 50, promoMs: 5500 });

const SECTION_META = {
  overview: ["Overview", "Live summary of matches, adverts, and bets"],
  matches: ["Matches & Odds", "Add fixtures, toggle live status, and edit 1 / X / 2 odds"],
  adverts: ["Adverts & Promos", "Manage the sportsbook promo carousel slides"],
  bets: ["Bets Monitor", "Review and settle placed demo tickets"],
  settings: ["Settings", "Configure sportsbook defaults and overrides"],
};

function switchSection(id) {
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("is-active", b.dataset.section === id));
  document.querySelectorAll(".panel-section").forEach((s) => s.classList.toggle("is-active", s.id === `sec-${id}`));
  const [title, sub] = SECTION_META[id] || ["Admin", ""];
  document.getElementById("sectionTitle").textContent = title;
  document.getElementById("sectionSub").textContent = sub;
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
  document.getElementById("setDefaultStake").value = settings.defaultStake || 50;
  document.getElementById("setPromoMs").value = settings.promoMs || 5500;
}

function initAdmin() {
  document.getElementById("loginGate").hidden = true;
  document.getElementById("adminShell").hidden = false;
  renderAll();
}

// Login
document.getElementById("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const u = document.getElementById("loginUser").value.trim();
  const p = document.getElementById("loginPass").value;
  if (u === "admin" && p.trim().toLowerCase() === "babyblaq555@") {
    sessionStorage.setItem(STORAGE_KEYS.auth, "1");
    document.getElementById("loginErr").hidden = true;
    initAdmin();
  } else {
    document.getElementById("loginErr").hidden = false;
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(STORAGE_KEYS.auth);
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
    showToast(`Saved odds for ${m.home} vs ${m.away}`);
  } else if (btn.dataset.act === "del-match") {
    matches = matches.filter((x) => x.id !== id);
    saveJSON(STORAGE_KEYS.matches, matches);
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
    defaultStake: Number(document.getElementById("setDefaultStake").value) || 50,
    promoMs: Number(document.getElementById("setPromoMs").value) || 5500,
  };
  saveJSON(STORAGE_KEYS.settings, settings);
  showToast("Settings saved");
});

function resetAll() {
  Object.values(STORAGE_KEYS).forEach((k) => {
    if (k !== STORAGE_KEYS.auth) localStorage.removeItem(k);
  });
  matches = structuredClone(DEFAULT_MATCHES);
  promos = structuredClone(DEFAULT_PROMOS);
  bets = structuredClone(DEFAULT_BETS);
  settings = { defaultStake: 50, promoMs: 5500 };
  renderAll();
  showToast("Demo data reset to defaults");
}

document.getElementById("resetAllBtn").addEventListener("click", resetAll);
document.getElementById("resetSettingsBtn").addEventListener("click", resetAll);

if (sessionStorage.getItem(STORAGE_KEYS.auth) === "1") {
  initAdmin();
}

/* ===== Site Analytics, Live Bets, and Customer Accounts ===== */
const EXTRA_KEYS = {
  customers: "mybet_admin_customers",
  liveBets: "mybet_admin_live_bets",
};

const DEFAULT_CUSTOMERS = [
  { id: "CUS-1041", name: "Brian Otieno", phone: "+254 712 489 201", balance: 4850, bets: 34, status: "VIP" },
  { id: "CUS-1042", name: "Faith Wanjiku", phone: "+254 723 901 445", balance: 1250, bets: 18, status: "Active" },
  { id: "CUS-1043", name: "Kevin Kipchoge", phone: "+254 701 334 812", balance: 9200, bets: 61, status: "VIP" },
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
});

let customers = loadJSON(EXTRA_KEYS.customers, DEFAULT_CUSTOMERS);
let liveBets = loadJSON(EXTRA_KEYS.liveBets, DEFAULT_LIVE_BETS);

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

const _origRenderAll = renderAll;
renderAll = function () {
  _origRenderAll();
  renderAnalytics();
  renderLiveBets();
  renderCustomers();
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
    showToast("AviatorPro Control reloaded");
  }
});