(() => {
  const WAIT_MS = 5000;
  const HOUSE_EDGE = 0.03;
  const START_BALANCE = 0;

  const loader = document.getElementById("loader");
  const loaderFill = document.getElementById("loaderFill");
  const app = document.getElementById("app");
  const historyEl = document.getElementById("history");
  const balanceEl = document.getElementById("balanceValue");
  const feedList = document.getElementById("feedList");
  const canvas = document.getElementById("flightCanvas");
  const ctx = canvas.getContext("2d");
  const multiplierEl = document.getElementById("multiplier");
  const flightStatus = document.getElementById("flightStatus");
  const waitBarWrap = document.getElementById("waitBarWrap");
  const waitBar = document.getElementById("waitBar");

  const BOT_NAMES = [
    "Nova",
    "Rex",
    "Mira",
    "Kai",
    "Luna",
    "Ace",
    "Sky",
    "Vera",
    "Jett",
    "Onyx",
    "Blaze",
    "Nina",
    "Zara",
    "Leo",
    "Ivy",
    "Max",
    "Aria",
    "Cole",
    "Nia",
    "Omar",
    "Tess",
    "Wade",
    "Yara",
    "Finn",
  ];
  const BOT_COUNT_MIN = 200;
  const BOT_COUNT_MAX = 300;
  const FEED_SHOW = 120;

  const planeImg = new Image();
  planeImg.src = "assets/plane.png?v=flat6";
  const cityImg = new Image();
  cityImg.src = "assets/city-bg.jpg?v=night";
  // Gentle cruise pitch only (sprite already leveled). Never near-vertical.
  const PLANE_MIN_CLIMB = -0.14;
  const PLANE_MAX_CLIMB = -0.28;

  const state = {
    playerName: "Player",
    playerPhone: "",
    balance: START_BALANCE,
    /** Last DB balance this device successfully read/wrote (optimistic lock) */
    serverBalanceBase: null,
    balanceSyncing: false,
    phase: "loading", // loading | waiting | flying | crashed
    multiplier: 1,
    crashAt: 2,
    roundId: 0,
    history: [1.24, 3.51, 1.01, 12.4, 2.08, 1.67, 4.92, 1.13, 7.2, 2.45],
    points: [],
    progress: 0,
    bots: [],
    myBetsLog: [],
    feedMode: "all",
    panels: [
      createPanelState(0),
      createPanelState(1),
    ],
  };

  const customerGate = document.getElementById("customerGate");
  const accountSheet = document.getElementById("accountSheet");
  const playerNameEl = document.getElementById("playerName");

  function customerKey() {
    return state.playerPhone || state.playerName;
  }

  /** Real money players only — demo + feed bots are excluded from house tracking */
  function isRealPlayer() {
    if (!state.playerPhone) return false;
    if (window.AviatorCustomer?.isDemoPhone?.(state.playerPhone)) return false;
    return true;
  }

  function crashTrackMeta() {
    return {
      phone: state.playerPhone || "",
      real: isRealPlayer(),
    };
  }

  function hasLiveStake() {
    return state.panels.some(
      (p) => p.status === "queued" || p.status === "active"
    );
  }

  function applyServerWallet(account, { persistLocalOnly = true } = {}) {
    if (!account) return;
    const bal = Math.max(0, Number(account.balance) || 0);
    state.serverBalanceBase = bal;
    state.balance = bal;
    if (account.phone) state.playerPhone = account.phone;
    if (account.name) state.playerName = account.name;
    if (persistLocalOnly && window.AviatorCustomer?.isLoggedIn?.()) {
      window.AviatorCustomer.saveBalance(customerKey(), bal);
      window.AviatorCustomer.mergeRemoteAccount?.(
        state.playerPhone || account.phone,
        account
      );
    }
    balanceEl.textContent = money(state.balance);
    refreshCurrencyLabel();
    renderAccountSheet(account);
  }

  function persistBalance() {
    if (!window.AviatorCustomer?.isLoggedIn?.()) return;
    window.AviatorCustomer.saveBalance(customerKey(), state.balance);
    const phone = state.playerPhone;
    if (!phone) return;

    // Activity totals only via sync — never push wallet balance through sync
    const acc = window.AviatorCustomer.getAccount?.(customerKey());
    if (acc) {
      window.AviatorCustomer.syncAccountToServer?.({
        phone,
        name: acc.name || state.playerName,
        totalWagered: acc.totalWagered,
        totalWon: acc.totalWon,
        totalDeposited: acc.totalDeposited,
        totalWithdrawn: acc.totalWithdrawn,
        totalBonused: acc.totalBonused,
        deposits: acc.deposits,
        withdrawals: acc.withdrawals,
      });
    }

    const base =
      state.serverBalanceBase == null
        ? state.balance
        : state.serverBalanceBase;
    const next = Math.max(0, Number(state.balance) || 0);
    // Skip no-op writes
    if (Math.abs(next - base) < 0.009) {
      state.serverBalanceBase = next;
      return;
    }

    fetch("/api/accounts/balance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone,
        balance: next,
        baseBalance: base,
      }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (data?.ok && data.account) {
          state.serverBalanceBase = Math.max(
            0,
            Number(data.account.balance) || next
          );
          return;
        }
        // Another device updated DB — adopt server wallet
        if ((res.status === 409 || data?.conflict) && data?.account) {
          applyServerWallet(data.account);
          flightStatus.textContent = "Balance synced from your account";
        }
      })
      .catch(() => {});
  }

  async function refreshWalletFromServer({ force = false } = {}) {
    if (!state.playerPhone || !window.AviatorCustomer?.isLoggedIn?.()) return null;
    if (!force && hasLiveStake()) return null;
    if (state.balanceSyncing) return null;
    state.balanceSyncing = true;
    try {
      const remote = await window.AviatorCustomer.pullAccountFromServer?.(
        state.playerPhone
      );
      if (!remote) return null;
      const remoteBal = Math.max(0, Number(remote.balance) || 0);
      const localBal = Math.max(0, Number(state.balance) || 0);
      // If we have unsynced local gameplay delta and no conflict base yet, push first
      if (
        state.serverBalanceBase != null &&
        Math.abs(localBal - state.serverBalanceBase) > 0.009 &&
        Math.abs(remoteBal - state.serverBalanceBase) < 0.009
      ) {
        // Server still matches our base — local is ahead; persistBalance will push
        persistBalance();
        return remote;
      }
      if (Math.abs(remoteBal - localBal) > 0.009) {
        applyServerWallet(remote);
      } else {
        state.serverBalanceBase = remoteBal;
        window.AviatorCustomer.mergeRemoteAccount?.(state.playerPhone, remote);
      }
      return remote;
    } finally {
      state.balanceSyncing = false;
    }
  }

  function setPlayerUI() {
    const chip = document.getElementById("playerChip");
    const label = state.playerName || state.playerPhone || "My account";
    if (playerNameEl) playerNameEl.textContent = label;
    if (chip) chip.title = `My account · ${label}`;
  }

  function formatWhen(iso) {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso || "";
    }
  }

  function renderAccountSheet(account) {
    const acc =
      account ||
      window.AviatorCustomer?.current?.() ||
      window.AviatorCustomer?.getAccount?.(customerKey());
    if (!acc) return;

    const phoneLabel = document.getElementById("accountPhoneLabel");
    const profitEl = document.getElementById("accountProfit");
    const depEl = document.getElementById("accountDeposited");
    const wdEl = document.getElementById("accountWithdrawn");
    const balEl = document.getElementById("accountBalance");
    const depList = document.getElementById("accountDeposits");
    const wdList = document.getElementById("accountWithdrawals");

    if (phoneLabel) {
      phoneLabel.textContent = formatPhoneSafe(acc.phone);
    }
    const nameInput = document.getElementById("accountUsername");
    if (nameInput && document.activeElement !== nameInput) {
      const looksLikePhone = /^[\d\s+]+$/.test(String(acc.name || ""));
      nameInput.value = looksLikePhone ? "" : acc.name || "";
    }
    const nameMsg = document.getElementById("accountUsernameMsg");
    if (nameMsg && !nameMsg.dataset.sticky) nameMsg.textContent = "";
    const recoveryHint = document.getElementById("accountRecoveryHint");
    if (recoveryHint) {
      recoveryHint.textContent = acc.hasRecovery
        ? "Recovery word is set — enter a new one to change it"
        : "No recovery word yet — set one so you can reset your PIN";
    }
    const recoveryMsg = document.getElementById("accountRecoveryMsg");
    if (recoveryMsg && !recoveryMsg.dataset.sticky) recoveryMsg.textContent = "";
    if (balEl) balEl.textContent = money(acc.balance);

    const profit = Number(acc.totalProfit) || 0;
    if (profitEl) {
      profitEl.textContent = money(profit);
      profitEl.classList.toggle("is-up", profit >= 0);
      profitEl.classList.toggle("is-down", profit < 0);
    }
    if (depEl) depEl.textContent = money(acc.totalDeposited || 0);
    if (wdEl) wdEl.textContent = money(acc.totalWithdrawn || 0);

    if (depList) {
      const rows = acc.deposits || [];
      depList.innerHTML = rows.length
        ? rows
            .map(
              (d) => `<li>
                <div>
                  <div class="amt">${money(d.amount)}</div>
                  <div class="meta">${formatWhen(d.at)}</div>
                </div>
              </li>`
            )
            .join("")
        : `<li class="empty">No deposits yet</li>`;
    }

    if (wdList) {
      const rows = acc.withdrawals || [];
      wdList.innerHTML = rows.length
        ? rows
            .map(
              (w) => `<li>
                <div>
                  <div class="amt">${money(w.amount)}
                    <span class="tag ${w.status || "pending"}">${w.status || "pending"}</span>
                  </div>
                  <div class="meta">${w.method || "M-Pesa"} · ${formatWhen(w.at)}</div>
                </div>
              </li>`
            )
            .join("")
        : `<li class="empty">No withdrawals yet</li>`;
    }
  }

  function formatPhoneSafe(phone) {
    return window.AviatorCustomer?.formatPhone?.(phone) || phone || "—";
  }

  async function openAccountSheet() {
    if (!window.AviatorCustomer?.isLoggedIn?.()) return;
    if (!accountSheet) return;
    accountSheet.hidden = false;
    accountSheet.setAttribute("aria-hidden", "false");
    renderAccountSheet();
    // Always refresh wallet + deposit history from Postgres
    const remote = await syncWalletFromServer(state.playerPhone, { retries: 2 });
    if (remote) renderAccountSheet(remote);
  }

  function closeAccountSheet() {
    if (!accountSheet) return;
    accountSheet.hidden = true;
    accountSheet.setAttribute("aria-hidden", "true");
  }

  function applyAccount(account) {
    if (!account) return;
    state.playerName = account.name || account.phone || "Player";
    state.playerPhone = account.phone || "";
    const bal = Number(account.balance);
    state.balance = Number.isFinite(bal) ? Math.max(0, bal) : START_BALANCE;
    state.serverBalanceBase = state.balance;
    setPlayerUI();
    balanceEl.textContent = money(state.balance);
    refreshCurrencyLabel();
    window.AviatorCustomer?.saveBalance?.(customerKey(), state.balance);
    renderAccountSheet(account);
  }

  function enterAsCustomer(account) {
    applyAccount(account);
    hideCustomerGate();
    if (!isAdminMode()) window.closeAviatorAdmin?.();
    flightStatus.textContent = `Logged in as ${state.playerName}`;
    // Always re-pull DB wallet so multi-device sessions match
    refreshWalletFromServer({ force: true });
  }

  function showCustomerGate({ reset = false, focus = true } = {}) {
    if (!customerGate) return;
    const wasHidden = customerGate.hidden;
    customerGate.hidden = false;
    customerGate.setAttribute("aria-hidden", "false");
    const phoneInput = document.getElementById("customerPhone");
    const pinInput = document.getElementById("customerPin");
    // Never prefill demo number on create/login
    if (phoneInput) {
      const demo = window.AviatorCustomer?.DEFAULT_PHONE || "0712345678";
      if (String(phoneInput.value || "").replace(/\D/g, "") === String(demo).replace(/\D/g, "")) {
        phoneInput.value = "";
      }
    }
    // Only clear PIN when freshly opening / explicitly resetting — never while typing
    if (reset || wasHidden) {
      if (pinInput && reset) pinInput.value = "";
      if (focus) phoneInput?.focus();
    }
  }

  function hideCustomerGate() {
    if (!customerGate) return;
    customerGate.hidden = true;
    customerGate.setAttribute("aria-hidden", "true");
  }

  function isAdminMode() {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    return (
      new URLSearchParams(location.search).has("admin") || path === "/admin"
    );
  }

  function createPanelState(id) {
    return {
      id,
      stake: 10,
      status: "idle", // idle | queued | active | cashed | lost
      payout: 0,
      autoCashout: false,
      autoAt: id === 0 ? 2 : 1.5,
    };
  }

  function currencyCode() {
    return window.AviatorAdmin?.getCurrency?.().code || "KES";
  }

  function money(n) {
    if (window.AviatorAdmin?.formatMoney) {
      return window.AviatorAdmin.formatMoney(n);
    }
    return `KSh${Number(n || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function refreshCurrencyLabel() {
    const el = document.getElementById("balanceCurrency");
    if (el) el.textContent = currencyCode();
  }

  function formatX(n) {
    return `${n.toFixed(2)}x`;
  }

  function chipClass(n) {
    if (n >= 10) return "chip chip--high";
    if (n >= 2) return "chip chip--mid";
    return "chip chip--low";
  }

  function setBalance() {
    balanceEl.textContent = money(state.balance);
    refreshCurrencyLabel();
    persistBalance();
  }

  function renderHistory() {
    historyEl.innerHTML = state.history
      .slice(0, 18)
      .map((n) => `<span class="${chipClass(n)}">${formatX(n)}</span>`)
      .join("");
  }

  function renderFeed() {
    const allTab = document.querySelector('[data-feed="all"]');
    if (allTab && state.feedMode === "all") {
      const n = state.bots.length;
      allTab.textContent = n ? `All Bets (${n})` : "All Bets";
    }

    const rows =
      state.feedMode === "my"
        ? state.myBetsLog.slice(0, 40)
        : [...state.bots]
            .sort((a, b) => {
              if (a.cashedAt != null && b.cashedAt == null) return -1;
              if (a.cashedAt == null && b.cashedAt != null) return 1;
              return b.bet - a.bet;
            })
            .slice(0, FEED_SHOW);

    feedList.innerHTML = rows
      .map((row) => {
        const cash =
          row.cashedAt != null
            ? `<span class="win">${formatX(row.cashedAt)}</span>`
            : row.lost
              ? "—"
              : state.phase === "flying"
                ? "…"
                : "—";
        return `<li><span>${row.name}</span><span>${money(row.bet)}</span><span>${cash}</span></li>`;
      })
      .join("");
  }

  function activePlayerStake() {
    return state.panels.reduce((sum, panel) => {
      if (panel.status === "queued" || panel.status === "active") {
        return sum + panel.stake;
      }
      return sum;
    }, 0);
  }

  function syncLiveStake() {
    window.AviatorAdmin?.setLiveStake?.(activePlayerStake());
  }

  function getCrashPointLocal() {
    if (window.AviatorAdmin) {
      const stake = activePlayerStake();
      window.AviatorAdmin.setLiveStake?.(stake);
      return window.AviatorAdmin.getCrashPoint(stake);
    }
    const r = Math.random();
    if (r < HOUSE_EDGE) return 1;
    const crash = (1 - HOUSE_EDGE) / (1 - r);
    return Math.max(1.01, Math.min(crash, 1000));
  }

  async function getCrashPoint() {
    const real = isRealPlayer();
    const stake = real ? activePlayerStake() : 0;
    window.AviatorAdmin?.setLiveStake?.(stake);
    try {
      const meta = crashTrackMeta();
      const qs = new URLSearchParams({
        stake: String(stake),
        phone: meta.phone || "",
        real: real ? "1" : "0",
      });
      const res = await fetch(`/api/crash/next?${qs.toString()}`);
      const data = await res.json();
      if (data?.ok && Number(data.crashAt) >= 1) {
        if (data.settings) {
          window.AviatorAdmin?.applyRemoteSettings?.(data.settings);
        }
        return Number(data.crashAt);
      }
    } catch {
      /* fall back to local */
    }
    return getCrashPointLocal();
  }

  function depositFunds(amount, { silent } = {}) {
    const amt = Math.max(1, Number(amount) || 0);
    const rl = window.AviatorRateLimit?.check?.(`deposit:${customerKey()}`, {
      limit: 10,
      windowMs: 60_000,
    });
    if (rl && !rl.ok) {
      flightStatus.textContent = rl.error;
      return false;
    }
    window.AviatorRateLimit?.hit?.(`deposit:${customerKey()}`, {
      limit: 10,
      windowMs: 60_000,
    });
    state.balance += amt;
    setBalance();
    persistBalance();
    window.AviatorAdmin?.recordDeposit(amt);
    window.AviatorCustomer?.recordDeposit?.(customerKey(), amt);
    renderAccountSheet();
    if (!silent) flightStatus.textContent = `Deposited ${money(amt)}`;
    return true;
  }

  const creditedPayheroRefs = new Set();

  let influenceAction = "play";

  function influenceKey(kind) {
    const who = state.playerPhone || state.playerName || "guest";
    return `aviator_infl_${kind}_${who}`;
  }

  function closeInfluencePop() {
    const influencePop = document.getElementById("influenceBonusPop");
    if (!influencePop) return;
    influencePop.hidden = true;
    influencePop.setAttribute("aria-hidden", "true");
  }

  function openInfluencePop({
    badge = "Bonus",
    title = "Bonus unlocked",
    amountText = "",
    copy = "",
    cta = "Play now",
    action = "play",
    force = false,
    onceKey = "",
  } = {}) {
    const influencePop = document.getElementById("influenceBonusPop");
    const influenceTitle = document.getElementById("influenceBonusTitle");
    const influenceAmount = document.getElementById("influenceBonusAmount");
    const influenceCopy = document.getElementById("influenceBonusCopy");
    const influenceBadge = document.getElementById("influenceBonusBadge");
    const influenceCta = document.getElementById("influenceBonusCta");
    if (!influencePop) return;
    if (isAdminMode() || document.body.classList.contains("site-is-closed")) return;
    if (onceKey && !force) {
      try {
        if (sessionStorage.getItem(onceKey) === "1") return;
        sessionStorage.setItem(onceKey, "1");
      } catch {
        /* ignore */
      }
    }
    if (influenceBadge) influenceBadge.textContent = badge;
    if (influenceTitle) influenceTitle.textContent = title;
    if (influenceAmount) {
      influenceAmount.textContent = amountText || "";
      influenceAmount.hidden = !amountText;
    }
    if (influenceCopy) influenceCopy.textContent = copy;
    if (influenceCta) influenceCta.textContent = cta;
    influenceAction = action;
    influencePop.hidden = false;
    influencePop.setAttribute("aria-hidden", "false");
  }

  function showDepositInfluence({ depositAmt = 0, bonusAmt = 0 } = {}) {
    const bonus = Math.max(0, Number(bonusAmt) || 0);
    const dep = Math.max(0, Number(depositAmt) || 0);
    if (bonus > 0) {
      openInfluencePop({
        badge: "First deposit bonus",
        title: "Bonus added to your wallet",
        amountText: `+${money(bonus)}`,
        copy: `You deposited ${money(dep)}. Your play bonus is ready — place a bet and cash out before the plane flies away.`,
        cta: "Play now",
        action: "play",
        force: true,
      });
      return;
    }
    openInfluencePop({
      badge: "Deposit success",
      title: "You're funded — go play",
      amountText: `+${money(dep)}`,
      copy: "Your M-Pesa deposit is in. Place a bet now and cash out before it crashes.",
      cta: "Play now",
      action: "play",
      onceKey: influenceKey("deposit"),
    });
  }

  function maybeShowPlayInfluence(stake) {
    if (!isRealPlayer()) return;
    const deposited =
      Number(window.AviatorCustomer?.current?.()?.totalDeposited) || 0;
    if (deposited > 0) {
      openInfluencePop({
        badge: "Keep flying",
        title: "Nice bet — boost your next round",
        amountText: money(stake),
        copy: "Deposit again with M-Pesa to stack bigger plays. First-time depositors also unlock a bonus match.",
        cta: "Deposit more",
        action: "deposit",
        onceKey: influenceKey("play"),
      });
      return;
    }
    openInfluencePop({
      badge: "Play bonus",
      title: "Deposit to unlock your bonus",
      amountText: "10% extra",
      copy: "Fund with M-Pesa (from KSh50) and get a first-deposit bonus — then keep playing Aviator live.",
      cta: "Deposit now",
      action: "deposit",
      onceKey: influenceKey("play_need_deposit"),
    });
  }

  async function startPayheroDeposit(amount, mpesaPhone) {
    const res = await fetch("/api/payhero/stk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount,
        phone: mpesaPhone,
        player_phone: state.playerPhone || mpesaPhone,
        customer_name: state.playerName || "Player",
      }),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.error || "Could not start M-Pesa payment",
      };
    }
    return data;
  }

  async function syncWalletFromServer(phoneRaw, { retries = 4 } = {}) {
    const phone = phoneRaw || state.playerPhone;
    if (!phone) return null;
    for (let i = 0; i < retries; i++) {
      const remote = await window.AviatorCustomer?.pullAccountFromServer?.(phone);
      if (remote) {
        applyServerWallet(remote);
        setPlayerUI();
        return remote;
      }
      await sleep(400 * (i + 1));
    }
    return null;
  }

  async function pollPayheroUntilDone(
    reference,
    {
      onTick,
      timeoutMs = 180_000,
      expectAmount = 0,
      baselineBalance = null,
      baselineDeposited = null,
    } = {}
  ) {
    const started = Date.now();
    let delay = 1500;
    const startBal =
      baselineBalance == null ? Number(state.balance) || 0 : Number(baselineBalance) || 0;
    const startDep =
      baselineDeposited == null
        ? Number(window.AviatorCustomer?.current?.()?.totalDeposited) || 0
        : Number(baselineDeposited) || 0;
    const expect = Math.floor(Number(expectAmount) || 0);
    const refKey = String(reference || "").trim();

    function walletLooksPaid(remote) {
      if (!remote || expect <= 0) return false;
      const bal = Number(remote.balance) || 0;
      const dep = Number(remote.totalDeposited) || 0;
      const hasRef =
        !!refKey &&
        Array.isArray(remote.deposits) &&
        remote.deposits.some(
          (d) =>
            String(d?.reference || "") === refKey ||
            String(d?.id || "") === refKey
        );
      return (
        hasRef ||
        (dep >= startDep + expect - 0.01 && bal >= startBal + expect - 0.01)
      );
    }

    while (Date.now() - started < timeoutMs) {
      let data = null;
      try {
        const res = await fetch(
          `/api/payhero/status?reference=${encodeURIComponent(reference)}`,
          { cache: "no-store" }
        );
        data = await res.json().catch(() => null);
        if (res.status === 429) {
          onTick?.({ status: "QUEUED" });
          await sleep(Math.max(delay, 4000));
          delay = Math.min(6000, delay + 500);
          continue;
        }
      } catch {
        data = null;
      }
      if (data?.ok) {
        onTick?.(data);
        const st = String(data.status || "").toUpperCase();
        if (
          data.credited ||
          st === "SUCCESS" ||
          st === "COMPLETED" ||
          st === "COMPLETE"
        ) {
          return data;
        }
        if (
          st === "FAILED" ||
          st === "CANCELLED" ||
          st === "CANCELED" ||
          st === "REJECTED"
        ) {
          return { ok: false, error: "Payment failed or was cancelled", ...data };
        }
      }

      // Webhook may credit before status catches up — detect via wallet
      if (state.playerPhone && expect > 0) {
        const remote = await window.AviatorCustomer?.pullAccountFromServer?.(
          state.playerPhone
        );
        if (remote && walletLooksPaid(remote)) {
          applyServerWallet(remote);
          return {
            ok: true,
            status: "SUCCESS",
            credited: true,
            amount: expect,
            credit: {
              amount: expect,
              phone: state.playerPhone,
              account: remote,
              already: true,
            },
            external_reference: reference,
            reference,
            via: "wallet",
          };
        }
      }

      await sleep(delay);
      delay = Math.min(4000, delay + 250);
    }
    // Final attempt + suggest refresh from server wallet
    try {
      const res = await fetch(
        `/api/payhero/status?reference=${encodeURIComponent(reference)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        const st = String(data.status || "").toUpperCase();
        if (st === "SUCCESS" || data.credited) return data;
      }
    } catch {
      /* ignore */
    }
    // Last chance: wallet already increased via callback
    if (state.playerPhone && expect > 0) {
      const remote = await syncWalletFromServer(state.playerPhone, { retries: 2 });
      if (remote && walletLooksPaid(remote)) {
        return {
          ok: true,
          status: "SUCCESS",
          credited: true,
          amount: expect,
          credit: {
            amount: expect,
            phone: state.playerPhone,
            account: remote,
            already: true,
          },
          external_reference: reference,
          reference,
          via: "wallet",
        };
      }
    }
    return { ok: false, error: "Timed out waiting for M-Pesa payment" };
  }

  function spawnBots() {
    const count =
      BOT_COUNT_MIN +
      Math.floor(Math.random() * (BOT_COUNT_MAX - BOT_COUNT_MIN + 1));
    const used = new Set();
    state.bots = Array.from({ length: count }, (_, i) => {
      let name = "";
      do {
        name =
          BOT_NAMES[i % BOT_NAMES.length] +
          Math.floor(10 + Math.random() * 90);
      } while (used.has(name));
      used.add(name);

      const bet = [1, 2, 5, 10, 20, 50, 100, 200, 500][
        Math.floor(Math.random() * 9)
      ];
      const willCash = Math.random() > 0.32;
      const target = 1.05 + Math.random() * (willCash ? 8 : 25);
      return {
        name,
        bet,
        target,
        willCash,
        cashedAt: null,
        lost: false,
      };
    });
  }

  function updatePanelButtons() {
    document.querySelectorAll(".bet-panel").forEach((el) => {
      const id = Number(el.dataset.panel);
      const panel = state.panels[id];
      const btn = el.querySelector("[data-action]");
      const stakeInput = el.querySelector("[data-stake]");

      stakeInput.disabled = panel.status === "active" || panel.status === "queued";

      btn.classList.remove("is-cancel", "is-cashout");

      if (panel.status === "queued") {
        btn.classList.add("is-cancel");
        btn.innerHTML = "Cancel";
      } else if (panel.status === "active") {
        const win = panel.stake * state.multiplier;
        btn.classList.add("is-cashout");
        btn.innerHTML = `Cash Out<small>${money(win)}</small>`;
      } else if (panel.status === "cashed") {
        btn.innerHTML = `Won<small>${money(panel.payout)}</small>`;
        btn.disabled = true;
      } else if (panel.status === "lost") {
        btn.innerHTML = "Bet";
        btn.disabled = true;
      } else if (state.phase === "flying") {
        btn.innerHTML = "Bet<small>Next round</small>";
        btn.disabled = false;
      } else {
        btn.disabled = false;
        btn.innerHTML = "Bet";
      }
    });
  }

  function placeOrAct(panelId) {
    const panel = state.panels[panelId];

    if (panel.status === "queued") {
      if (!panel._nextRound) {
        state.balance += panel.stake;
        setBalance();
        window.AviatorAdmin?.reverseWager(panel.stake);
      }
      panel.status = "idle";
      panel._nextRound = false;
      syncLiveStake();
      updatePanelButtons();
      return;
    }

    if (panel.status === "active") {
      cashOut(panelId);
      return;
    }

    if (panel.status === "cashed") return;

    const el = document.querySelector(`.bet-panel[data-panel="${panelId}"]`);
    const stake = Math.max(1, Number(el.querySelector("[data-stake]").value) || 1);

    if (state.balance < stake) {
      flightStatus.textContent = "Not enough balance";
      return;
    }

    panel.stake = stake;
    panel.autoCashout = el.querySelector("[data-auto-cashout]").checked;
    panel.autoAt = Math.max(1.01, Number(el.querySelector("[data-auto-at]").value) || 2);

    if (state.phase === "waiting") {
      state.balance -= stake;
      setBalance();
      panel.status = "queued";
      if (isRealPlayer()) {
        window.AviatorAdmin?.recordWager(stake);
        window.AviatorCustomer?.recordWager?.(customerKey(), stake);
      }
      maybeShowPlayInfluence(stake);
    } else {
      // Queue for next round visually
      panel.status = "queued";
      panel._nextRound = true;
    }

    syncLiveStake();
    updatePanelButtons();
  }

  function activateQueuedBets() {
    state.panels.forEach((panel) => {
      if (panel.status !== "queued") return;

      if (panel._nextRound) {
        if (state.balance < panel.stake) {
          panel.status = "idle";
          panel._nextRound = false;
          return;
        }
        state.balance -= panel.stake;
        setBalance();
        if (isRealPlayer()) {
          window.AviatorAdmin?.recordWager(panel.stake);
          window.AviatorCustomer?.recordWager?.(customerKey(), panel.stake);
        }
        panel._nextRound = false;
      }

      panel.status = "active";
      panel.payout = 0;
    });
    syncLiveStake();
  }

  function cashOut(panelId) {
    const panel = state.panels[panelId];
    if (panel.status !== "active") return;

    const payout = panel.stake * state.multiplier;
    panel.status = "cashed";
    panel.payout = payout;
    state.balance += payout;
    setBalance();
    if (isRealPlayer()) {
      window.AviatorAdmin?.recordPayout(payout);
      window.AviatorCustomer?.recordWin?.(customerKey(), payout);
      fetch("/api/crash/wager", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 0, payout, ...crashTrackMeta() }),
      }).catch(() => {});
    }

    state.myBetsLog.unshift({
      name: state.playerName,
      bet: panel.stake,
      cashedAt: state.multiplier,
      lost: false,
    });

    syncLiveStake();
    updatePanelButtons();
    renderFeed();
  }

  function settleLostBets() {
    state.panels.forEach((panel) => {
      if (panel.status === "active") {
        panel.status = "lost";
        if (isRealPlayer()) {
          window.AviatorAdmin?.recordLoss(panel.stake);
        }
        state.myBetsLog.unshift({
          name: state.playerName,
          bet: panel.stake,
          cashedAt: null,
          lost: true,
        });
      }
    });

    state.bots.forEach((bot) => {
      if (bot.cashedAt == null) bot.lost = true;
    });
    syncLiveStake();
  }

  function resetPanelsAfterRound() {
    state.panels.forEach((panel) => {
      if (panel.status === "cashed" || panel.status === "lost" || panel.status === "idle") {
        if (!panel._nextRound) panel.status = "idle";
      }
    });
  }

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawCityBackground(w, h) {
    if (cityImg.complete && cityImg.naturalWidth > 0) {
      const iw = cityImg.naturalWidth;
      const ih = cityImg.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(cityImg, dx, dy, dw, dh);
    } else {
      const grd = ctx.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, "#0b1630");
      grd.addColorStop(0.55, "#152246");
      grd.addColorStop(1, "#070b18");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    }

    // Light wash — night art already dark; keep multiplier readable
    const wash = ctx.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, "rgba(4, 8, 20, 0.18)");
    wash.addColorStop(0.5, "rgba(4, 8, 20, 0.05)");
    wash.addColorStop(1, "rgba(4, 8, 20, 0.28)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
  }

  function flightPads(w, h) {
    // Classic Spribe layout: origin bottom-left → upper-right
    return {
      sx: w * 0.04,
      sy: h * 0.9,
      ex: w * 0.9,
      ey: h * 0.16,
    };
  }

  function curvePointAt(t, w, h) {
    // Spribe wave: mostly flat, then power-curve soar (pow 2.1)
    const { sx, sy, ex, ey } = flightPads(w, h);
    const u = Math.max(0, Math.min(1, t));
    return {
      x: sx + (ex - sx) * u,
      y: sy + (ey - sy) * Math.pow(u, 2.1),
    };
  }

  function buildCurve(progress, w, h) {
    const steps = Math.max(48, Math.floor(140 * Math.max(progress, 0.1)));
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      pts.push(curvePointAt((progress * i) / steps, w, h));
    }
    return pts;
  }

  function progressFromMult(mult) {
    // Reach across the board as multiplier rises (Spribe feel)
    const logP = Math.log(Math.max(mult, 1.001)) / Math.log(8);
    const easeP = 1 - 1 / Math.pow(mult, 0.9);
    return Math.min(0.985, Math.max(0.025, logP * 0.7 + easeP * 0.3));
  }

  function drawFlight() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    drawCityBackground(w, h);

    const { sx, sy } = flightPads(w, h);
    const progress = state.progress;
    const flying =
      progress > 0.001 &&
      (state.phase === "flying" || state.phase === "crashed");

    if (flying) {
      const coords = buildCurve(progress, w, h);
      const last = coords[coords.length - 1];
      const crashed = state.phase === "crashed";

      // Red wave fill under the curve
      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      for (let i = 1; i < coords.length; i += 1) {
        ctx.lineTo(coords[i].x, coords[i].y);
      }
      ctx.lineTo(last.x, h);
      ctx.lineTo(coords[0].x, h);
      ctx.closePath();

      const fill = ctx.createLinearGradient(0, Math.min(last.y, h * 0.3), 0, h);
      fill.addColorStop(0, crashed ? "rgba(155,34,34,0.2)" : "rgba(255,59,59,0.22)");
      fill.addColorStop(0.4, crashed ? "rgba(150,25,25,0.38)" : "rgba(232,55,55,0.4)");
      fill.addColorStop(1, "rgba(110,12,22,0.58)");
      ctx.fillStyle = fill;
      ctx.fill();

      // Smooth crest stroke
      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      for (let i = 1; i < coords.length; i += 1) {
        ctx.lineTo(coords[i].x, coords[i].y);
      }
      ctx.strokeStyle = crashed ? "#9b2222" : "#ff3b3b";
      ctx.lineWidth = 4.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.shadowColor = crashed ? "rgba(155,34,34,0.5)" : "rgba(255,59,59,0.7)";
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.shadowBlur = 0;

      drawPlane(last.x, last.y, planeAngleAt(progress, w, h), crashed);
    } else if (state.phase === "waiting") {
      // Preview of the Spribe arc
      const hint = buildCurve(0.58, w, h);
      ctx.beginPath();
      ctx.moveTo(hint[0].x, hint[0].y);
      for (let i = 1; i < hint.length; i += 1) {
        ctx.lineTo(hint[i].x, hint[i].y);
      }
      ctx.strokeStyle = "rgba(255,59,59,0.32)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 9]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(255,59,59,0.9)";
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function planeAngleAt(progress, w, h) {
    const a = curvePointAt(Math.max(0, progress - 0.035), w, h);
    const b = curvePointAt(progress, w, h);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const blended = PLANE_MIN_CLIMB * 0.65 + angle * 0.35;
    return Math.max(PLANE_MAX_CLIMB, Math.min(PLANE_MIN_CLIMB, blended));
  }

  function drawPlane(x, y, angle, crashed) {
    const aspect =
      planeImg.naturalWidth > 0
        ? planeImg.naturalHeight / planeImg.naturalWidth
        : 0.35;
    const w = 128;
    const h = w * aspect;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(crashed ? 0.08 : angle);
    if (crashed) ctx.globalAlpha = 0.88;

    if (planeImg.complete && planeImg.naturalWidth > 0) {
      ctx.drawImage(planeImg, -w * 0.34, -h * 0.55, w, h);
    } else {
      ctx.fillStyle = "#e11d2e";
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(-16, -10);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-16, 10);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function setMultiplierView() {
    multiplierEl.textContent = formatX(state.multiplier);
    multiplierEl.classList.toggle("is-crash", state.phase === "crashed");
  }

  async function waitPhase() {
    state.phase = "waiting";
    state.multiplier = 1;
    state.points = [];
    state.progress = 0;
    state.roundId += 1;
    spawnBots();
    resetPanelsAfterRound();
    updatePanelButtons();
    renderFeed();
    setMultiplierView();
    flightStatus.textContent = "Waiting for next round";
    waitBarWrap.hidden = false;

    const start = performance.now();
    await new Promise((resolve) => {
      const tick = (now) => {
        const t = Math.min(1, (now - start) / WAIT_MS);
        waitBar.style.width = `${t * 100}%`;
        drawFlight();
        if (t < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });

    waitBarWrap.hidden = true;
    waitBar.style.width = "0%";
  }

  async function flyPhase() {
    state.phase = "flying";
    state.crashAt = await getCrashPoint();
    state.points = [];
    state.progress = 0.02;
    activateQueuedBets();
    // Real players only — demo/fake stakes ignored by house + crash control
    const stake = isRealPlayer() ? activePlayerStake() : 0;
    if (stake > 0) {
      fetch("/api/crash/wager", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: stake, ...crashTrackMeta() }),
      }).catch(() => {});
    }
    updatePanelButtons();
    flightStatus.textContent = "";
    setMultiplierView();

    const start = performance.now();
    let lastFeedAt = 0;

    await new Promise((resolve) => {
      const tick = (now) => {
        const elapsed = (now - start) / 1000;
        state.multiplier = Math.pow(Math.E, 0.06 * elapsed);

        if (state.multiplier >= state.crashAt) {
          state.multiplier = state.crashAt;
          state.progress = progressFromMult(state.multiplier);
          resolve();
          return;
        }

        state.progress = progressFromMult(state.multiplier);

        state.bots.forEach((bot) => {
          if (!bot.willCash || bot.cashedAt != null) return;
          if (state.multiplier >= bot.target && bot.target < state.crashAt) {
            bot.cashedAt = state.multiplier;
          }
        });

        state.panels.forEach((panel) => {
          if (
            panel.status === "active" &&
            panel.autoCashout &&
            state.multiplier >= panel.autoAt
          ) {
            cashOut(panel.id);
          }
        });

        setMultiplierView();
        updatePanelButtons();
        if (now - lastFeedAt > 220) {
          renderFeed();
          lastFeedAt = now;
        }
        drawFlight();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  async function crashPhase() {
    state.phase = "crashed";
    flightStatus.textContent = "Flew away!";
    setMultiplierView();
    settleLostBets();
    window.AviatorAdmin?.recordRound(state.crashAt);
    state.history.unshift(Number(state.crashAt.toFixed(2)));
    if (state.history.length > 40) state.history.pop();
    renderHistory();
    updatePanelButtons();
    renderFeed();
    drawFlight();

    // keep crashed panels briefly then clear for next wait
    await sleep(1800);
    state.panels.forEach((panel) => {
      if (panel.status === "cashed" || panel.status === "lost") {
        panel.status = panel._nextRound ? "queued" : "idle";
      }
    });
  }

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async function gameLoop() {
    while (true) {
      await waitPhase();
      await flyPhase();
      await crashPhase();
    }
  }

  function bindUI() {
    document.querySelectorAll(".bet-panel").forEach((el) => {
      const id = Number(el.dataset.panel);

      el.querySelector("[data-action]").addEventListener("click", () => placeOrAct(id));

      el.querySelectorAll("[data-delta]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const input = el.querySelector("[data-stake]");
          const next = Math.max(1, (Number(input.value) || 1) + Number(btn.dataset.delta));
          input.value = next;
        });
      });

      el.querySelectorAll("[data-quick]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const input = el.querySelector("[data-stake]");
          input.value = Math.max(1, (Number(input.value) || 0) + Number(btn.dataset.quick));
        });
      });

      el.querySelectorAll("[data-mode]").forEach((tab) => {
        tab.addEventListener("click", () => {
          el.querySelectorAll("[data-mode]").forEach((t) => t.classList.remove("is-active"));
          tab.classList.add("is-active");
          const auto = el.querySelector("[data-auto-row]");
          auto.hidden = tab.dataset.mode !== "auto";
        });
      });
    });

    document.querySelectorAll("[data-feed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-feed]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        state.feedMode = btn.dataset.feed;
        renderFeed();
      });
    });

    const influencePop = document.getElementById("influenceBonusPop");
    const influenceCta = document.getElementById("influenceBonusCta");
    const influenceLater = document.getElementById("influenceBonusLater");
    const influenceClose = document.getElementById("influenceBonusClose");

    influenceClose?.addEventListener("click", closeInfluencePop);
    influenceLater?.addEventListener("click", closeInfluencePop);
    influencePop?.addEventListener("click", (e) => {
      if (e.target === influencePop) closeInfluencePop();
    });
    influenceCta?.addEventListener("click", () => {
      closeInfluencePop();
      if (influenceAction === "deposit") openDepositSheet();
      else {
        const firstBet = document.querySelector('.bet-panel [data-action="bet"]');
        firstBet?.scrollIntoView?.({ block: "center", behavior: "smooth" });
      }
    });

    const depositSheet = document.getElementById("depositSheet");
    const depositAmount = document.getElementById("depositAmount");
    const depositPhone = document.getElementById("depositPhone");
    const depositError = document.getElementById("depositError");
    const depositStatus = document.getElementById("depositStatus");
    const depositSubmitBtn = document.getElementById("depositSubmitBtn");
    let depositBusy = false;

    function setDepositStatus(text, kind) {
      if (!depositStatus) return;
      depositStatus.textContent = text || "";
      depositStatus.classList.toggle("is-wait", kind === "wait");
      depositStatus.classList.toggle("is-ok", kind === "ok");
    }

    function openDepositSheet() {
      if (!window.AviatorCustomer?.isLoggedIn?.()) {
        showCustomerGate();
        return;
      }
      const curLabel = document.getElementById("depositCurrencyLabel");
      if (curLabel) curLabel.textContent = currencyCode();
      if (depositError) depositError.textContent = "";
      setDepositStatus("");
      if (depositAmount) {
        depositAmount.value = "100";
        depositAmount.focus();
        depositAmount.select();
      }
      if (depositPhone) {
        depositPhone.value = state.playerPhone || "";
      }
      if (depositSubmitBtn) depositSubmitBtn.disabled = false;
      if (!depositSheet) return;
      depositSheet.hidden = false;
      depositSheet.setAttribute("aria-hidden", "false");
    }

    function closeDepositSheet() {
      if (!depositSheet) return;
      depositSheet.hidden = true;
      depositSheet.setAttribute("aria-hidden", "true");
    }

    document.getElementById("depositBtn")?.addEventListener("click", openDepositSheet);
    document.getElementById("depositClose")?.addEventListener("click", closeDepositSheet);
    depositSheet?.addEventListener("click", (e) => {
      if (e.target === depositSheet) closeDepositSheet();
    });

    document.getElementById("depositQuick")?.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("[data-dep-quick]");
      if (!btn || !depositAmount) return;
      depositAmount.value = btn.getAttribute("data-dep-quick");
      depositAmount.focus();
    });

    document.getElementById("depositForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (depositBusy) return;

      const amt = Number(depositAmount?.value);
      const phone = depositPhone?.value || state.playerPhone || "";
      if (!Number.isFinite(amt) || amt <= 0) {
        if (depositError) depositError.textContent = "Enter a valid amount";
        return;
      }
      if (!phone.trim()) {
        if (depositError) depositError.textContent = "Enter your M-Pesa number";
        return;
      }

      if (depositError) depositError.textContent = "";
      depositBusy = true;
      if (depositSubmitBtn) {
        depositSubmitBtn.disabled = true;
        depositSubmitBtn.textContent = "Sending STK…";
      }
      setDepositStatus("Sending M-Pesa prompt…", "wait");

      try {
        const started = await startPayheroDeposit(amt, phone);
        if (!started?.ok) {
          if (depositError) {
            depositError.textContent = started?.error || "Payment failed to start";
          }
          setDepositStatus("");
          return;
        }

        const trackRef = started.external_reference || started.reference;
        const balanceBefore = Number(state.balance) || 0;
        const depositedBefore =
          Number(window.AviatorCustomer?.current?.()?.totalDeposited) || 0;
        setDepositStatus(
          "Check your phone and enter your M-Pesa PIN…",
          "wait"
        );
        if (depositSubmitBtn) depositSubmitBtn.textContent = "Waiting for payment…";
        flightStatus.textContent = "M-Pesa prompt sent — enter PIN on your phone";

        const done = await pollPayheroUntilDone(trackRef, {
          expectAmount: amt,
          baselineBalance: balanceBefore,
          baselineDeposited: depositedBefore,
          onTick: (data) => {
            const st = String(data?.status || "").toUpperCase();
            if (st === "QUEUED" || st === "PENDING") {
              setDepositStatus(
                "Waiting for M-Pesa PIN / confirmation…",
                "wait"
              );
            } else if (data?.credited || st === "SUCCESS") {
              setDepositStatus("Payment confirmed — updating balance…", "wait");
            }
          },
        });

        const paidStatus = String(done?.status || "").toUpperCase();
        const paidOk =
          done?.ok &&
          (paidStatus === "SUCCESS" ||
            paidStatus === "COMPLETED" ||
            paidStatus === "COMPLETE" ||
            done?.credited);
        // Never treat QUEUED as paid — but accept SUCCESS even if credit payload was already consumed
        if (!paidOk) {
          if (depositError) {
            depositError.textContent =
              done?.error ||
              (paidStatus === "QUEUED" || paidStatus === "PENDING"
                ? "Payment still pending — enter M-Pesa PIN, then try again"
                : "Payment not completed");
          }
          setDepositStatus("");
          flightStatus.textContent = "Deposit cancelled or failed";
          // Still refresh wallet in case callback already credited
          await syncWalletFromServer(state.playerPhone, { retries: 3 });
          return;
        }

        const creditKey =
          done.external_reference || done.reference || trackRef;
        let creditAmt = Number(
          done.credit?.amount || done.amount || amt
        );
        if (!Number.isFinite(creditAmt) || creditAmt <= 0) creditAmt = amt;

        // Always pull latest server wallet after confirmed payment
        const creditPhone =
          done.credit?.phone || state.playerPhone || phone;
        let account =
          done.credit?.account ||
          (await syncWalletFromServer(creditPhone || state.playerPhone, {
            retries: 5,
          }));

        if (!account && done.credit?.account) {
          account = done.credit.account;
          applyServerWallet(account);
        }

        if (account) {
          window.AviatorAdmin?.recordDeposit?.(creditAmt);
        } else if (Number.isFinite(creditAmt) && creditAmt > 0) {
          // Last resort: local mirror only when server account fetch failed
          depositFunds(creditAmt, { silent: true });
        } else {
          if (depositError) {
            depositError.textContent =
              "Payment received — refresh if balance is delayed";
          }
          setDepositStatus("Paid — syncing wallet…", "wait");
          await syncWalletFromServer(state.playerPhone, { retries: 3 });
          return;
        }

        creditedPayheroRefs.add(creditKey);
        setDepositStatus(`Paid — ${money(creditAmt)} added`, "ok");
        flightStatus.textContent = `Deposit successful: ${money(creditAmt)}`;
        // One more sync so UI matches DB after credit
        await syncWalletFromServer(state.playerPhone, { retries: 2 });
        closeDepositSheet();
        const bonusAmt =
          Number(done?.credit?.depositBonus?.amount) ||
          Number(done?.depositBonus?.amount) ||
          0;
        showDepositInfluence({ depositAmt: creditAmt, bonusAmt });
      } catch {
        if (depositError) depositError.textContent = "Network error — try again";
        setDepositStatus("");
      } finally {
        depositBusy = false;
        if (depositSubmitBtn) {
          depositSubmitBtn.disabled = false;
          depositSubmitBtn.textContent = "Pay with M-Pesa";
        }
      }
    });

    const withdrawSheet = document.getElementById("withdrawSheet");
    const withdrawAmount = document.getElementById("withdrawAmount");
    const withdrawError = document.getElementById("withdrawError");
    const withdrawMethod = document.getElementById("withdrawMethod");
    const withdrawDetails = document.getElementById("withdrawDetails");

    function openWithdrawSheet() {
      if (!window.AviatorCustomer?.isLoggedIn?.()) {
        showCustomerGate();
        return;
      }
      const curLabel = document.getElementById("withdrawCurrencyLabel");
      const hint = document.getElementById("withdrawBalanceHint");
      if (curLabel) curLabel.textContent = currencyCode();
      if (hint) {
        hint.textContent = `Available balance: ${money(state.balance)}`;
      }
      if (withdrawError) withdrawError.textContent = "";
      if (withdrawAmount) {
        withdrawAmount.value = "100";
        withdrawAmount.focus();
        withdrawAmount.select();
      }
      if (withdrawDetails && !withdrawDetails.value) {
        withdrawDetails.value = state.playerPhone || "";
      }
      if (!withdrawSheet) return;
      withdrawSheet.hidden = false;
      withdrawSheet.setAttribute("aria-hidden", "false");
    }

    function closeWithdrawSheet() {
      if (!withdrawSheet) return;
      withdrawSheet.hidden = true;
      withdrawSheet.setAttribute("aria-hidden", "true");
    }

    document.getElementById("withdrawBtn")?.addEventListener("click", openWithdrawSheet);
    document.getElementById("withdrawClose")?.addEventListener("click", closeWithdrawSheet);
    withdrawSheet?.addEventListener("click", (e) => {
      if (e.target === withdrawSheet) closeWithdrawSheet();
    });

    document.getElementById("withdrawQuick")?.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("[data-wd-quick]");
      if (!btn || !withdrawAmount) return;
      withdrawAmount.value = btn.getAttribute("data-wd-quick");
      withdrawAmount.focus();
    });

    document.getElementById("withdrawForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const amt = Number(withdrawAmount?.value);
      const method = withdrawMethod?.value || "M-Pesa";
      const details = String(withdrawDetails?.value || "").trim();
      if (withdrawError) withdrawError.textContent = "Submitting…";
      const result = await submitWithdraw(amt, method, details);
      if (!result.ok) {
        if (withdrawError) withdrawError.textContent = result.error;
        return;
      }
      if (withdrawError) withdrawError.textContent = "";
      closeWithdrawSheet();
    });

    window.addEventListener("aviator-withdraw-rejected", (e) => {
      const req = e.detail;
      const amt = Number(req?.amount) || 0;
      if (amt > 0) {
        state.balance += amt;
        setBalance();
        flightStatus.textContent = `Withdraw rejected — refunded ${money(amt)}`;
      }
      if (req?.id) {
        window.AviatorCustomer?.updateWithdraw?.(customerKey(), req.id, "rejected");
        renderAccountSheet();
      }
    });

    window.addEventListener("aviator-withdraw-updated", (e) => {
      const req = e.detail;
      if (req?.id && req?.status === "paid") {
        window.AviatorCustomer?.updateWithdraw?.(customerKey(), req.id, "paid");
        renderAccountSheet();
        flightStatus.textContent = `Withdraw paid: ${money(req.amount)}`;
      }
    });

    document.getElementById("playerChip")?.addEventListener("click", openAccountSheet);
    document.getElementById("accountClose")?.addEventListener("click", closeAccountSheet);
    accountSheet?.addEventListener("click", (e) => {
      if (e.target === accountSheet) closeAccountSheet();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const wd = document.getElementById("withdrawSheet");
      if (wd && !wd.hidden) {
        wd.hidden = true;
        wd.setAttribute("aria-hidden", "true");
        return;
      }
      const dep = document.getElementById("depositSheet");
      if (dep && !dep.hidden) {
        dep.hidden = true;
        dep.setAttribute("aria-hidden", "true");
        return;
      }
      if (accountSheet && !accountSheet.hidden) closeAccountSheet();
    });

    /** @type {Set<string>} */
    const appliedBonusIds = new Set();
    let statusClearTimer = null;

    function flashStatus(text) {
      flightStatus.textContent = text;
      if (statusClearTimer) clearTimeout(statusClearTimer);
      statusClearTimer = setTimeout(() => {
        if (flightStatus.textContent === text) flightStatus.textContent = "";
      }, 3500);
    }

    // Bonus only when admin credits THIS session — no background balance polling
    window.addEventListener("aviator-bonus-added", (e) => {
      const bonus = e.detail;
      const bonusId = String(bonus?.id || "");
      if (bonusId && appliedBonusIds.has(bonusId)) return;
      if (bonusId) appliedBonusIds.add(bonusId);

      const amt = Number(bonus?.amount) || 0;
      const target = String(bonus?.player || "").replace(/\D/g, "");
      const me = String(state.playerPhone || "").replace(/\D/g, "");
      const meDisp = String(state.playerName || "")
        .toLowerCase()
        .replace(/\s/g, "");
      const targetRaw = String(bonus?.player || "")
        .toLowerCase()
        .replace(/\s/g, "");
      const match =
        (me && target && (target === me || target.endsWith(me) || me.endsWith(target))) ||
        (targetRaw && targetRaw === meDisp);
      if (!(amt > 0 && match)) return;

      if (bonus?.account && Number(bonus.account.balance) >= 0) {
        applyServerWallet(bonus.account);
      } else {
        state.balance += amt;
        setBalance();
      }
      flashStatus(`Bonus credited: ${money(amt)}`);
    });

    document.getElementById("customerPin")?.addEventListener("input", (e) => {
      const el = e.target;
      const next = String(el.value || "").replace(/\D/g, "").slice(0, 6);
      if (el.value !== next) el.value = next;
    });
    // Keep PIN in view on mobile without the card leaping when the keyboard opens
    document.getElementById("customerPin")?.addEventListener("focus", () => {
      const card = document.querySelector(".customer-gate__card");
      card?.classList.add("is-pin-focus");
      setTimeout(() => {
        document.getElementById("customerPinField")?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
      }, 280);
    });
    document.getElementById("customerPin")?.addEventListener("blur", () => {
      document.querySelector(".customer-gate__card")?.classList.remove("is-pin-focus");
    });

    const usernameField = document.getElementById("customerUsernameField");
    const usernameInput = document.getElementById("customerUsername");
    const recoveryField = document.getElementById("customerRecoveryField");
    const recoveryInput = document.getElementById("customerRecovery");
    const otpBlock = document.getElementById("customerOtpBlock");
    const otpInput = document.getElementById("customerOtp");
    const otpHint = document.getElementById("customerOtpHint");
    const sendOtpBtn = document.getElementById("customerSendOtpBtn");
    const pinLabel = document.getElementById("customerPinLabel");
    const gateSub = document.getElementById("customerGateSub");
    const forgotBtn = document.getElementById("customerForgotBtn");
    const tabLogin = document.getElementById("customerTabLogin");
    const tabRegister = document.getElementById("customerTabRegister");
    /** @type {"login" | "register" | "recover"} */
    let authMode = "register";
    let otpBusy = false;

    function setAuthMode(mode, { forceClear = false } = {}) {
      const next = mode === "register" || mode === "recover" ? mode : "login";
      const modeChanged = next !== authMode;
      authMode = next;
      const isRegister = authMode === "register";
      const isRecover = authMode === "recover";
      const needsOtp = isRegister || isRecover;
      const shouldClear = forceClear || modeChanged;

      if (tabLogin) {
        tabLogin.classList.toggle("is-active", authMode === "login");
        tabLogin.setAttribute("aria-selected", authMode === "login" ? "true" : "false");
      }
      if (tabRegister) {
        tabRegister.classList.toggle("is-active", isRegister || isRecover);
        tabRegister.setAttribute(
          "aria-selected",
          isRegister || isRecover ? "true" : "false"
        );
        tabRegister.textContent = isRecover ? "Reset PIN" : "Create account";
      }

      if (usernameField) usernameField.hidden = !isRegister;
      if (usernameInput) {
        usernameInput.required = isRegister;
        if (shouldClear && !isRegister) usernameInput.value = "";
      }
      // Recovery is optional — keep hidden on create for a simpler form
      if (recoveryField) recoveryField.hidden = true;
      if (recoveryInput) {
        recoveryInput.required = false;
        if (shouldClear && !isRegister) recoveryInput.value = "";
      }
      // Referral stays hidden on create — still applied from ?ref= / session if present
      const referralField = document.getElementById("customerReferralField");
      const referralInput = document.getElementById("customerReferral");
      if (referralField) referralField.hidden = true;
      if (referralInput && isRegister) {
        try {
          const stored = sessionStorage.getItem("aviator_ref") || "";
          if (stored && !referralInput.value) referralInput.value = stored;
        } catch {
          /* ignore */
        }
      }
      if (otpBlock) otpBlock.hidden = !needsOtp;
      if (otpInput) {
        otpInput.required = needsOtp;
        if (shouldClear) otpInput.value = "";
      }
      if (otpHint && shouldClear) otpHint.textContent = "";
      if (pinLabel) {
        pinLabel.textContent = isRecover ? "New PIN" : "PIN";
      }
      const pinInput = document.getElementById("customerPin");
      if (pinInput) {
        pinInput.placeholder = isRecover ? "New 4–6 digit PIN" : "4–6 digits";
        // Never use one-time-code on PIN — that makes mobile keyboards/SMS autofill jump
        pinInput.autocomplete = isRegister || isRecover ? "new-password" : "current-password";
        if (shouldClear) pinInput.value = "";
      }
      if (gateSub) {
        gateSub.textContent = isRegister
          ? "Phone, username, PIN, then SMS code"
          : isRecover
            ? "Enter phone, new PIN, then SMS code"
            : "Enter your phone and PIN to play";
      }

      const regBtn = document.getElementById("customerRegisterBtn");
      if (regBtn) {
        regBtn.hidden = true;
        regBtn.textContent =
          authMode === "login" ? "Create account" : "Back to log in";
      }
      const submitBtn = document.getElementById("customerSubmitBtn");
      if (submitBtn) {
        submitBtn.textContent = isRegister
          ? "Create account"
          : isRecover
            ? "Reset PIN"
            : "Log in";
        submitBtn.disabled = false;
      }
      if (forgotBtn) forgotBtn.hidden = authMode !== "login";

      if (shouldClear) {
        const err = document.getElementById("customerLoginError");
        if (err) err.textContent = "";
      }

      // Only steal focus when the user actually changed tabs
      if (modeChanged && (isRegister || isRecover)) {
        document.getElementById("customerPhone")?.focus();
      }
    }

    tabLogin?.addEventListener("click", () => setAuthMode("login"));
    tabRegister?.addEventListener("click", () => {
      setAuthMode("register");
    });

    // Default: Create account first (yellow)
    setAuthMode("register", { forceClear: true });

    async function confirmSmsOtp(phone, purpose) {
      const code = otpInput?.value || "";
      if (!window.AviatorSmsOtp?.verifyCode) {
        return { ok: false, error: "SMS verification unavailable" };
      }
      const verified = await window.AviatorSmsOtp.verifyCode(phone, code, purpose);
      if (!verified?.ok || !verified.ticket) {
        return { ok: false, error: verified?.error || "Invalid SMS code" };
      }
      const consumed = await fetch("/api/otp/consume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket: verified.ticket,
          phone,
          purpose,
        }),
      }).then((r) => r.json()).catch(() => null);
      if (!consumed?.ok) {
        return {
          ok: false,
          error: consumed?.error || "SMS verification failed",
        };
      }
      return { ok: true };
    }

    sendOtpBtn?.addEventListener("click", async () => {
      const err = document.getElementById("customerLoginError");
      if (authMode !== "register" && authMode !== "recover") return;
      if (otpBusy) return;
      const phone = document.getElementById("customerPhone")?.value || "";
      if (!phone.trim()) {
        if (err) err.textContent = "Enter your phone number first";
        return;
      }
      otpBusy = true;
      sendOtpBtn.disabled = true;
      sendOtpBtn.textContent = "Sending…";
      if (err) err.textContent = "";
      if (otpHint) otpHint.textContent = "";
      try {
        const res = await window.AviatorSmsOtp?.sendCode?.(phone, authMode);
        if (!res?.ok) {
          if (err) err.textContent = res?.error || "Could not send SMS";
          return;
        }
        if (otpHint) {
          otpHint.textContent = res.sent
            ? "Code sent — check your SMS"
            : res.message || "Check your phone for the code";
        }
        otpInput?.focus();
      } catch {
        if (err) err.textContent = "Could not reach SMS service";
      } finally {
        otpBusy = false;
        sendOtpBtn.disabled = false;
        sendOtpBtn.textContent = "Send SMS code";
      }
    });

    otpInput?.addEventListener("input", (e) => {
      e.target.value = String(e.target.value || "").replace(/\D/g, "").slice(0, 6);
    });

    document.getElementById("customerLoginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = document.getElementById("customerPhone")?.value || "";
      const pin = document.getElementById("customerPin")?.value || "";
      const username = usernameInput?.value || "";
      const recovery = recoveryInput?.value || "";
      const err = document.getElementById("customerLoginError");
      const submitBtn = document.getElementById("customerSubmitBtn");
      const submittedMode = authMode;

      if (submitBtn) submitBtn.disabled = true;
      if (err) err.textContent = "";

      try {
        let res;
        if (submittedMode === "register" || submittedMode === "recover") {
          const sms = await confirmSmsOtp(phone, submittedMode);
          if (!sms.ok) {
            if (err) err.textContent = sms.error || "SMS confirmation required";
            return;
          }
        }

        if (submitBtn) {
          submitBtn.textContent =
            submittedMode === "register"
              ? "Creating…"
              : submittedMode === "recover"
                ? "Resetting…"
                : "Logging in…";
        }

        if (submittedMode === "register") {
          const referral =
            document.getElementById("customerReferral")?.value ||
            sessionStorage.getItem("aviator_ref") ||
            "";
          res = await window.AviatorCustomer?.register?.(
            phone,
            pin,
            username,
            recovery,
            referral
          );
        } else if (submittedMode === "recover") {
          res = await window.AviatorCustomer?.resetPin?.(phone, pin);
        } else {
          res = await window.AviatorCustomer?.login?.(phone, pin);
        }

        if (!res?.ok) {
          if (err) {
            err.textContent =
              res?.error ||
              (submittedMode === "register"
                ? "Could not create account"
                : submittedMode === "recover"
                  ? "Could not reset PIN"
                  : "Login failed");
          }
          return;
        }
        setAuthMode("login");
        enterAsCustomer(res.account);
        if (submittedMode === "recover") {
          flightStatus.textContent = `PIN reset — logged in as ${state.playerName}`;
        } else if (submittedMode === "register") {
          flightStatus.textContent = `Welcome, ${state.playerName}`;
        } else {
          flightStatus.textContent = `Welcome back, ${state.playerName}`;
        }
      } catch {
        if (err) err.textContent = "Something went wrong — try again";
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent =
            authMode === "register"
              ? "Create account"
              : authMode === "recover"
                ? "Reset PIN"
                : "Log in";
        }
      }
    });

    document.getElementById("customerRegisterBtn")?.addEventListener("click", () => {
      setAuthMode(authMode === "login" ? "register" : "login");
    });

    forgotBtn?.addEventListener("click", () => {
      setAuthMode("recover");
    });

    function flashAccountMsg(msgEl, text, ok) {
      if (!msgEl) return;
      msgEl.textContent = text;
      msgEl.dataset.sticky = "1";
      msgEl.classList.toggle("is-ok", !!ok);
      msgEl.classList.toggle("is-error", !ok);
      if (ok) {
        setTimeout(() => {
          if (msgEl.dataset.sticky === "1") {
            msgEl.textContent = "";
            delete msgEl.dataset.sticky;
          }
        }, 2000);
      }
    }

    document.getElementById("accountUsernameSave")?.addEventListener("click", () => {
      const input = document.getElementById("accountUsername");
      const msg = document.getElementById("accountUsernameMsg");
      const res = window.AviatorCustomer?.setUsername?.(
        customerKey(),
        input?.value || ""
      );
      if (!res?.ok) {
        flashAccountMsg(msg, res?.error || "Could not save username", false);
        return;
      }
      applyAccount(res.account);
      flashAccountMsg(msg, "Username saved", true);
      flightStatus.textContent = `Playing as ${state.playerName}`;
    });

    document.getElementById("accountRecoverySave")?.addEventListener("click", () => {
      const input = document.getElementById("accountRecovery");
      const msg = document.getElementById("accountRecoveryMsg");
      const res = window.AviatorCustomer?.setRecovery?.(
        customerKey(),
        input?.value || ""
      );
      if (!res?.ok) {
        flashAccountMsg(msg, res?.error || "Could not save recovery word", false);
        return;
      }
      if (input) input.value = "";
      applyAccount(res.account);
      flashAccountMsg(msg, "Recovery word saved", true);
    });

    document.getElementById("logoutBtn")?.addEventListener("click", () => {
      persistBalance();
      window.AviatorCustomer?.logout?.();
      state.myBetsLog = [];
      closeAccountSheet();
      const dep = document.getElementById("depositSheet");
      if (dep) {
        dep.hidden = true;
        dep.setAttribute("aria-hidden", "true");
      }
      const wd = document.getElementById("withdrawSheet");
      if (wd) {
        wd.hidden = true;
        wd.setAttribute("aria-hidden", "true");
      }
      setAuthMode("login");
      showCustomerGate();
      flightStatus.textContent = "Log in to play";
    });

    window.addEventListener("resize", () => {
      resizeCanvas();
      drawFlight();
    });
  }

  async function submitWithdraw(amount, method, details) {
    const rl = window.AviatorRateLimit?.check?.(`withdraw:${customerKey()}`, {
      limit: 5,
      windowMs: 60_000,
    });
    if (rl && !rl.ok) {
      flightStatus.textContent = rl.error;
      return { ok: false, error: rl.error };
    }

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return { ok: false, error: "Enter a valid amount" };
    }
    if (amt > state.balance) {
      return { ok: false, error: "Not enough balance" };
    }
    if (!String(details || "").trim()) {
      return { ok: false, error: "Enter phone / account number" };
    }
    if (!state.playerPhone) {
      return { ok: false, error: "Log in to withdraw" };
    }

    const payoutMethod = method || "M-Pesa";
    const payoutDetails = String(details).trim();

    try {
      const res = await fetch("/api/accounts/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: state.playerPhone,
          amount: amt,
          method: payoutMethod,
          details: payoutDetails,
        }),
      });
      const data = await res.json();
      if (!data?.ok) {
        const err = data?.error || "Withdraw request failed";
        flightStatus.textContent = err;
        return { ok: false, error: err };
      }

      window.AviatorRateLimit?.hit?.(`withdraw:${customerKey()}`, {
        limit: 5,
        windowMs: 60_000,
      });

      if (data.account) {
        applyServerWallet(data.account);
      } else {
        state.balance = Math.max(0, state.balance - amt);
        state.serverBalanceBase = state.balance;
        window.AviatorCustomer?.recordWithdraw?.(customerKey(), {
          amount: amt,
          method: payoutMethod,
          details: payoutDetails,
          adminId: data.request?.id,
          status: "pending",
        });
        setBalance();
      }
      renderAccountSheet();
      flightStatus.textContent = `Withdraw requested: ${money(amt)} (pending admin)`;
      return { ok: true };
    } catch {
      flightStatus.textContent = "Network error — withdraw not saved";
      return { ok: false, error: "Network error" };
    }
  }

  async function boot() {
    // Cached / confirmed OFF — skip loader and stay on no-access
    if (window.__aviatorSiteOff) {
      const siteClosed = document.getElementById("siteClosed");
      const frame = document.getElementById("siteClosedFrame");
      if (frame && frame.dataset.loaded !== "1") {
        frame.src = `/no-access/?domain=${encodeURIComponent(location.hostname || "aviatorpro.co.ke")}`;
        frame.dataset.loaded = "1";
      }
      if (siteClosed) {
        siteClosed.hidden = false;
        siteClosed.setAttribute("aria-hidden", "false");
      }
      document.body.classList.add("site-is-closed");
      document.body.classList.remove("is-loading");
      if (loader) loader.remove();
      if (app) app.hidden = true;
      setInterval(() => {
        window.AviatorAdmin?.pullRemoteSettings?.()?.then((s) => {
          if (s?.siteEnabled !== false) location.reload();
        });
      }, 4000);
      return;
    }

    const assets = [
      "assets/loading-valley.jpg",
      "assets/loading-plane.jpg",
      "assets/aviatorpro-game-background.jpg",
      "assets/plane.png",
      "assets/city-bg.jpg",
    ];

    let progress = 0;
    const start = performance.now();
    const duration = 2200;

    const preload = Promise.all(
      assets.map(
        (src) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = resolve;
            img.onerror = resolve;
            img.src = src;
          })
      )
    );

    await Promise.all([
      preload,
      new Promise((resolve) => {
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration);
          progress = Math.max(progress, t * 100);
          loaderFill.style.width = `${progress}%`;
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      }),
    ]);

    loaderFill.style.width = "100%";
    await sleep(200);

    loader.classList.add("is-done");
    document.body.classList.remove("is-loading");
    app.hidden = false;

    await sleep(500);
    loader.remove();

    // Capture agent referral from URL once (?ref=CODE)
    try {
      const ref = new URLSearchParams(location.search).get("ref");
      if (ref && /^[A-Za-z0-9]{4,12}$/.test(ref.trim())) {
        sessionStorage.setItem("aviator_ref", ref.trim().toUpperCase());
        const refInput = document.getElementById("customerReferral");
        if (refInput) refInput.value = ref.trim().toUpperCase();
      }
    } catch {
      /* ignore */
    }

    bindUI();
    resizeCanvas();
    refreshCurrencyLabel();
    renderHistory();
    updatePanelButtons();
    drawFlight();
    // Site switch → show imported /no-access/ Chrome error page when OFF
    function applySiteAvailability(settings) {
      const siteClosed = document.getElementById("siteClosed");
      const frame = document.getElementById("siteClosedFrame");
      const adminModeNow = isAdminMode();
      const agentModeNow =
        new URLSearchParams(location.search).has("agent") ||
        (location.pathname.replace(/\/+$/, "") || "/") === "/agent";
      const enabled =
        settings?.siteEnabled != null
          ? !!settings.siteEnabled
          : window.AviatorAdmin?.get?.()?.siteEnabled !== false;
      try {
        sessionStorage.setItem("aviator_site_enabled", enabled ? "1" : "0");
      } catch {
        /* ignore */
      }
      const showClosed = !enabled && !adminModeNow && !agentModeNow;
      const wasClosed = document.body.classList.contains("site-is-closed");
      if (siteClosed) {
        siteClosed.hidden = !showClosed;
        siteClosed.setAttribute("aria-hidden", showClosed ? "false" : "true");
      }
      if (showClosed) {
        window.__aviatorSiteOff = true;
        document.documentElement.classList.add("site-off");
        if (frame && frame.dataset.loaded !== "1") {
          frame.src = `/no-access/?domain=${encodeURIComponent(location.hostname || "aviatorpro.co.ke")}`;
          frame.dataset.loaded = "1";
        }
        hideCustomerGate();
        if (accountSheet) {
          accountSheet.hidden = true;
          accountSheet.setAttribute("aria-hidden", "true");
        }
        if (app) app.hidden = true;
        document.body.classList.add("site-is-closed");
      } else {
        window.__aviatorSiteOff = false;
        document.documentElement.classList.remove("site-off");
        document.body.classList.remove("site-is-closed");
        // Unload no-access so it never flashes on the next refresh
        if (frame) {
          frame.src = "about:blank";
          delete frame.dataset.loaded;
        }
        if (app && !document.body.classList.contains("is-loading")) app.hidden = false;
        // Only reopen the gate when coming back from site-off — never every poll
        // (that was clearing PIN / stealing focus while people registered)
        if (
          wasClosed &&
          !adminModeNow &&
          !agentModeNow &&
          !window.AviatorCustomer?.current?.()
        ) {
          showCustomerGate({ reset: false, focus: true });
        }
      }
    }

    window.AviatorAdmin?.pullRemoteSettings?.()?.then((s) => applySiteAvailability(s));
    setInterval(() => {
      window.AviatorAdmin?.pullRemoteSettings?.()?.then((s) => applySiteAvailability(s));
    }, 5000);
    window.addEventListener("aviator-site-enabled", (e) => {
      applySiteAvailability({ siteEnabled: e.detail?.siteEnabled });
    });
    // Keep wallet aligned with Postgres across devices
    setInterval(() => {
      refreshWalletFromServer();
    }, 4000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refreshWalletFromServer({ force: true });
      }
    });
    window.addEventListener("focus", () => {
      refreshWalletFromServer({ force: true });
    });
    // Wake Neon DB early (scale-to-zero) so login/deposit aren't cold
    fetch("/api/db/ping", { cache: "no-store" }).catch(() => {});
    gameLoop();

    const existing = window.AviatorCustomer?.current?.();
    const forceLogin =
      new URLSearchParams(location.search).get("login") === "1" ||
      new URLSearchParams(location.search).get("customer") === "1";
    const adminMode = isAdminMode();
    const agentMode =
      new URLSearchParams(location.search).has("agent") ||
      (location.pathname.replace(/\/+$/, "") || "/") === "/agent";

    if (adminMode) {
      // Admin page: don't force customer login gate over the admin unlock
      hideCustomerGate();
      if (existing) applyAccount(existing);
      else {
        setPlayerUI();
        setBalance();
      }
      window.openAviatorAdmin?.();
    } else if (agentMode) {
      hideCustomerGate();
      if (existing) applyAccount(existing);
      else {
        setPlayerUI();
        setBalance();
      }
      window.openAviatorAgent?.();
    } else if (existing && !forceLogin) {
      enterAsCustomer(existing);
    } else {
      if (forceLogin) window.AviatorCustomer?.logout?.();
      showCustomerGate();
      setPlayerUI();
      setBalance();
      window.closeAviatorAdmin?.();
    }

    window.addEventListener("aviator-currency-changed", () => {
      setBalance();
      updatePanelButtons();
      renderFeed();
    });

    function renderCapacity(detail) {
      const d = detail || window.AviatorPresence?.get?.() || {};
      const pill = document.getElementById("onlinePill");
      const label = document.getElementById("onlineLabel");
      const banner = document.getElementById("capacityBanner");
      const online = Number(d.online) || 0;
      if (label) label.textContent = `Online ${online.toLocaleString()}`;
      if (pill) {
        pill.classList.toggle("is-busy", d.status === "busy");
        pill.classList.toggle("is-full", d.status === "full");
        pill.title =
          d.status === "full"
            ? "Server is full — try again shortly"
            : d.status === "busy"
              ? "Lots of players online right now"
              : "Players online now";
      }
      if (banner) {
        const show = d.status === "full";
        banner.hidden = !show;
        if (show) {
          banner.textContent =
            d.message ||
            `Server is at capacity (${capacity} players). Please wait and try again.`;
        }
      }
    }

    window.addEventListener("aviator-capacity", (e) => renderCapacity(e.detail));
    window.AviatorPresence?.start?.();
    renderCapacity();
  }

  boot();
})();
