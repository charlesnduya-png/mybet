(() => {
  const STORE_KEY = "aviatorpro_customers_v2";
  const SESSION_KEY = "aviatorpro_customer_session";
  const DEFAULT_PHONE = "0712345678";
  const DEFAULT_PIN = "1234";
  const DEFAULT_RECOVERY = "aviator";
  /** Demo account only — real accounts start at 0 until they deposit */
  const DEMO_START_BALANCE = 1000;
  const START_BALANCE = 0;
  const MAX_HISTORY = 40;

  function digitsOnly(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function normalizePhone(value) {
    let d = digitsOnly(value);
    if (d.startsWith("254") && d.length >= 12) {
      d = `0${d.slice(3)}`;
    }
    // Kenya local mobiles: 7xxxxxxxx / 1xxxxxxxx → 07… / 01…
    if (d.length === 9 && /^[17]/.test(d)) d = `0${d}`;
    return d;
  }

  /** Demo / practice account — ignored by house profit & crash control */
  function isDemoPhone(phoneRaw) {
    return normalizePhone(phoneRaw) === normalizePhone(DEFAULT_PHONE);
  }

  function formatPhone(phone) {
    const d = normalizePhone(phone);
    if (d.length === 10 && d.startsWith("0")) {
      return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
    }
    return d || String(phone || "").trim();
  }

  function isValidPhone(phone) {
    const d = normalizePhone(phone);
    // Kenya mobiles: 07xxxxxxxx or 01xxxxxxxx
    return /^0[17]\d{8}$/.test(d);
  }

  function isValidPin(pin) {
    return /^\d{4,6}$/.test(String(pin || ""));
  }

  function normalizeUsername(value) {
    return String(value || "")
      .trim()
      .replace(/\s+/g, "_");
  }

  function isValidUsername(name) {
    const n = normalizeUsername(name);
    return /^[A-Za-z][A-Za-z0-9_]{2,15}$/.test(n);
  }

  function normalizeRecovery(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function isValidRecovery(value) {
    const r = normalizeRecovery(value);
    return r.length >= 4 && r.length <= 40;
  }

  function usernameTaken(store, name, exceptPhone) {
    const needle = normalizeUsername(name).toLowerCase();
    if (!needle) return false;
    return Object.values(store.accounts).some((acc) => {
      if (exceptPhone && normalizePhone(acc.phone) === normalizePhone(exceptPhone)) {
        return false;
      }
      const disp = normalizeUsername(acc.display || "").toLowerCase();
      return disp === needle;
    });
  }

  function blankHistory() {
    return {
      deposits: [],
      withdrawals: [],
      bonuses: [],
      totalDeposited: 0,
      totalWithdrawn: 0,
      totalBonused: 0,
      totalWagered: 0,
      totalWon: 0,
      totalProfit: 0,
    };
  }

  function ensureAccount(acc) {
    if (!acc) return acc;
    const hist = blankHistory();
    acc.display = acc.display || formatPhone(acc.phone);
    if (acc.recovery != null) {
      acc.recovery = normalizeRecovery(acc.recovery);
    } else {
      acc.recovery = "";
    }
    acc.deposits = Array.isArray(acc.deposits) ? acc.deposits : hist.deposits;
    acc.withdrawals = Array.isArray(acc.withdrawals)
      ? acc.withdrawals
      : hist.withdrawals;
    acc.bonuses = Array.isArray(acc.bonuses) ? acc.bonuses : hist.bonuses;
    acc.totalDeposited = Number(acc.totalDeposited) || 0;
    acc.totalWithdrawn = Number(acc.totalWithdrawn) || 0;
    acc.totalBonused = Number(acc.totalBonused) || 0;
    acc.totalWagered = Number(acc.totalWagered) || 0;
    acc.totalWon = Number(acc.totalWon) || 0;
    acc.totalProfit = Number(acc.totalProfit) || 0;
    // Recompute profit from tracked wager/won if missing
    if (!Number.isFinite(acc.totalProfit)) {
      acc.totalProfit = acc.totalWon - acc.totalWagered;
    }
    return acc;
  }

  function defaultStore() {
    const key = normalizePhone(DEFAULT_PHONE);
    return {
      accounts: {
        [key]: ensureAccount({
          phone: key,
          display: "DemoPlayer",
          pin: DEFAULT_PIN,
          recovery: DEFAULT_RECOVERY,
          balance: DEMO_START_BALANCE,
          createdAt: new Date().toISOString(),
          ...blankHistory(),
        }),
      },
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultStore();
      const parsed = JSON.parse(raw);
      if (!parsed?.accounts || typeof parsed.accounts !== "object") {
        return defaultStore();
      }
      Object.keys(parsed.accounts).forEach((k) => {
        parsed.accounts[k] = ensureAccount(parsed.accounts[k]);
      });
      const demoKey = normalizePhone(DEFAULT_PHONE);
      if (!parsed.accounts[demoKey]) {
        parsed.accounts[demoKey] = ensureAccount({
          phone: demoKey,
          display: "DemoPlayer",
          pin: DEFAULT_PIN,
          recovery: DEFAULT_RECOVERY,
          balance: DEMO_START_BALANCE,
          createdAt: new Date().toISOString(),
          ...blankHistory(),
        });
      } else if (!parsed.accounts[demoKey].recovery) {
        parsed.accounts[demoKey].recovery = DEFAULT_RECOVERY;
        save(parsed);
      }
      // Real accounts: no free money — balance stays 0 until a real deposit
      let migrated = false;
      Object.entries(parsed.accounts).forEach(([phone, acc]) => {
        if (phone === demoKey) return;
        if ((Number(acc.totalDeposited) || 0) > 0) return;
        if ((Number(acc.balance) || 0) === 0) return;
        acc.balance = 0;
        migrated = true;
      });
      if (migrated) save(parsed);
      return parsed;
    } catch {
      return defaultStore();
    }
  }

  function save(store) {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  }

  function findAcc(store, phoneOrName) {
    const key = normalizePhone(phoneOrName);
    if (key && store.accounts[key]) return { key, acc: store.accounts[key] };
    const needle = normalizeUsername(phoneOrName).toLowerCase();
    const entry = Object.entries(store.accounts).find(([, a]) => {
      const disp = normalizeUsername(a.display || "").toLowerCase();
      return (needle && disp === needle) || a.phone === String(phoneOrName || "").replace(/\D/g, "");
    });
    return entry ? { key: entry[0], acc: entry[1] } : null;
  }

  function accountPayload(acc) {
    ensureAccount(acc);
    return {
      name: acc.display || formatPhone(acc.phone),
      phone: acc.phone,
      balance: Number(acc.balance) || 0,
      hasRecovery: !!acc.recovery,
      totalDeposited: acc.totalDeposited,
      totalWithdrawn: acc.totalWithdrawn,
      totalBonused: acc.totalBonused,
      totalWagered: acc.totalWagered,
      totalWon: acc.totalWon,
      totalProfit: acc.totalProfit,
      deposits: acc.deposits.slice(0, MAX_HISTORY),
      withdrawals: acc.withdrawals.slice(0, MAX_HISTORY),
      bonuses: (acc.bonuses || []).slice(0, MAX_HISTORY),
    };
  }

  function readSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const phone = normalizePhone(JSON.parse(raw)?.phone);
      if (!phone) return null;
      const store = load();
      return store.accounts[phone] ? { phone } : null;
    } catch {
      return null;
    }
  }

  /**
   * MyBet-connected direct access: when the game is opened from MyBet
   * (?direct=1), an existing account is entered automatically — no login,
   * no sign-up form. Uses the MyBet player (localStorage "mybet_player")
   * when present, otherwise the demo account.
   */
  function directMyBetSession() {
    try {
      const params = new URLSearchParams(location.search);
      if (params.get("direct") !== "1") return null;
      let phone = DEFAULT_PHONE;
      try {
        const player = JSON.parse(localStorage.getItem("mybet_player") || "null");
        if (player?.phone) phone = player.phone;
      } catch {}
      const key = normalizePhone(phone);
      const store = load();
      if (!store.accounts[key]) return null;
      setSession(key);
      return { phone: key };
    } catch {
      return null;
    }
  }

  function getSession() {
    return readSession() || directMyBetSession();
  }

  function setSession(phone) {
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ phone: normalizePhone(phone) })
    );
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function saveVerifiedAccount(remote, pin, extra = {}) {
    const phone = normalizePhone(remote.phone || extra.phone);
    if (!phone) return null;
    const store = load();
    const existing = store.accounts[phone];
    store.accounts[phone] = ensureAccount({
      phone,
      display: remote.name || existing?.display || phone,
      pin: String(pin || existing?.pin || ""),
      recovery:
        extra.recovery != null
          ? normalizeRecovery(extra.recovery)
          : existing?.recovery || "",
      balance: Number(remote.balance) || 0,
      deposits: remote.deposits || existing?.deposits || [],
      withdrawals: remote.withdrawals || existing?.withdrawals || [],
      bonuses: remote.bonuses || existing?.bonuses || [],
      totalDeposited: Number(remote.totalDeposited) || 0,
      totalWithdrawn: Number(remote.totalWithdrawn) || 0,
      totalBonused: Number(remote.totalBonused) || 0,
      totalWagered: Number(remote.totalWagered) || existing?.totalWagered || 0,
      totalWon: Number(remote.totalWon) || existing?.totalWon || 0,
      createdAt: remote.createdAt || existing?.createdAt || new Date().toISOString(),
      updatedAt: remote.updatedAt || new Date().toISOString(),
    });
    save(store);
    window.AviatorCache?.del?.(`account:${phone}`);
    setSession(phone);
    return accountPayload(store.accounts[phone]);
  }

  async function login(phoneRaw, pinRaw) {
    const phone = normalizePhone(phoneRaw);
    const pin = String(pinRaw || "").trim();
    if (!phone || !pin) {
      return { ok: false, error: "Enter phone number and PIN" };
    }
    if (!isValidPhone(phone)) {
      return { ok: false, error: "Enter a valid phone number" };
    }
    if (!isValidPin(pin)) {
      return { ok: false, error: "PIN must be 4–6 digits" };
    }

    const rl = window.AviatorRateLimit?.check?.(`login:${phone}`, {
      limit: 8,
      windowMs: 60_000,
    });
    if (rl && !rl.ok) return { ok: false, error: rl.error };

    // Wake DB, then authenticate against shared Postgres (works on any device)
    fetch("/api/db/ping", { cache: "no-store" }).catch(() => {});

    try {
      const res = await fetchJsonWithRetry(
        "/api/accounts/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, pin }),
        },
        4
      );
      const data = await res?.json?.().catch(() => null);

      if (data?.ok && data.account) {
        const payload = saveVerifiedAccount(data.account, pin);
        return { ok: true, account: payload };
      }

      if (res && res.status === 400 && data && !data.ok) {
        window.AviatorRateLimit?.hit?.(`login:${phone}`, {
          limit: 8,
          windowMs: 60_000,
        });
        return {
          ok: false,
          error: data.error || "Wrong phone number or PIN",
        };
      }
    } catch {
      /* fall through to local */
    }

    // Offline / server down: allow local login for this browser only
    const store = load();
    const acc = store.accounts[phone];
    if (acc && String(acc.pin) === pin) {
      window.AviatorCache?.del?.(`account:${phone}`);
      setSession(acc.phone);
      const payload = accountPayload(acc);
      // Do NOT push local balance — it may be stale vs other devices / DB
      syncAccountToServer({
        phone: payload.phone,
        name: payload.name,
        pin,
        recovery: acc.recovery,
        totalWagered: payload.totalWagered,
        totalWon: payload.totalWon,
        totalDeposited: payload.totalDeposited,
        totalWithdrawn: payload.totalWithdrawn,
        totalBonused: payload.totalBonused,
      });
      return { ok: true, account: payload, offline: true };
    }

    window.AviatorRateLimit?.hit?.(`login:${phone}`, {
      limit: 8,
      windowMs: 60_000,
    });
    return { ok: false, error: "Wrong phone number or PIN" };
  }

  async function register(phoneRaw, pinRaw, usernameRaw, recoveryRaw, referredByRaw) {
    const phone = normalizePhone(phoneRaw);
    const pin = String(pinRaw || "").trim();
    const username = normalizeUsername(usernameRaw);
    const recovery = normalizeRecovery(recoveryRaw);
    const referredBy = String(referredByRaw || "").trim().toUpperCase();

    const rl = window.AviatorRateLimit?.check?.("register", {
      limit: 5,
      windowMs: 60_000,
    });
    if (rl && !rl.ok) return { ok: false, error: rl.error };

    if (!isValidPhone(phone)) {
      return { ok: false, error: "Enter a valid phone number" };
    }
    if (!isValidPin(pin)) {
      return { ok: false, error: "PIN must be 4–6 digits" };
    }
    if (!username) {
      return { ok: false, error: "Choose a username" };
    }
    if (!isValidUsername(username)) {
      return {
        ok: false,
        error: "Username: 3–16 chars, start with a letter (A–Z, 0–9, _)",
      };
    }
    // Recovery is optional on signup — can be set later in account settings
    if (recovery && !isValidRecovery(recovery)) {
      return {
        ok: false,
        error: "Recovery word must be 4–40 characters",
      };
    }

    const store = load();
    if (store.accounts[phone]) {
      return {
        ok: false,
        error: "This number already has an account — log in instead",
      };
    }
    if (usernameTaken(store, username)) {
      return { ok: false, error: "That username is taken" };
    }

    window.AviatorRateLimit?.hit?.("register", { limit: 5, windowMs: 60_000 });
    fetch("/api/db/ping", { cache: "no-store" }).catch(() => {});

    try {
      const res = await fetchJsonWithRetry(
        "/api/accounts/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone,
            pin,
            username,
            recovery,
            referredBy: referredBy || undefined,
          }),
        },
        4
      );
      const data = await res?.json?.().catch(() => null);

      if (data?.ok && data.account) {
        const payload = saveVerifiedAccount(data.account, pin, { recovery });
        try {
          sessionStorage.removeItem("aviator_ref");
        } catch {
          /* ignore */
        }
        return { ok: true, account: payload };
      }

      if (data?.error) {
        const already =
          /already/i.test(String(data.error)) ||
          /taken/i.test(String(data.error));
        return {
          ok: false,
          error: already
            ? "This number already has an account — log in with your PIN"
            : data.error,
        };
      }
    } catch {
      /* fall back to local create if server unreachable */
    }

    // Offline fallback
    store.accounts[phone] = ensureAccount({
      phone,
      display: username,
      pin,
      recovery,
      balance: 0,
      createdAt: new Date().toISOString(),
      ...blankHistory(),
    });
    save(store);
    setSession(phone);
    const payload = accountPayload(store.accounts[phone]);
    syncAccountToServer({ ...payload, pin, recovery });
    return { ok: true, account: payload, offline: true };
  }

  async function syncAccountToServer(account) {
    if (!account?.phone) return null;
    try {
      const res = await fetch("/api/accounts/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account }),
      });
      return await res.json();
    } catch {
      return null;
    }
  }

  /** Push balance + wager/win totals to Postgres so admin customers stay accurate */
  function syncActivityToServer(phoneOrName) {
    const store = load();
    const found = findAcc(store, phoneOrName);
    if (!found) return;
    const acc = found.acc;
    syncAccountToServer({
      phone: acc.phone,
      name: acc.display,
      balance: acc.balance,
      pin: acc.pin,
      recovery: acc.recovery,
      totalWagered: acc.totalWagered,
      totalWon: acc.totalWon,
      totalDeposited: acc.totalDeposited,
      totalWithdrawn: acc.totalWithdrawn,
      totalBonused: acc.totalBonused,
      deposits: acc.deposits,
      withdrawals: acc.withdrawals,
    });
  }

  async function pullAccountFromServer(phoneRaw) {
    const phone = normalizePhone(phoneRaw);
    if (!phone) return null;
    try {
      const res = await fetch(
        `/api/accounts/me?phone=${encodeURIComponent(phone)}`
      );
      if (!res.ok) return null;
      const data = await res.json();
      return data?.ok ? data.account : null;
    } catch {
      return null;
    }
  }

  function mergeRemoteAccount(phoneRaw, remote) {
    if (!remote) return null;
    const store = load();
    const phone = normalizePhone(phoneRaw || remote.phone);
    const local = store.accounts[phone] || ensureAccount({
      phone,
      display: remote.name || phone,
      pin: "",
      recovery: "",
      balance: 0,
      createdAt: remote.createdAt || new Date().toISOString(),
      ...blankHistory(),
    });
    // Used only after deposit/bonus — set exact server wallet, never auto-poll
    if (remote.balance != null && Number.isFinite(Number(remote.balance))) {
      local.balance = Math.max(0, Number(remote.balance) || 0);
    }
    if (Number(remote.totalDeposited) > Number(local.totalDeposited || 0)) {
      local.totalDeposited = Number(remote.totalDeposited) || 0;
    }
    if (Number(remote.totalBonused) > Number(local.totalBonused || 0)) {
      local.totalBonused = Number(remote.totalBonused) || 0;
    }
    if (Array.isArray(remote.deposits) && remote.deposits.length) {
      local.deposits = remote.deposits;
    }
    if (Array.isArray(remote.bonuses)) {
      local.bonuses = remote.bonuses;
    }
    if (Array.isArray(remote.withdrawals)) {
      local.withdrawals = remote.withdrawals;
    }
    if (Number(remote.totalWithdrawn) > Number(local.totalWithdrawn || 0)) {
      local.totalWithdrawn = Number(remote.totalWithdrawn) || 0;
    }
    if (Number(remote.totalWagered) > Number(local.totalWagered || 0)) {
      local.totalWagered = Number(remote.totalWagered) || 0;
    }
    if (Number(remote.totalWon) > Number(local.totalWon || 0)) {
      local.totalWon = Number(remote.totalWon) || 0;
    }
    if (remote.name) local.display = remote.name;
    local.updatedAt = remote.updatedAt || new Date().toISOString();
    store.accounts[phone] = ensureAccount(local);
    save(store);
    window.AviatorCache?.del?.(`account:${phone}`);
    return accountPayload(store.accounts[phone]);
  }

  async function fetchJsonWithRetry(url, opts = {}, tries = 3) {
    let lastErr = null;
    for (let i = 0; i < tries; i++) {
      try {
        const res = await fetch(url, { ...opts, cache: "no-store" });
        if (res.status === 429) {
          const wait = Number(res.headers.get("Retry-After") || 2) * 1000;
          await new Promise((r) => setTimeout(r, Math.min(8000, wait)));
          continue;
        }
        // 503 often means DB still waking — retry
        if (res.status >= 500 && i < tries - 1) {
          await new Promise((r) => setTimeout(r, 600 * (i + 1)));
          continue;
        }
        return res;
      } catch (err) {
        lastErr = err;
        if (i < tries - 1) {
          await new Promise((r) => setTimeout(r, 600 * (i + 1)));
        }
      }
    }
    if (lastErr) throw lastErr;
    return null;
  }

  async function fetchAdminOverview(topN = 50) {
    try {
      const key = window.AviatorAdmin?.DEFAULT_PASS || "Babyblaq555@";
      const res = await fetchJsonWithRetry(
        `/api/accounts?key=${encodeURIComponent(key)}`,
        { headers: { "X-Admin-Key": key } }
      );
      if (!res?.ok) {
        console.warn("[accounts] admin overview failed", res?.status);
        return null;
      }
      const data = await res.json();
      if (!data?.ok) return null;
      // Keep a local mirror of remote accounts (without PINs)
      const store = load();
      (data.accounts || []).forEach((remote) => {
        const phone = normalizePhone(remote.phone);
        if (!phone) return;
        const existing = store.accounts[phone];
        store.accounts[phone] = ensureAccount({
          phone,
          display: remote.name || existing?.display || phone,
          pin: existing?.pin || "",
          recovery: existing?.recovery || "",
          balance: Number(remote.balance) || 0,
          deposits: remote.deposits || existing?.deposits || [],
          withdrawals: remote.withdrawals || existing?.withdrawals || [],
          bonuses: remote.bonuses || existing?.bonuses || [],
          totalDeposited: Number(remote.totalDeposited) || 0,
          totalWithdrawn: Number(remote.totalWithdrawn) || 0,
          totalBonused: Number(remote.totalBonused) || 0,
          totalWagered: Number(remote.totalWagered) || existing?.totalWagered || 0,
          totalWon: Number(remote.totalWon) || existing?.totalWon || 0,
          createdAt: remote.createdAt || existing?.createdAt || new Date().toISOString(),
        });
      });
      save(store);
      return {
        count: data.count,
        totalBalance: data.totalBalance,
        totalDeposited: data.totalDeposited,
        totalWithdrawn: data.totalWithdrawn,
        totalBonused: data.totalBonused || 0,
        recentBonuses: data.recentBonuses || [],
        withdrawals: data.withdrawals || [],
        pendingWithdrawals: data.pendingWithdrawals || [],
        withdrawalsPaid: data.withdrawalsPaid || 0,
        storage: data.storage,
        accounts: data.accounts || [],
        topByBalance: data.topByBalance || [],
        topByProfit: data.topByProfit || [],
        topByWagered: data.topByWagered || [],
      };
    } catch {
      return null;
    }
  }

  async function resetPin(phoneRaw, newPinRaw) {
    const phone = normalizePhone(phoneRaw);
    const newPin = String(newPinRaw || "").trim();

    const rl = window.AviatorRateLimit?.check?.(`recover:${phone || "unknown"}`, {
      limit: 5,
      windowMs: 60_000,
    });
    if (rl && !rl.ok) return { ok: false, error: rl.error };

    if (!isValidPhone(phone)) {
      return { ok: false, error: "Enter a valid phone number" };
    }
    if (!isValidPin(newPin)) {
      return { ok: false, error: "New PIN must be 4–6 digits" };
    }

    fetch("/api/db/ping", { cache: "no-store" }).catch(() => {});

    // Load account from server if missing locally (SMS already verified)
    let store = load();
    let acc = store.accounts[phone];
    if (!acc) {
      const remote = await pullAccountFromServer(phone);
      if (remote) {
        saveVerifiedAccount(remote, newPin);
        store = load();
        acc = store.accounts[phone];
      }
    }
    if (!acc) {
      window.AviatorRateLimit?.hit?.(`recover:${phone}`, {
        limit: 5,
        windowMs: 60_000,
      });
      return { ok: false, error: "No account found for that number" };
    }

    ensureAccount(acc);
    acc.pin = newPin;
    save(store);
    window.AviatorCache?.del?.(`account:${phone}`);

    // Persist new PIN on server so login works everywhere
    try {
      await fetchJsonWithRetry(
        "/api/accounts/sync",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            account: {
              phone,
              pin: newPin,
              name: acc.display,
              recovery: acc.recovery,
            },
          }),
        },
        3
      );
    } catch {
      /* local pin still updated */
    }

    setSession(phone);
    return { ok: true, account: accountPayload(acc) };
  }

  function setRecovery(phoneOrName, recoveryRaw) {
    const recovery = normalizeRecovery(recoveryRaw);
    if (!isValidRecovery(recovery)) {
      return {
        ok: false,
        error: "Recovery word must be 4–40 characters",
      };
    }
    const store = load();
    const found = findAcc(store, phoneOrName);
    if (!found) return { ok: false, error: "Account not found" };
    found.acc.recovery = recovery;
    save(store);
    window.AviatorCache?.del?.(`account:${found.key}`);
    return { ok: true, account: accountPayload(found.acc) };
  }

  function setUsername(phoneOrName, usernameRaw) {
    const username = normalizeUsername(usernameRaw);
    if (!username) {
      return { ok: false, error: "Enter a username" };
    }
    if (!isValidUsername(username)) {
      return {
        ok: false,
        error: "Username: 3–16 chars, start with a letter (A–Z, 0–9, _)",
      };
    }

    const store = load();
    const found = findAcc(store, phoneOrName);
    if (!found) return { ok: false, error: "Account not found" };

    if (usernameTaken(store, username, found.acc.phone)) {
      return { ok: false, error: "That username is taken" };
    }

    found.acc.display = username;
    save(store);
    window.AviatorCache?.del?.(`account:${found.key}`);
    return { ok: true, account: accountPayload(found.acc) };
  }

  function getAccount(phoneOrName) {
    const store = load();
    const found = findAcc(store, phoneOrName);
    return found ? accountPayload(found.acc) : null;
  }

  function current() {
    const session = getSession();
    if (!session) return null;
    const cacheKey = `account:${session.phone}`;
    const cached = window.AviatorCache?.get?.(cacheKey);
    if (cached) return cached;
    const acc = getAccount(session.phone);
    if (acc) window.AviatorCache?.set?.(cacheKey, acc, 2000);
    return acc;
  }

  function saveBalance(phoneOrName, balance) {
    const store = load();
    const found = findAcc(store, phoneOrName);
    if (!found) return false;
    found.acc.balance = Math.max(0, Number(balance) || 0);
    save(store);
    return true;
  }

  function mutate(phoneOrName, fn) {
    const store = load();
    const found = findAcc(store, phoneOrName);
    if (!found) return { ok: false };
    ensureAccount(found.acc);
    const result = fn(found.acc) || {};
    save(store);
    window.AviatorCache?.del?.(`account:${found.key}`);
    return { ok: true, account: accountPayload(found.acc), ...result };
  }

  function recordDeposit(phoneOrName, amount) {
    const amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return { ok: false };
    return mutate(phoneOrName, (acc) => {
      const row = {
        id: `dep_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        amount: amt,
        at: new Date().toISOString(),
      };
      acc.deposits.unshift(row);
      if (acc.deposits.length > MAX_HISTORY) acc.deposits.length = MAX_HISTORY;
      acc.totalDeposited += amt;
    });
  }

  function recordWithdraw(phoneOrName, { amount, method, details, adminId, status }) {
    const amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return { ok: false };
    return mutate(phoneOrName, (acc) => {
      const row = {
        id: adminId || `wd_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        amount: amt,
        method: method || "M-Pesa",
        details: details || "",
        status: status || "pending",
        at: new Date().toISOString(),
      };
      acc.withdrawals.unshift(row);
      if (acc.withdrawals.length > MAX_HISTORY) {
        acc.withdrawals.length = MAX_HISTORY;
      }
      if (row.status === "paid") acc.totalWithdrawn += amt;
    });
  }

  function updateWithdraw(phoneOrName, adminId, status) {
    return mutate(phoneOrName, (acc) => {
      const row = acc.withdrawals.find(
        (w) => w.id === adminId || String(w.id) === String(adminId)
      );
      if (!row) return;
      const prev = row.status;
      row.status = status;
      row.updatedAt = new Date().toISOString();
      if (status === "paid" && prev !== "paid") {
        acc.totalWithdrawn += Number(row.amount) || 0;
      }
    });
  }

  function recordWager(phoneOrName, stake) {
    const amt = Math.max(0, Number(stake) || 0);
    if (amt <= 0) return { ok: false };
    const result = mutate(phoneOrName, (acc) => {
      acc.totalWagered += amt;
      acc.totalProfit = acc.totalWon - acc.totalWagered;
    });
    if (result.ok) syncActivityToServer(phoneOrName);
    return result;
  }

  function recordWin(phoneOrName, payout) {
    const amt = Math.max(0, Number(payout) || 0);
    if (amt <= 0) return { ok: false };
    const result = mutate(phoneOrName, (acc) => {
      acc.totalWon += amt;
      acc.totalProfit = acc.totalWon - acc.totalWagered;
    });
    if (result.ok) syncActivityToServer(phoneOrName);
    return result;
  }

  function logout() {
    const session = getSession();
    clearSession();
    return session;
  }

  function listAccounts() {
    const store = load();
    return Object.values(store.accounts)
      .map((acc) => accountPayload(ensureAccount(acc)))
      .sort((a, b) => (b.balance || 0) - (a.balance || 0));
  }

  function getAdminOverview(topN = 10) {
    const accounts = listAccounts();
    const totalBalance = accounts.reduce((s, a) => s + (Number(a.balance) || 0), 0);
    const totalDeposited = accounts.reduce(
      (s, a) => s + (Number(a.totalDeposited) || 0),
      0
    );
    const totalWithdrawn = accounts.reduce(
      (s, a) => s + (Number(a.totalWithdrawn) || 0),
      0
    );
    const totalProfit = accounts.reduce(
      (s, a) => s + (Number(a.totalProfit) || 0),
      0
    );
    const totalWagered = accounts.reduce(
      (s, a) => s + (Number(a.totalWagered) || 0),
      0
    );

    const byBalance = [...accounts]
      .sort((a, b) => (b.balance || 0) - (a.balance || 0))
      .slice(0, topN);
    const byProfit = [...accounts]
      .sort((a, b) => (b.totalProfit || 0) - (a.totalProfit || 0))
      .slice(0, topN);
    const byWagered = [...accounts]
      .sort((a, b) => (b.totalWagered || 0) - (a.totalWagered || 0))
      .slice(0, topN);

    return {
      count: accounts.length,
      totalBalance,
      totalDeposited,
      totalWithdrawn,
      totalProfit,
      totalWagered,
      accounts,
      topByBalance: byBalance,
      topByProfit: byProfit,
      topByWagered: byWagered,
    };
  }

  window.AviatorCustomer = {
    DEFAULT_PHONE,
    DEFAULT_PIN,
    DEFAULT_RECOVERY,
    DEFAULT_USER: DEFAULT_PHONE,
    DEFAULT_PASS: DEFAULT_PIN,
    login,
    register,
    resetPin,
    setUsername,
    setRecovery,
    logout,
    current,
    getAccount,
    listAccounts,
    getAdminOverview,
    fetchAdminOverview,
    syncAccountToServer,
    syncActivityToServer,
    pullAccountFromServer,
    mergeRemoteAccount,
    saveBalance,
    recordDeposit,
    recordWithdraw,
    updateWithdraw,
    recordWager,
    recordWin,
    formatPhone,
    isValidUsername,
    isDemoPhone,
    isLoggedIn: () => !!getSession(),
  };
})();
