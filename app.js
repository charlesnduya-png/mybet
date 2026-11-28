const crest = (id) => `https://crests.football-data.org/${id}.png`;

const MATCHES = [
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

  return `
    <article class="match-row ${isLive ? "is-live" : ""}" data-id="${m.id}">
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
                data-match="${m.id}" data-pick="${pick}" data-odd="${odd}">
                <span class="odd-label">${PICK_LABELS[pick]}</span>
                <span class="odd-value">${odd.toFixed(2)}</span>
              </button>`;
          })
          .join("")}
      </div>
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
              <span class="league-board__market">1X2</span>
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
            <span class="slip-pick-label"><em>${PICK_LABELS[s.pick]}</em> ${s.pickLabel}</span>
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

/** News + thumbnails always from live soccer API (inbuilt MyBet feed). */
function newsApiBase() {
  return "https://soccer.co.ke";
}

function soccerHubUrl(path = "/fixtures") {
  const raw = path.startsWith("/") ? path : `/${path}`;
  const clean = raw === "/" ? "/fixtures" : raw;
  const url = new URL(clean, soccerHubBase());
  url.searchParams.set("embed", "mybet");
  url.searchParams.set("v", "10");
  return url.toString();
}

const newsState = {
  topic: "european-leagues",
  videoOnly: false,
  articles: [],
  imageCache: new Map(),
  loading: false,
};

function isFragileNewsImage(url) {
  if (!url) return true;
  return /news\.google\.com|encrypted-tbn|gstatic\.com\/images|googleusercontent\.com\/news|lh3\.googleusercontent/i.test(
    url
  );
}

function proxyNewsImage(url) {
  if (!url) return "";
  if (url.startsWith("/")) return `${newsApiBase()}${url}`;
  return `${newsApiBase()}/api/image?url=${encodeURIComponent(url)}`;
}

function formatNewsWhen(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diff = Date.now() - d.getTime();
  const mins = Math.round(diff / 60000);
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
    try {
      const q = new URLSearchParams({
        link: article.link,
        id: article.id || "",
        title: (article.title || "").slice(0, 180),
      });
      if (article.image) q.set("image", article.image);
      const res = await fetch(`${newsApiBase()}/api/news-image?${q}`);
      const data = await res.json();
      url = data.image || null;
      if (url && isFragileNewsImage(url)) url = null;
    } catch {
      url = null;
    }
  }

  newsState.imageCache.set(article.id, url);
  return url;
}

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
  { topic: "eredivisie", label: "Eredivisie" },
];

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function bindNewsThumb(root, article) {
  const img = root.querySelector(`[data-id="${CSS.escape(article.id)}"] .mybet-news-thumb`);
  if (!img) return;
  resolveArticleImage(article).then((resolved) => {
    if (!resolved) {
      img.classList.add("is-empty");
      return;
    }
    const proxied = proxyNewsImage(resolved);
    img.onerror = () => {
      if (img.dataset.triedDirect) {
        img.classList.add("is-empty");
        return;
      }
      img.dataset.triedDirect = "1";
      img.src = resolved;
    };
    img.src = proxied;
  });
}

function newsCardHtml(a, opts = {}) {
  const video = a.videoUrl ? " is-video" : "";
  const hero = opts.hero ? " is-hero" : "";
  const side = opts.side ? " is-side" : "";
  return `
    <article class="mybet-news-card${video}${hero}${side}" data-id="${escapeHtml(a.id)}">
      <a class="mybet-news-media" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">
        <img class="mybet-news-thumb" alt="" loading="${opts.eager ? "eager" : "lazy"}" referrerpolicy="no-referrer" />
        <span class="mybet-news-shade" aria-hidden="true"></span>
        ${a.videoUrl ? '<span class="mybet-news-play" aria-hidden="true"></span><span class="mybet-news-watch">WATCH</span>' : ""}
      </a>
      <div class="mybet-news-body">
        <div class="mybet-news-meta">
          ${a.videoUrl ? '<span class="mybet-news-badge">VIDEO</span>' : ""}
          <span class="mybet-news-source">${escapeHtml(a.source || "Football")}</span>
          <span class="mybet-news-date">${escapeHtml(formatNewsWhen(a.pubDate))}</span>
        </div>
        <h3 class="mybet-news-title">
          <a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.title)}</a>
        </h3>
        <p class="mybet-news-desc">${escapeHtml(a.description || "")}</p>
        <a class="mybet-news-open" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">Open &amp; read →</a>
      </div>
    </article>`;
}

