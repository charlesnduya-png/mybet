(() => {
  const STORAGE_KEY = "aviatorpro_admin_v2";
  const DEFAULT_PASS = "Babyblaq555@";

  const CURRENCIES = {
    KES: { code: "KES", symbol: "KSh", name: "Kenyan Shilling" },
    USD: { code: "USD", symbol: "$", name: "US Dollar" },
    EUR: { code: "EUR", symbol: "€", name: "Euro" },
    GBP: { code: "GBP", symbol: "£", name: "British Pound" },
    UGX: { code: "UGX", symbol: "USh", name: "Ugandan Shilling" },
    TZS: { code: "TZS", symbol: "TSh", name: "Tanzanian Shilling" },
    NGN: { code: "NGN", symbol: "₦", name: "Nigerian Naira" },
  };

  const defaultAdmin = () => ({
    password: DEFAULT_PASS,
    currency: "KES",
    crashMode: "target", // random | force | target | claim
    forceCrashAt: 2.0,
    profitTarget: 500,
    dailyProfitTarget: 500,
    targetEnabled: true,
    siteEnabled: true,
    houseEdge: 0.03,
    claimPercent: 10, // house keeps this % of total stakes
    liveStake: 0, // current round player stake (updated by game)
    stats: {
      deposits: 0,
      wagered: 0,
      paidOut: 0,
      rounds: 0,
      playerWins: 0,
      playerLosses: 0,
      grossProfitTaken: 0, // sum of player losses (house take)
      grossPayoutCost: 0,
      withdrawalsPaid: 0,
      withdrawalsPending: 0,
      bonusesGiven: 0,
    },
    ledger: [],
    profitHistory: [], // { at, profit, wagered, paidOut }
    withdrawals: [], // { id, player, amount, method, details, status, createdAt, paidAt }
    bonuses: [], // { id, player, amount, note, createdAt }
  });

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // migrate v1 if present
        const legacy = localStorage.getItem("aviatorpro_admin_v1");
        if (legacy) {
          const old = JSON.parse(legacy);
          return {
            ...defaultAdmin(),
            ...old,
            stats: { ...defaultAdmin().stats, ...(old.stats || {}) },
            profitHistory: old.profitHistory || [],
          };
        }
        return defaultAdmin();
      }
      const parsed = JSON.parse(raw);
      return {
        ...defaultAdmin(),
        ...parsed,
        stats: { ...defaultAdmin().stats, ...(parsed.stats || {}) },
        withdrawals: Array.isArray(parsed.withdrawals)
          ? parsed.withdrawals
          : [],
        bonuses: Array.isArray(parsed.bonuses) ? parsed.bonuses : [],
      };
    } catch {
      return defaultAdmin();
    }
  }

  function save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  let data = load();
  /** Shared server house stats from /api/crash/settings (authoritative) */
  let serverStats = null;
  // Keep stored admin password in sync with the configured default
  if (data.password !== DEFAULT_PASS) {
    data.password = DEFAULT_PASS;
    save(data);
  }

  function houseProfit() {
    return data.stats.wagered - data.stats.paidOut;
  }

  function marginPct() {
    if (!data.stats.wagered) return 0;
    return (houseProfit() / data.stats.wagered) * 100;
  }

  function pushHistory() {
    data.profitHistory.push({
      at: new Date().toISOString(),
      profit: houseProfit(),
      wagered: data.stats.wagered,
      paidOut: data.stats.paidOut,
      deposits: data.stats.deposits,
    });
    if (data.profitHistory.length > 120) {
      data.profitHistory = data.profitHistory.slice(-120);
    }
  }

  function pushLedger(entry) {
    data.ledger.unshift({
      ...entry,
      at: new Date().toISOString(),
      runningProfit: houseProfit(),
    });
    if (data.ledger.length > 120) data.ledger.length = 120;
    pushHistory();
    save(data);
  }

  function recordDeposit(amount) {
    data.stats.deposits += amount;
    pushLedger({ type: "deposit", amount });
    save(data);
  }

  function recordWager(amount) {
    data.stats.wagered += amount;
    pushLedger({ type: "wager", amount });
    save(data);
  }

  function reverseWager(amount) {
    data.stats.wagered = Math.max(0, data.stats.wagered - amount);
    pushLedger({ type: "cancel", amount });
    save(data);
  }

  function recordPayout(amount) {
    data.stats.paidOut += amount;
    data.stats.playerWins += 1;
    pushLedger({ type: "payout", amount });
    save(data);
  }

  function recordLoss(amount) {
    data.stats.playerLosses += 1;
    data.stats.grossProfitTaken += amount;
    pushLedger({ type: "loss", amount });
    save(data);
  }

  function recordRound(crashAt) {
    data.stats.rounds += 1;
    pushLedger({
      type: "crash",
      amount: crashAt,
      note: `${crashAt.toFixed(2)}x`,
    });
    save(data);
  }

  function randomCrash(edge = data.houseEdge) {
    const r = Math.random();
    if (r < edge) return 1;
    const crash = (1 - edge) / (1 - r);
    return Math.max(1.01, Math.min(crash, 1000));
  }

  function claimRate() {
    return Math.max(0, Math.min(50, Number(data.claimPercent) || 10)) / 100;
  }

  function claimTargetAmount() {
    return data.stats.wagered * claimRate();
  }

  function claimGap() {
    return claimTargetAmount() - houseProfit();
  }

  function crashForClaim(activePlayerStake) {
    const stake = Math.max(0, activePlayerStake || data.liveStake || 0);
    const gap = claimGap();

    // Already holding enough of total stakes → allow normal play
    if (gap <= 0) {
      return randomCrash(Math.max(0.01, data.houseEdge * 0.7));
    }

    // Need to claim more: crash early while money is at risk
    if (stake > 0) {
      // Claim this round's stake toward the % goal
      if (stake >= gap || stake * claimRate() >= gap * 0.25) {
        return 1 + Math.random() * 0.25; // 1.00 – 1.25
      }
      return 1.01 + Math.random() * 0.45;
    }

    return randomCrash(data.houseEdge);
  }

  function crashForTarget(activePlayerStake) {
    const current = houseProfit();
    const target = Number(data.profitTarget) || 0;
    const gap = target - current;
    const stake = Math.max(0, activePlayerStake || data.liveStake || 0);

    // Also respect claim % floor while chasing target
    const needClaim = claimGap() > 0;

    if (gap <= 0 && !needClaim) {
      const soft = randomCrash(Math.max(0.01, data.houseEdge * 0.6));
      return Math.max(1.2, soft);
    }

    if (stake > 0) {
      if (needClaim || stake >= gap * 0.15 || stake >= 20) {
        return 1 + Math.random() * 0.35;
      }
      return 1.01 + Math.random() * 0.6;
    }

    return randomCrash(data.houseEdge);
  }

  function getCrashPoint(activePlayerStake) {
    const stake = Math.max(0, activePlayerStake || data.liveStake || 0);
    data.liveStake = stake;

    if (data.crashMode === "force") {
      return Math.max(1, Number(data.forceCrashAt) || 2);
    }

    if (data.crashMode === "claim") {
      return crashForClaim(stake);
    }

    if (data.crashMode === "target") {
      return crashForTarget(stake);
    }

    // random — still bias toward claim % if behind
    if (data.targetEnabled && claimGap() > 0 && stake > 0 && Math.random() < 0.6) {
      return 1.01 + Math.random() * 0.55;
    }

    if (data.targetEnabled) {
      const current = houseProfit();
      if (current < data.profitTarget && stake > 0 && Math.random() < 0.55) {
        return 1.01 + Math.random() * 0.7;
      }
    }
    return randomCrash();
  }

  function setLiveStake(amount) {
    data.liveStake = Math.max(0, Number(amount) || 0);
  }

  function updateSettings(patch) {
    data = { ...data, ...patch };
    save(data);
    return data;
  }

  function applyRemoteSettings(remote = {}) {
    if (!remote || typeof remote !== "object") return data;
    const patch = {};
    if (remote.crashMode != null) patch.crashMode = remote.crashMode;
    if (remote.forceCrashAt != null) patch.forceCrashAt = Number(remote.forceCrashAt);
    if (remote.claimPercent != null) patch.claimPercent = Number(remote.claimPercent);
    if (remote.profitTarget != null) patch.profitTarget = Number(remote.profitTarget);
    if (remote.dailyProfitTarget != null) {
      patch.dailyProfitTarget = Number(remote.dailyProfitTarget);
    }
    if (remote.targetEnabled != null) patch.targetEnabled = !!remote.targetEnabled;
    if (remote.siteEnabled != null) patch.siteEnabled = !!remote.siteEnabled;
    if (remote.houseEdge != null) patch.houseEdge = Number(remote.houseEdge);
    if (remote.currency != null) patch.currency = remote.currency;
    if (remote.stats || remote.totalWagered != null || remote.houseProfit != null) {
      const wagered =
        remote.stats?.wagered != null
          ? Number(remote.stats.wagered) || 0
          : Number(remote.totalWagered) || 0;
      const paidOut =
        remote.stats?.paidOut != null
          ? Number(remote.stats.paidOut) || 0
          : Number(remote.totalPaidOut) || 0;
      const rounds =
        remote.stats?.rounds != null
          ? Number(remote.stats.rounds) || 0
          : Number(remote.rounds) || 0;
      const dailyWagered =
        remote.dailyWagered != null
          ? Number(remote.dailyWagered) || 0
          : Number(remote.stats?.daily?.wagered) || 0;
      const dailyPaidOut =
        remote.dailyPaidOut != null
          ? Number(remote.dailyPaidOut) || 0
          : Number(remote.stats?.daily?.paidOut) || 0;
      const dailyProfit =
        remote.dailyProfit != null
          ? Number(remote.dailyProfit)
          : dailyWagered - dailyPaidOut;
      const pickPeriod = (prefix, fallbackKey) => {
        const fromRemote = remote.periods?.[fallbackKey];
        return {
          key:
            remote[`${prefix}Key`] ||
            remote[`${prefix}Date`] ||
            fromRemote?.key ||
            "",
          wagered:
            remote[`${prefix}Wagered`] != null
              ? Number(remote[`${prefix}Wagered`]) || 0
              : Number(fromRemote?.wagered) || 0,
          paidOut:
            remote[`${prefix}PaidOut`] != null
              ? Number(remote[`${prefix}PaidOut`]) || 0
              : Number(fromRemote?.paidOut) || 0,
          profit:
            remote[`${prefix}Profit`] != null
              ? Number(remote[`${prefix}Profit`])
              : fromRemote?.profit != null
                ? Number(fromRemote.profit)
                : null,
        };
      };
      const weekly = pickPeriod("weekly", "weekly");
      const monthly = pickPeriod("monthly", "monthly");
      const yearly = pickPeriod("yearly", "yearly");
      if (weekly.profit == null) weekly.profit = weekly.wagered - weekly.paidOut;
      if (monthly.profit == null) monthly.profit = monthly.wagered - monthly.paidOut;
      if (yearly.profit == null) yearly.profit = yearly.wagered - yearly.paidOut;

      serverStats = {
        wagered,
        paidOut,
        rounds,
        houseProfit:
          remote.houseProfit != null ? Number(remote.houseProfit) : wagered - paidOut,
        dailyDate: remote.dailyDate || remote.stats?.daily?.key || remote.stats?.daily?.date || "",
        dailyWagered,
        dailyPaidOut,
        dailyProfit,
        dailyProfitTarget:
          remote.dailyProfitTarget != null
            ? Number(remote.dailyProfitTarget)
            : Number(data.dailyProfitTarget) || 0,
        gapToDailyTarget:
          remote.gapToDailyTarget != null
            ? Number(remote.gapToDailyTarget)
            : null,
        dailyTargetProgress: Number(remote.dailyTargetProgress) || 0,
        weekly,
        monthly,
        yearly,
      };
      data.stats.wagered = wagered;
      data.stats.paidOut = paidOut;
      data.stats.rounds = rounds;
      save(data);
    }
    return updateSettings(patch);
  }

  async function pullRemoteSettings() {
    try {
      const res = await fetch("/api/crash/settings");
      const dataRes = await res.json();
      if (dataRes?.ok && dataRes.settings) {
        applyRemoteSettings(dataRes.settings);
        return dataRes.settings;
      }
    } catch {
      /* ignore */
    }
    return null;
  }

  async function resetServerStats() {
    try {
      const res = await fetch("/api/crash/stats/reset", {
        method: "POST",
        headers: { "X-Admin-Key": DEFAULT_PASS },
      });
      const dataRes = await res.json();
      if (dataRes?.ok && dataRes.settings) {
        applyRemoteSettings(dataRes.settings);
        return dataRes.settings;
      }
    } catch {
      /* ignore */
    }
    return null;
  }

  async function resolveWithdrawRemote(id, action) {
    try {
      const res = await fetch("/api/accounts/withdraw/resolve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": DEFAULT_PASS,
        },
        body: JSON.stringify({ id, action }),
      });
      return await res.json();
    } catch {
      return { ok: false, error: "network_error" };
    }
  }

  async function pushRemoteSettings(patch) {
    try {
      const res = await fetch("/api/crash/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": DEFAULT_PASS,
        },
        body: JSON.stringify(patch),
      });
      const dataRes = await res.json();
      if (dataRes?.ok && dataRes.settings) {
        applyRemoteSettings(dataRes.settings);
        return dataRes.settings;
      }
      return null;
    } catch {
      return null;
    }
  }

  function requestWithdraw({ amount, method, details, player }) {
    const amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return { ok: false, error: "invalid_amount" };

    const id = `wd_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    const row = {
      id,
      player: player || "Player",
      amount: amt,
      method: method || "M-Pesa",
      details: details || "",
      status: "pending",
      createdAt: new Date().toISOString(),
      paidAt: null,
    };
    data.withdrawals.unshift(row);
    data.stats.withdrawalsPending = data.withdrawals.filter(
      (w) => w.status === "pending"
    ).length;
    pushLedger({
      type: "withdraw_request",
      amount: amt,
      note: `${row.method} · ${row.player}`,
    });
    save(data);
    return { ok: true, request: row };
  }

  function markWithdrawPaid(id) {
    const row = data.withdrawals.find((w) => w.id === id);
    if (!row) return { ok: false, error: "not_found" };
    if (row.status === "paid") return { ok: false, error: "already_paid" };
    if (row.status === "rejected") return { ok: false, error: "rejected" };

    row.status = "paid";
    row.paidAt = new Date().toISOString();
    data.stats.withdrawalsPaid += row.amount;
    data.stats.withdrawalsPending = data.withdrawals.filter(
      (w) => w.status === "pending"
    ).length;
    pushLedger({
      type: "withdraw_paid",
      amount: row.amount,
      note: `${row.method} · ${row.player}`,
    });
    save(data);
    return { ok: true, request: row };
  }

  function rejectWithdraw(id) {
    const row = data.withdrawals.find((w) => w.id === id);
    if (!row) return { ok: false, error: "not_found" };
    if (row.status !== "pending") return { ok: false, error: "not_pending" };

    row.status = "rejected";
    row.paidAt = null;
    data.stats.withdrawalsPending = data.withdrawals.filter(
      (w) => w.status === "pending"
    ).length;
    pushLedger({
      type: "withdraw_rejected",
      amount: row.amount,
      note: `${row.method} · ${row.player}`,
    });
    save(data);
    return { ok: true, request: row };
  }

  function addBonus({ player, amount, note }) {
    const amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return { ok: false, error: "invalid_amount" };

    const row = {
      id: `bn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      player: (player || "0712345678").trim() || "0712345678",
      amount: amt,
      note: (note || "Admin bonus").trim(),
      createdAt: new Date().toISOString(),
    };

    data.bonuses.unshift(row);
    if (data.bonuses.length > 100) data.bonuses.length = 100;
    data.stats.bonusesGiven += amt;
    pushLedger({
      type: "bonus",
      amount: amt,
      note: `${row.player} · ${row.note}`,
    });
    save(data);
    return { ok: true, bonus: row };
  }

  function resetStats() {
    data.stats = defaultAdmin().stats;
    data.ledger = [];
    data.profitHistory = [];
    data.withdrawals = [];
    data.bonuses = [];
    serverStats = { wagered: 0, paidOut: 0, rounds: 0, houseProfit: 0 };
    save(data);
    resetServerStats();
  }

  function currencyInfo(code = data.currency) {
    return CURRENCIES[code] || CURRENCIES.KES;
  }

  function formatMoney(n, withCode = false) {
    const info = currencyInfo();
    const value = Number(n || 0);
    const formatted = Math.abs(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const out =
      value < 0 ? `-${info.symbol}${formatted}` : `${info.symbol}${formatted}`;
    return withCode ? `${out} ${info.code}` : out;
  }

  function snapshot() {
    const wagered =
      serverStats?.wagered != null
        ? serverStats.wagered
        : Number(data.stats.wagered) || 0;
    const paidOut =
      serverStats?.paidOut != null
        ? serverStats.paidOut
        : Number(data.stats.paidOut) || 0;
    const rounds =
      serverStats?.rounds != null
        ? serverStats.rounds
        : Number(data.stats.rounds) || 0;
    const profit =
      serverStats?.houseProfit != null
        ? serverStats.houseProfit
        : wagered - paidOut;
    const dailyProfit =
      serverStats?.dailyProfit != null
        ? serverStats.dailyProfit
        : 0;
    const dailyGoal =
      serverStats?.dailyProfitTarget != null
        ? serverStats.dailyProfitTarget
        : Number(data.dailyProfitTarget) || 0;
    const target = Number(data.profitTarget) || 0;
    const claimPct = Math.max(0, Math.min(50, Number(data.claimPercent) || 10));
    const claimTarget =
      (Number(wagered) || 0) * (claimPct / 100);
    const cur = currencyInfo();
    const margin = wagered ? (profit / wagered) * 100 : 0;
    const gapDaily =
      serverStats?.gapToDailyTarget != null
        ? serverStats.gapToDailyTarget
        : dailyGoal - dailyProfit;
    return {
      ...data,
      stats: {
        ...data.stats,
        wagered,
        paidOut,
        rounds,
      },
      currency: cur.code,
      currencySymbol: cur.symbol,
      currencyName: cur.name,
      currencies: CURRENCIES,
      houseProfit: profit,
      dailyProfit,
      dailyWagered: serverStats?.dailyWagered || 0,
      dailyPaidOut: serverStats?.dailyPaidOut || 0,
      dailyDate: serverStats?.dailyDate || "",
      dailyProfitTarget: dailyGoal,
      gapToDailyTarget: gapDaily,
      dailyTargetProgress:
        dailyGoal > 0
          ? Math.max(0, Math.min(100, (dailyProfit / dailyGoal) * 100))
          : Number(serverStats?.dailyTargetProgress) || 0,
      weeklyProfit: serverStats?.weekly?.profit || 0,
      weeklyKey: serverStats?.weekly?.key || "",
      weeklyWagered: serverStats?.weekly?.wagered || 0,
      weeklyPaidOut: serverStats?.weekly?.paidOut || 0,
      monthlyProfit: serverStats?.monthly?.profit || 0,
      monthlyKey: serverStats?.monthly?.key || "",
      monthlyWagered: serverStats?.monthly?.wagered || 0,
      monthlyPaidOut: serverStats?.monthly?.paidOut || 0,
      yearlyProfit: serverStats?.yearly?.profit || 0,
      yearlyKey: serverStats?.yearly?.key || "",
      yearlyWagered: serverStats?.yearly?.wagered || 0,
      yearlyPaidOut: serverStats?.yearly?.paidOut || 0,
      gapToTarget: target - profit,
      claimPercent: claimPct,
      claimTarget,
      claimGap: claimTarget - profit,
      claimProgress:
        claimTarget > 0
          ? Math.max(0, Math.min(100, (profit / claimTarget) * 100))
          : 0,
      liveStake: data.liveStake || 0,
      totalStake: wagered,
      marginPct: margin,
      targetProgress:
        target > 0 ? Math.max(0, Math.min(100, (profit / target) * 100)) : 0,
      winRate:
        data.stats.playerWins + data.stats.playerLosses > 0
          ? (data.stats.playerWins /
              (data.stats.playerWins + data.stats.playerLosses)) *
            100
          : 0,
      pendingWithdrawals: (data.withdrawals || []).filter(
        (w) => w.status === "pending"
      ),
      paidWithdrawals: (data.withdrawals || []).filter((w) => w.status === "paid"),
      fromServer: !!serverStats,
      realPlayersOnly: true,
    };
  }

  window.AviatorAdmin = {
    DEFAULT_PASS,
    CURRENCIES,
    checkPassword: (pw) => String(pw || "").trim() === String(data.password || "").trim(),
    setPassword: (pw) => updateSettings({ password: pw }),
    get: snapshot,
    getCurrency: () => currencyInfo(),
    formatMoney,
    updateSettings,
    applyRemoteSettings,
    pullRemoteSettings,
    pushRemoteSettings,
    resetServerStats,
    resolveWithdrawRemote,
    setLiveStake,
    resetStats,
    recordDeposit,
    recordWager,
    reverseWager,
    recordPayout,
    recordLoss,
    recordRound,
    requestWithdraw,
    markWithdrawPaid,
    rejectWithdraw,
    addBonus,
    getCrashPoint,
    houseProfit,
  };
})();
