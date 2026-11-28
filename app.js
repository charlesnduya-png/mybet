const MATCHES = [
  {
    id: "m1",
    league: "epl",
    leagueName: "Premier League",
    when: "live",
    kickoff: "67'",
    home: { name: "Arsenal", short: "ARS", color: "#ef0107" },
    away: { name: "Chelsea", short: "CHE", color: "#034694" },
    score: [2, 1],
    odds: { home: 1.85, draw: 3.4, away: 4.2 },
  },
  {
    id: "m2",
    league: "laliga",
    leagueName: "La Liga",
    when: "live",
    kickoff: "34'",
    home: { name: "Real Madrid", short: "RMA", color: "#febe10" },
    away: { name: "Sevilla", short: "SEV", color: "#d4af37" },
    score: [1, 0],
    odds: { home: 1.42, draw: 4.5, away: 7.5 },
  },
  {
    id: "m3",
    league: "epl",
    leagueName: "Premier League",
    when: "today",
    kickoff: "Today 17:30",
    home: { name: "Liverpool", short: "LIV", color: "#c8102e" },
    away: { name: "Man City", short: "MCI", color: "#6cabdd" },
    score: null,
    odds: { home: 2.55, draw: 3.35, away: 2.7 },
  },
  {
    id: "m4",
    league: "ucl",
    leagueName: "Champions League",
    when: "today",
    kickoff: "Today 22:00",
    home: { name: "Bayern Munich", short: "BAY", color: "#dc052d" },
    away: { name: "PSG", short: "PSG", color: "#004170" },
    score: null,
    odds: { home: 2.1, draw: 3.5, away: 3.3 },
  },
  {
    id: "m5",
    league: "seriea",
    leagueName: "Serie A",
    when: "today",
    kickoff: "Today 19:45",
    home: { name: "Inter", short: "INT", color: "#010e80" },
    away: { name: "Napoli", short: "NAP", color: "#12a0d7" },
    score: null,
    odds: { home: 2.05, draw: 3.2, away: 3.7 },
  },
  {
    id: "m6",
    league: "bundesliga",
    leagueName: "Bundesliga",
    when: "tomorrow",
    kickoff: "Tomorrow 15:30",
    home: { name: "Dortmund", short: "BVB", color: "#fde100" },
    away: { name: "Leipzig", short: "RBL", color: "#dd0741" },
    score: null,
    odds: { home: 1.95, draw: 3.6, away: 3.8 },
  },
  {
    id: "m7",
    league: "afcon",
    leagueName: "AFCON Qualifiers",
    when: "today",
    kickoff: "Today 16:00",
    home: { name: "Kenya", short: "KEN", color: "#000000" },
    away: { name: "Ghana", short: "GHA", color: "#006b3f" },
    score: null,
    odds: { home: 3.1, draw: 2.95, away: 2.35 },
  },
  {
    id: "m8",
    league: "kepl",
    leagueName: "Kenya Premier League",
    when: "tomorrow",
    kickoff: "Tomorrow 15:00",
    home: { name: "Gor Mahia", short: "GOR", color: "#1b5e20" },
    away: { name: "AFC Leopards", short: "AFC", color: "#1565c0" },
    score: null,
    odds: { home: 2.2, draw: 2.9, away: 3.4 },
  },
  {
    id: "m9",
    league: "laliga",
    leagueName: "La Liga",
    when: "tomorrow",
    kickoff: "Tomorrow 18:00",
    home: { name: "Barcelona", short: "BAR", color: "#a50044" },
    away: { name: "Atletico", short: "ATM", color: "#cb3524" },
    score: null,
    odds: { home: 1.9, draw: 3.45, away: 4.0 },
  },
];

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