function renderNewsChips(activeTopic) {
  const chips = document.getElementById("mybetNewsChips");
  if (!chips) return;
  chips.innerHTML = NEWS_CHIPS.map(
    (c) =>
      `<button type="button" class="mybet-news-chip${c.topic === activeTopic ? " is-active" : ""}" data-topic="${c.topic}">${c.label}</button>`
  ).join("");
}

function renderNewsCards(articles) {
  const grid = document.getElementById("mybetNewsGrid");
  if (!grid) return;

  if (!articles.length) {
    grid.innerHTML = `<div class="mybet-news-empty">No stories right now — try another filter.</div>`;
    return;
  }

  const hero = articles[0];
  const side = articles.slice(1, 4);
  const rest = articles.slice(4);

  grid.innerHTML = `
    <div class="mybet-news-top">
      ${newsCardHtml(hero, { hero: true, eager: true })}
      <div class="mybet-news-sidebar">
        <p class="mybet-news-sidebar-label">Also trending</p>
        ${side.map((a) => newsCardHtml(a, { side: true })).join("")}
      </div>
    </div>
    <div class="mybet-news-features-header">
      <h3>Latest headlines</h3>
      <span>Auto-updates</span>
    </div>
    <div class="mybet-news-grid">
      ${rest.map((a) => newsCardHtml(a)).join("")}
    </div>`;

  articles.forEach((article) => bindNewsThumb(grid, article));
}

async function loadMyBetNews(topic = newsState.topic, videoOnly = newsState.videoOnly) {
  const status = document.getElementById("mybetNewsStatus");
  const grid = document.getElementById("mybetNewsGrid");
  newsState.topic = topic;
  newsState.videoOnly = videoOnly;
  newsState.loading = true;
  if (status) status.textContent = "Loading stories…";
  if (grid) grid.setAttribute("aria-busy", "true");

  try {
    const res = await fetch(
      `${newsApiBase()}/api/news?limit=18&topic=${encodeURIComponent(topic)}`
    );
    if (!res.ok) throw new Error(`News ${res.status}`);
    const data = await res.json();
    let articles = Array.isArray(data.articles) ? data.articles : [];
    if (videoOnly) {
      articles = articles.filter((a) => a.videoUrl);
      if (!articles.length) articles = (data.articles || []).slice(0, 8);
    }

    // Keep previously good thumbs when a refresh drops images.
    articles = articles.map((a) => {
      const prev = newsState.imageCache.get(a.id);
      if ((!a.image || isFragileNewsImage(a.image)) && prev) {
        return { ...a, image: prev };
      }
      return a;
    });

    newsState.articles = articles;
    renderNewsChips(topic);
    renderNewsCards(articles);
    if (status) {
      const videos = articles.filter((a) => a.videoUrl).length;
      status.textContent = articles.length
        ? `${articles.length} stories${videos ? ` · ${videos} with video` : ""} · auto-updates`
        : "No stories right now — try another section.";
    }
  } catch (err) {
    console.warn(err);
    if (status) {
      status.textContent = "Could not load news. Check connection and try again.";
    }
    if (grid) grid.innerHTML = "";
  } finally {
    newsState.loading = false;
    grid?.removeAttribute("aria-busy");
  }
}

function setNewsMode(btn) {
  const feed = document.getElementById("mybetNews");
  const frame = document.getElementById("soccerHubFrame");
  const iframe = document.getElementById("soccerHub");
  const mode = btn?.dataset.mode || "feed";

  document.querySelectorAll("#newsHubNav button").forEach((b) => b.classList.remove("is-active"));
  btn?.classList.add("is-active");

  if (mode === "frame") {
    feed.hidden = true;
    frame.hidden = false;
    const path = btn.dataset.hub || "/fixtures";
    if (iframe) iframe.setAttribute("src", soccerHubUrl(path));
    return;
  }

  feed.hidden = false;
  frame.hidden = true;
  if (iframe) iframe.removeAttribute("src");
  loadMyBetNews(btn.dataset.topic || "european-leagues", btn.dataset.video === "1");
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
    const btn = e.target.closest("button[data-mode]");
    if (!btn) return;
    setNewsMode(btn);
  });

  document.getElementById("mybetNewsChips")?.addEventListener("click", (e) => {
    const chip = e.target.closest("button[data-topic]");
    if (!chip) return;
    document.querySelectorAll("#newsHubNav button").forEach((b) => b.classList.remove("is-active"));
    const match = [...document.querySelectorAll("#newsHubNav button[data-mode='feed']")].find(
      (b) => b.dataset.topic === chip.dataset.topic
    );
    (match || document.querySelector("#newsHubNav button[data-mode='feed']"))?.classList.add("is-active");
    loadMyBetNews(chip.dataset.topic, false);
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