function renderMatches() {
  const list = filteredMatches();
  if (!list.length) {
    els.matches.innerHTML = `<div class="match-card" style="padding:24px;text-align:center;color:#5d6f64">No matches found.</div>`;
    return;
  }

  els.matches.innerHTML = list
    .map((m) => {
      const picks = [
        ["home", m.odds.home],
        ["draw", m.odds.draw],
        ["away", m.odds.away],
      ];
      return `
        <article class="match-card" data-id="${m.id}">
          <div class="match-top">
            <span>${m.leagueName}</span>
            ${
              m.when === "live"
                ? `<span class="badge-live"><span class="live-dot"></span> LIVE · ${m.kickoff}</span>`
                : `<span>${m.kickoff}</span>`
            }
          </div>
          <div class="match-body">
            <div class="teams">
              <div class="team">
                <div class="team-name">
                  <span class="crest" style="background:${m.home.color}">${m.home.short.slice(0, 1)}</span>
                  ${m.home.name}
                </div>
                <span class="score">${m.score ? m.score[0] : ""}</span>
              </div>
              <div class="team">
                <div class="team-name">
                  <span class="crest" style="background:${m.away.color}">${m.away.short.slice(0, 1)}</span>
                  ${m.away.name}
                </div>
                <span class="score">${m.score ? m.score[1] : ""}</span>
              </div>
            </div>
            <div class="odds-row">
              ${picks
                .map(([pick, odd]) => {
                  const key = selectionKey(m.id, pick);
                  const selected = state.selections.has(key) ? "is-selected" : "";
                  return `
                    <button class="odd-btn ${selected}" type="button"
                      data-match="${m.id}" data-pick="${pick}" data-odd="${odd}">
                      <small>${PICK_LABELS[pick]}</small>
                      <strong>${odd.toFixed(2)}</strong>
                    </button>`;
                })
                .join("")}
            </div>
          </div>
        </article>`;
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
            <strong>${s.home} vs ${s.away}</strong>
            <button class="remove-sel" type="button" data-key="${s.key}" aria-label="Remove">×</button>
          </div>
          <div class="slip-meta">${s.leagueName} · ${s.kickoff}</div>
          <div class="slip-pick">
            <span>${PICK_LABELS[s.pick]} (${s.pickLabel})</span>
            <span>${s.odd.toFixed(2)}</span>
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

function toggleSelection(matchId, pick, odd) {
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
    state.selections.set(key, {
      key,
      matchId,
      pick,
      odd: Number(odd),
      home: match.home.name,
      away: match.away.name,
      leagueName: match.leagueName,
      kickoff: match.kickoff,
      pickLabel:
        pick === "home" ? match.home.name : pick === "away" ? match.away.name : "Draw",
    });
  }

  renderMatches();
  renderSlip();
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
  const host = location.hostname;
  return host === "localhost" || host === "127.0.0.1"
    ? "http://localhost:3000"
    : "https://soccer.co.ke";
}

function soccerHubUrl(path = "/news") {
  // Never load the soccer homepage hero ("EUROPE & BEYOND") inside MyBet News.
  const raw = path.startsWith("/") ? path : `/${path}`;
  const clean = raw === "/" ? "/news" : raw;
  const url = new URL(clean, soccerHubBase());
  url.searchParams.set("embed", "mybet");
  url.searchParams.set("v", "9");
  return url.toString();
}

function setHubPath(path) {
  const iframe = document.getElementById("soccerHub");
  const frame = document.querySelector(".soccer-hub-frame");
  const hub = soccerHubUrl(path);
  if (!iframe) return;
  iframe.setAttribute("src", hub);

  const clean = path.startsWith("/") ? path : `/${path}`;
  const isFeed = clean === "/" || clean === "/news" || clean.startsWith("/news");
  frame?.classList.toggle("is-feed", isFeed);

  document.querySelectorAll("#newsHubNav button").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.hub === path);
  });
}

function setView(view) {
  const app = document.querySelector(".app");
  const newsView = document.getElementById("newsView");
  const iframe = document.getElementById("soccerHub");
  const isNews = view === "news";

  app.classList.toggle("is-news", isNews);
  newsView.hidden = !isNews;

  document.querySelectorAll(".product-nav a").forEach((a) => a.classList.remove("is-active"));
  document.querySelectorAll(".mobile-nav button").forEach((b) => b.classList.remove("is-active"));
  if (isNews) {
    document.getElementById("navNews").classList.add("is-active");
    document.querySelector('.mobile-nav button[data-mobile="news"]')?.classList.add("is-active");
  } else {
    document.getElementById("navSports").classList.add("is-active");
    document.querySelector('.mobile-nav button[data-mobile="home"]')?.classList.add("is-active");
  }

  if (isNews && iframe) {
    const active = document.querySelector("#newsHubNav button.is-active");
    const path = active?.dataset.hub || "/news";
    setHubPath(path);
  }

  if (isNews) {
    history.replaceState(null, "", "#news");
  } else if (location.hash === "#news") {
    history.replaceState(null, "", location.pathname + location.search);
  }
}

function bindUI() {
  document.querySelector(".product-nav").addEventListener("click", (e) => {
    const link = e.target.closest("a[data-view]");
    if (!link) return;
    e.preventDefault();
    setView(link.dataset.view);
  });

  document.getElementById("newsHubNav").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-hub]");
    if (!btn) return;
    setHubPath(btn.dataset.hub);
  });

  document.getElementById("leagueList").addEventListener("click", (e) => {
    const btn = e.target.closest(".league");
    if (!btn) return;
    document.querySelectorAll(".league").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.league = btn.dataset.league;
    if (btn.dataset.league === "live") state.filter = "live";
    renderMatches();
  });

  document.querySelector(".tabs").addEventListener("click", (e) => {
    const tab = e.target.closest(".tab");
    if (!tab) return;
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("is-active"));
    tab.classList.add("is-active");
    state.filter = tab.dataset.filter;
    renderMatches();
  });

  els.matches.addEventListener("click", (e) => {
    const btn = e.target.closest(".odd-btn");
    if (!btn) return;
    toggleSelection(btn.dataset.match, btn.dataset.pick, btn.dataset.odd);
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
      state.filter = "live";
      document.querySelectorAll(".tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.filter === "live");
      });
      renderMatches();
    }
  });
}

bindUI();
renderMatches();
renderSlip();
els.balanceLabel.textContent = money(state.balance);
if (location.hash === "#news") setView("news");
