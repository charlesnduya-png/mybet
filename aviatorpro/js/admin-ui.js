(() => {
  function $(id) {
    return document.getElementById(id);
  }

  const fab = $("adminFab");
  const root = $("adminRoot");
  const closeBtn = $("adminClose");
  const loginView = $("adminLogin");
  const dashView = $("adminDash");
  const loginForm = $("adminLoginForm");
  const loginError = $("adminLoginError");
  const passInput = $("adminPassword");
  const chart = $("admProfitChart");
  const ctx = chart?.getContext?.("2d");

  if (!root) {
    console.error("Admin UI missing #adminRoot");
    return;
  }

  // Never show Admin on customer game UI — open only via ?admin=1
  if (fab) {
    fab.hidden = true;
    fab.setAttribute("aria-hidden", "true");
  }

  const el = {
    deposits: $("admDeposits"),
    wagered: $("admWagered"),
    paidOut: $("admPaidOut"),
    retained: $("admRetained"),
    profit: $("admProfit"),
    profitHero: $("admProfitHero"),
    margin: $("admMargin"),
    taken: $("admTaken"),
    modeLabel: $("admModeLabel"),
    wins: $("admWins"),
    losses: $("admLosses"),
    rounds: $("admRounds"),
    winRate: $("admWinRate"),
    gap: $("admGap"),
    targetPct: $("admTargetPct"),
    targetGoal: $("admTargetGoal"),
    targetBar: $("admTargetBar"),
    targetFill: $("admTargetFill"),
    dailyProfit: $("admDailyProfit"),
    dailyDate: $("admDailyDate"),
    dailyWagered: $("admDailyWagered"),
    dailyPaid: $("admDailyPaid"),
    dailyGap: $("admDailyGap"),
    dailyTargetPct: $("admDailyTargetPct"),
    dailyTargetGoal: $("admDailyTargetGoal"),
    dailyTargetBar: $("admDailyTargetBar"),
    dailyTargetFill: $("admDailyTargetFill"),
    dailyTarget: $("admDailyProfitTarget"),
    periodDaily: $("admPeriodDaily"),
    periodDailyKey: $("admPeriodDailyKey"),
    periodWeekly: $("admPeriodWeekly"),
    periodWeeklyKey: $("admPeriodWeeklyKey"),
    periodMonthly: $("admPeriodMonthly"),
    periodMonthlyKey: $("admPeriodMonthlyKey"),
    periodYearly: $("admPeriodYearly"),
    periodYearlyKey: $("admPeriodYearlyKey"),
    mode: $("admCrashMode"),
    forceAt: $("admForceCrash"),
    claimPercent: $("admClaimPercent"),
    liveStake: $("admLiveStake"),
    totalStake: $("admTotalStake"),
    claimTarget: $("admClaimTarget"),
    claimProgress: $("admClaimProgress"),
    target: $("admProfitTarget"),
    currency: $("admCurrency"),
    targetEnabled: $("admTargetEnabled"),
    siteEnabled: $("admSiteEnabled"),
    siteSwitchState: $("admSiteSwitchState"),
    edge: $("admHouseEdge"),
    ledger: $("admLedger"),
    bdDeposits: $("admBdDeposits"),
    bdWagered: $("admBdWagered"),
    bdPaid: $("admBdPaid"),
    bdLosses: $("admBdLosses"),
    bdProfit: $("admBdProfit"),
    chartHint: $("admChartHint"),
    withdrawList: $("admWithdrawList"),
    withdrawCount: $("admWithdrawCount"),
    withdrawPending: $("admWithdrawPending"),
    withdrawPaidTotal: $("admWithdrawPaidTotal"),
    bonusPlayer: $("admBonusPlayer"),
    bonusAmount: $("admBonusAmount"),
    bonusNote: $("admBonusNote"),
    bonusList: $("admBonusList"),
    bonusTotal: $("admBonusTotal"),
    bonusMsg: $("admBonusMsg"),
    customerCount: $("admCustomerCount"),
    custTotal: $("admCustTotal"),
    custBalance: $("admCustBalance"),
    custDeposited: $("admCustDeposited"),
    custWithdrawn: $("admCustWithdrawn"),
    customerCards: $("admCustomerCards"),
    customerSearch: $("admCustomerSearch"),
    rankBalance: $("admRankBalance"),
    rankProfit: $("admRankProfit"),
    rankWagered: $("admRankWagered"),
    viewHome: $("adminViewHome"),
    viewCustomers: $("adminViewCustomers"),
    customersList: $("admCustomersList"),
    customerPage: $("admCustomerPage"),
    customerBack: $("admCustomerBack"),
    custPagePhone: $("custPagePhone"),
    custPageMeta: $("custPageMeta"),
    custPageBalance: $("custPageBalance"),
    custPageDeposited: $("custPageDeposited"),
    custPageWithdrawn: $("custPageWithdrawn"),
    custPageProfit: $("custPageProfit"),
    custPageWagered: $("custPageWagered"),
    custPageWon: $("custPageWon"),
    custPageDeposits: $("custPageDeposits"),
    custPageWithdrawals: $("custPageWithdrawals"),
    custPageBonuses: $("custPageBonuses"),
    custBonusAmount: $("custBonusAmount"),
    custBonusNote: $("custBonusNote"),
    custBonusMsg: $("custBonusMsg"),
    custAddBonus: $("custAddBonus"),
    viewAgents: $("adminViewAgents"),
    agentCount: $("admAgentCount"),
    agentTotal: $("admAgentTotal"),
    agentBalance: $("admAgentBalance"),
    agentEarned: $("admAgentEarned"),
    agentCards: $("admAgentCards"),
    agentMsg: $("admAgentMsg"),
  };

  let agentsLoading = false;

  /** True only when this page is framed inside the MyBet admin (same origin). */
  function embeddedInMyBetAdmin() {
    try {
      return (
        window.parent !== window &&
        /\/admin(\.html)?\/?$/.test(window.parent.location.pathname)
      );
    } catch {
      return false;
    }
  }
  let unlocked =
    sessionStorage.getItem("aviator_admin_ok") === "1" ||
    embeddedInMyBetAdmin();
  let refreshTimer = null;
  let customersTimer = null;
  let customerFilter = "";
  let selectedCustomerPhone = "";
  let adminView = "home";
  /** @type {any} */
  let lastServerOverview = null;
  let customersLoading = false;
  let bonusBusy = false;

  function setAdminView(view) {
    if (view === "customers") adminView = "customers";
    else if (view === "agents") adminView = "agents";
    else adminView = "home";
    if (el.viewHome) el.viewHome.hidden = adminView !== "home";
    if (el.viewCustomers) el.viewCustomers.hidden = adminView !== "customers";
    const viewAgents = $("adminViewAgents");
    if (viewAgents) viewAgents.hidden = adminView !== "agents";
    document.querySelectorAll("[data-admin-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-admin-view") === adminView);
    });
    if (adminView === "customers") {
      showCustomersList();
      renderCustomers();
    }
    if (adminView === "agents") {
      renderAgents();
    }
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

  function moneySigned(n) {
    return money(n);
  }

  function modeName(mode) {
    if (mode === "force") return "Force crash";
    if (mode === "target") return "Auto-target";
    if (mode === "claim") return "Claim %";
    return "Random";
  }

  function openAdmin(e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    root.hidden = false;
    root.setAttribute("aria-hidden", "false");
    root.classList.add("is-open");
    document.body.classList.add("admin-open");

    // Keep customer login from covering admin unlock
    const gate = $("customerGate");
    if (gate) {
      gate.hidden = true;
      gate.setAttribute("aria-hidden", "true");
    }

    if (!unlocked) {
      if (loginView) loginView.hidden = false;
      if (dashView) dashView.hidden = true;
      setTimeout(() => passInput?.focus(), 50);
    } else {
      showDash();
    }
  }

  function closeAdmin(e) {
    e?.preventDefault?.();
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    root.classList.remove("is-open");
    document.body.classList.remove("admin-open");
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
    // Leave admin URL so refresh doesn't reopen the panel
    try {
      const url = new URL(location.href);
      if (url.searchParams.has("admin") || url.pathname.replace(/\/+$/, "") === "/admin") {
        url.pathname = "/";
        url.searchParams.delete("admin");
        history.replaceState({}, "", url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  }

  function showDash() {
    if (loginView) loginView.hidden = true;
    if (dashView) dashView.hidden = false;
    setAdminView(adminView || "home");
    syncFormFromData();
    render();
    renderCustomers();
    window.AviatorAdmin?.pullRemoteSettings?.()?.then(() => {
      syncFormFromData();
      render();
    });
    if (refreshTimer) clearInterval(refreshTimer);
    let tick = 0;
    refreshTimer = setInterval(() => {
      render();
      tick += 1;
      // Refresh shared house KPIs from server every ~5s
      if (tick % 5 === 0) {
        window.AviatorAdmin?.pullRemoteSettings?.()?.then(() => render());
      }
    }, 1000);
    if (customersTimer) clearInterval(customersTimer);
    customersTimer = setInterval(() => {
      if (!root.classList.contains("is-open") || bonusBusy) return;
      if (adminView === "customers") renderCustomers();
      if (adminView === "agents") renderAgents();
    }, 12_000);
  }

  function renderWithdrawalsFromServer(overview) {
    if (!overview) return;
    const allWd = overview.withdrawals || [];
    const pending = overview.pendingWithdrawals || allWd.filter((w) => w.status === "pending");
    if (el.withdrawPending) el.withdrawPending.textContent = String(pending.length);
    if (el.withdrawPaidTotal) {
      el.withdrawPaidTotal.textContent = money(overview.withdrawalsPaid || 0);
    }
    if (el.withdrawCount) {
      el.withdrawCount.textContent = `${pending.length} pending`;
    }
    if (!el.withdrawList) return;
    if (!allWd.length) {
      el.withdrawList.innerHTML =
        '<li><div class="wd-main"><span class="wd-meta">No withdraw requests yet</span></div></li>';
      return;
    }
    el.withdrawList.innerHTML = allWd
      .slice(0, 40)
      .map((w) => {
        const when = new Date(w.createdAt || w.at).toLocaleString();
        const actions =
          w.status === "pending"
            ? `<div class="wd-actions">
                <button type="button" class="admin-btn admin-btn--primary" data-wd-pay="${w.id}">Mark paid out</button>
                <button type="button" class="admin-btn admin-btn--danger" data-wd-reject="${w.id}">Reject</button>
              </div>`
            : `<div class="wd-actions"><span class="wd-status ${w.status}">${w.status}</span></div>`;
        return `<li>
          <div class="wd-main">
            <div class="wd-amount">${money(w.amount)}</div>
            <div class="wd-meta">${w.player || w.name || "—"} · ${w.method || "M-Pesa"}${w.details ? ` · ${w.details}` : ""}</div>
            <div class="wd-meta">${when} · <span class="wd-status ${w.status}">${w.status}</span></div>
          </div>
          ${actions}
        </li>`;
      })
      .join("");
  }

  function syncFormFromData() {
    if (!window.AviatorAdmin) return;
    const d = window.AviatorAdmin.get();
    if (el.mode) el.mode.value = d.crashMode;
    if (el.forceAt) el.forceAt.value = d.forceCrashAt;
    if (el.claimPercent) el.claimPercent.value = d.claimPercent ?? 10;
    if (el.target) el.target.value = d.profitTarget;
    if (el.dailyTarget) {
      el.dailyTarget.value = d.dailyProfitTarget ?? 500;
    }
    if (el.currency) el.currency.value = d.currency || "KES";
    if (el.targetEnabled) el.targetEnabled.checked = !!d.targetEnabled;
    if (el.siteEnabled) el.siteEnabled.checked = d.siteEnabled !== false;
    updateSiteSwitchLabel();
    if (el.edge) el.edge.value = Math.round((d.houseEdge || 0.03) * 100);
  }

  function updateSiteSwitchLabel() {
    const on = el.siteEnabled ? el.siteEnabled.checked : true;
    if (el.siteSwitchState) el.siteSwitchState.textContent = on ? "ON" : "OFF";
  }

  function drawProfitChart(history) {
    if (!ctx || !chart) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = chart.clientWidth || 800;
    const cssH = 180;
    chart.width = Math.floor(cssW * dpr);
    chart.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = "#0c0d0f";
    ctx.fillRect(0, 0, cssW, cssH);

    const pts = (history || []).slice(-60);
    if (pts.length < 2) {
      ctx.fillStyle = "#6b6e73";
      ctx.font = "13px Inter, sans-serif";
      ctx.fillText("Profit trail appears as bets settle…", 16, cssH / 2);
      return;
    }

    const values = pts.map((p) => p.profit);
    let min = Math.min(...values, 0);
    let max = Math.max(...values, 1);
    if (min === max) {
      min -= 1;
      max += 1;
    }

    const pad = 16;
    const mapX = (i) => pad + (i / (pts.length - 1)) * (cssW - pad * 2);
    const mapY = (v) => {
      const t = (v - min) / (max - min);
      return cssH - pad - t * (cssH - pad * 2);
    };

    // zero line
    if (min < 0 && max > 0) {
      const y0 = mapY(0);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pad, y0);
      ctx.lineTo(cssW - pad, y0);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // fill
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = mapX(i);
      const y = mapY(p.profit);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    const last = pts[pts.length - 1];
    ctx.lineTo(mapX(pts.length - 1), cssH - pad);
    ctx.lineTo(mapX(0), cssH - pad);
    ctx.closePath();
    const up = last.profit >= 0;
    const fill = ctx.createLinearGradient(0, pad, 0, cssH);
    fill.addColorStop(0, up ? "rgba(61,220,31,0.28)" : "rgba(255,77,92,0.28)");
    fill.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fill;
    ctx.fill();

    // stroke
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = mapX(i);
      const y = mapY(p.profit);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = up ? "#3ddc1f" : "#ff4d5c";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    if (el.chartHint) {
      el.chartHint.textContent = `${pts.length} points · now ${moneySigned(last.profit)}`;
    }
  }

  function render() {
    if (!window.AviatorAdmin) return;
    const d = window.AviatorAdmin.get();
    const profit = d.houseProfit;
    const daily = Number(d.dailyProfit) || 0;
    const up = profit >= 0;
    const dailyUp = daily >= 0;

    if (el.dailyProfit) {
      el.dailyProfit.textContent = moneySigned(daily);
      el.dailyProfit.className = `profit-hero__value ${dailyUp ? "is-up" : "is-down"}`;
    }
    if (el.dailyDate) el.dailyDate.textContent = d.dailyDate || "—";
    if (el.dailyWagered) el.dailyWagered.textContent = money(d.dailyWagered || 0);
    if (el.dailyPaid) el.dailyPaid.textContent = money(d.dailyPaidOut || 0);
    if (el.dailyGap) el.dailyGap.textContent = moneySigned(d.gapToDailyTarget || 0);
    if (el.dailyTargetPct) {
      el.dailyTargetPct.textContent = `${(d.dailyTargetProgress || 0).toFixed(0)}%`;
    }
    if (el.dailyTargetGoal) {
      el.dailyTargetGoal.textContent = money(d.dailyProfitTarget || 0);
    }
    if (el.dailyTargetFill) {
      el.dailyTargetFill.style.width = `${d.dailyTargetProgress || 0}%`;
    }
    if (el.dailyTargetBar) {
      el.dailyTargetBar.classList.toggle("is-over", (d.gapToDailyTarget || 0) < 0);
    }

    const paintPeriod = (valueEl, keyEl, profitVal, keyVal) => {
      const p = Number(profitVal) || 0;
      if (valueEl) {
        valueEl.textContent = moneySigned(p);
        valueEl.className = p >= 0 ? "is-up" : "is-down";
      }
      if (keyEl) keyEl.textContent = keyVal || "—";
    };
    paintPeriod(el.periodDaily, el.periodDailyKey, daily, d.dailyDate);
    paintPeriod(el.periodWeekly, el.periodWeeklyKey, d.weeklyProfit, d.weeklyKey);
    paintPeriod(
      el.periodMonthly,
      el.periodMonthlyKey,
      d.monthlyProfit,
      d.monthlyKey
    );
    paintPeriod(el.periodYearly, el.periodYearlyKey, d.yearlyProfit, d.yearlyKey);

    if (el.profit) {
      el.profit.textContent = moneySigned(profit);
      el.profit.className = up ? "is-up" : "is-down";
    }
    if (el.profitHero) {
      el.profitHero.classList.toggle("is-neg", !dailyUp);
    }
    if (el.margin) el.margin.textContent = `${d.marginPct.toFixed(1)}%`;
    if (el.taken) el.taken.textContent = money(d.stats.grossProfitTaken || 0);
    if (el.modeLabel) el.modeLabel.textContent = modeName(d.crashMode);
    const onlineEl = $("admOnline");
    if (onlineEl) {
      const cap = window.AviatorPresence?.get?.();
      if (cap) {
        onlineEl.textContent = String(cap.online || 0);
      }
    }

    if (el.liveStake) el.liveStake.textContent = money(d.liveStake || 0);
    if (el.totalStake) el.totalStake.textContent = money(d.totalStake || 0);
    if (el.claimTarget) el.claimTarget.textContent = money(d.claimTarget || 0);
    if (el.claimProgress) {
      el.claimProgress.textContent = `${(d.claimProgress || 0).toFixed(0)}% of ${d.claimPercent || 10}% goal`;
    }

    if (el.deposits) el.deposits.textContent = money(d.stats.deposits);
    if (el.wagered) el.wagered.textContent = money(d.stats.wagered);
    if (el.paidOut) el.paidOut.textContent = money(d.stats.paidOut);
    if (el.retained) {
      el.retained.textContent = money(profit);
      el.retained.className = up ? "is-up" : "is-down";
    }
    if (el.wins) el.wins.textContent = String(d.stats.playerWins);
    if (el.losses) el.losses.textContent = String(d.stats.playerLosses);
    if (el.rounds) el.rounds.textContent = String(d.stats.rounds);
    if (el.winRate) el.winRate.textContent = `${d.winRate.toFixed(1)}%`;

    if (el.gap) el.gap.textContent = moneySigned(d.gapToTarget);
    if (el.targetPct) el.targetPct.textContent = `${d.targetProgress.toFixed(0)}%`;
    if (el.targetGoal) el.targetGoal.textContent = money(d.profitTarget);
    if (el.targetFill) el.targetFill.style.width = `${d.targetProgress}%`;
    if (el.targetBar) {
      el.targetBar.classList.toggle("is-over", d.gapToTarget < 0);
    }

    if (el.bdDeposits) el.bdDeposits.textContent = money(d.stats.deposits);
    if (el.bdWagered) el.bdWagered.textContent = money(d.stats.wagered);
    if (el.bdPaid) el.bdPaid.textContent = money(d.stats.paidOut);
    if (el.bdLosses) el.bdLosses.textContent = money(d.stats.grossProfitTaken || 0);
    if (el.bdProfit) {
      el.bdProfit.textContent = moneySigned(profit);
      el.bdProfit.className = up ? "is-up" : "is-down";
    }

    drawProfitChart(d.profitHistory);

    if (el.ledger) {
      el.ledger.innerHTML = (d.ledger || [])
        .slice(0, 50)
        .map((row) => {
          const amt =
            row.type === "crash"
              ? row.note || `${Number(row.amount).toFixed(2)}x`
              : money(row.amount);
          const when = new Date(row.at).toLocaleTimeString();
          const run =
            row.runningProfit == null ? "" : moneySigned(row.runningProfit);
          return `<li>
            <span class="tag ${row.type}">${row.type.toUpperCase()}</span>
            <span>${when}</span>
            <strong>${amt}</strong>
            <span class="run">${run}</span>
          </li>`;
        })
        .join("");
    }

    // Prefer DB withdrawals when overview is loaded; else keep last paint
    if (lastServerOverview) {
      renderWithdrawalsFromServer(lastServerOverview);
    } else {
      const pending = d.pendingWithdrawals || [];
      if (el.withdrawPending) el.withdrawPending.textContent = String(pending.length);
      if (el.withdrawPaidTotal) {
        el.withdrawPaidTotal.textContent = money(d.stats.withdrawalsPaid || 0);
      }
      if (el.withdrawCount) {
        el.withdrawCount.textContent = `${pending.length} pending`;
      }
    }

    const serverBonuses = lastServerOverview?.recentBonuses || [];
    const localBonuses = d.bonuses || [];
    const bonuses = serverBonuses.length ? serverBonuses : localBonuses;
    const bonusesGiven =
      lastServerOverview?.totalBonused ?? d.stats.bonusesGiven ?? 0;
    if (el.bonusTotal) {
      el.bonusTotal.textContent = `Given: ${money(bonusesGiven)}`;
    }
    if (el.bonusList) {
      if (!bonuses.length) {
        el.bonusList.innerHTML =
          '<li><span class="tag bonus">BONUS</span><span>None yet</span><strong>—</strong><span class="run"></span></li>';
      } else {
        el.bonusList.innerHTML = bonuses
          .slice(0, 20)
          .map((b) => {
            const when = new Date(b.createdAt || b.at).toLocaleString();
            const who = b.player || b.name || "—";
            return `<li>
              <span class="tag bonus">BONUS</span>
              <span>${who} · ${when}<br/><span class="run">${b.note || ""}</span></span>
              <strong>${money(b.amount)}</strong>
              <span class="run"></span>
            </li>`;
          })
          .join("");
      }
    }

    // Refresh open customer page from cached data only (no network)
    if (selectedCustomerPhone) renderCustomerPage();
  }

  function paintBonusLists() {
    if (!window.AviatorAdmin) return;
    const d = window.AviatorAdmin.get();
    const serverBonuses = lastServerOverview?.recentBonuses || [];
    const localBonuses = d.bonuses || [];
    const bonuses = serverBonuses.length ? serverBonuses : localBonuses;
    const bonusesGiven =
      lastServerOverview?.totalBonused ?? d.stats.bonusesGiven ?? 0;
    if (el.bonusTotal) {
      el.bonusTotal.textContent = `Given: ${money(bonusesGiven)}`;
    }
    if (el.bonusList) {
      if (!bonuses.length) {
        el.bonusList.innerHTML =
          '<li><span class="tag bonus">BONUS</span><span>None yet</span><strong>—</strong><span class="run"></span></li>';
      } else {
        el.bonusList.innerHTML = bonuses
          .slice(0, 20)
          .map((b) => {
            const when = new Date(b.createdAt || b.at).toLocaleString();
            const who = b.player || b.name || "—";
            return `<li>
              <span class="tag bonus">BONUS</span>
              <span>${who} · ${when}<br/><span class="run">${b.note || ""}</span></span>
              <strong>${money(b.amount)}</strong>
              <span class="run"></span>
            </li>`;
          })
          .join("");
      }
    }
  }

  /** Patch cached overview after a successful bonus — no extra GET loop */
  function applyBonusLocally(account, bonus) {
    if (!account?.phone) return;
    const phone = String(account.phone);
    if (!lastServerOverview) {
      lastServerOverview = {
        count: 1,
        totalBalance: Number(account.balance) || 0,
        totalDeposited: Number(account.totalDeposited) || 0,
        totalWithdrawn: Number(account.totalWithdrawn) || 0,
        totalBonused: Number(account.totalBonused) || 0,
        recentBonuses: [],
        accounts: [account],
        storage: "postgres",
      };
    }
    const accounts = lastServerOverview.accounts || [];
    const idx = accounts.findIndex(
      (a) => String(a.phone || "").replace(/\D/g, "") === phone.replace(/\D/g, "")
    );
    if (idx >= 0) accounts[idx] = { ...accounts[idx], ...account };
    else accounts.unshift(account);
    lastServerOverview.accounts = accounts;
    lastServerOverview.count = accounts.length;
    lastServerOverview.totalBalance = accounts.reduce(
      (s, a) => s + (Number(a.balance) || 0),
      0
    );
    lastServerOverview.totalBonused = accounts.reduce(
      (s, a) => s + (Number(a.totalBonused) || 0),
      0
    );
    const row = {
      ...(bonus || {}),
      player: phone,
      name: account.name || phone,
    };
    const recent = [row, ...(lastServerOverview.recentBonuses || [])].filter(
      (b, i, arr) => arr.findIndex((x) => x.id === b.id) === i
    );
    lastServerOverview.recentBonuses = recent.slice(0, 40);

    // Mirror into customer store so customer page updates immediately
    window.AviatorCustomer?.mergeRemoteAccount?.(phone, account);
  }

  function formatWhen(iso) {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso || "";
    }
  }

  function showCustomersList() {
    selectedCustomerPhone = "";
    if (el.customersList) el.customersList.hidden = false;
    if (el.customerPage) el.customerPage.hidden = true;
  }

  function openCustomerPage(phone) {
    const key = String(phone || "").replace(/\D/g, "");
    if (!key) return;
    setAdminView("customers");
    selectedCustomerPhone = key;
    if (el.customersList) el.customersList.hidden = true;
    if (el.customerPage) el.customerPage.hidden = false;
    renderCustomerPage();
    el.customerPage?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }

  function renderCustomerPage() {
    if (!selectedCustomerPhone || !el.customerPage || el.customerPage.hidden) {
      return;
    }
    const phoneKey = String(selectedCustomerPhone).replace(/\D/g, "");
    const fromOverview = (lastServerOverview?.accounts || []).find(
      (a) => String(a.phone || "").replace(/\D/g, "") === phoneKey
    );
    const acc =
      fromOverview ||
      window.AviatorCustomer?.getAccount?.(selectedCustomerPhone);
    if (!acc) {
      showCustomersList();
      return;
    }

    const digits = String(acc.phone || "").replace(/\D/g, "");
    const phonePretty =
      digits.length === 10 && digits.startsWith("0")
        ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
        : digits || acc.phone || "—";
    if (el.custPagePhone) el.custPagePhone.textContent = acc.name || phonePretty;
    const avatar = $("custPageAvatar");
    if (avatar) avatar.textContent = (digits.slice(-2) || "C").slice(0, 2);
    const cardNo = $("custPageCardNumber");
    if (cardNo) {
      cardNo.textContent = phonePretty;
    }
    if (el.custPageMeta) {
      el.custPageMeta.textContent = `Phone · ${phonePretty} · Live digital account`;
    }
    if (el.custPageBalance) el.custPageBalance.textContent = money(acc.balance);
    if (el.custPageDeposited) {
      el.custPageDeposited.textContent = money(acc.totalDeposited || 0);
    }
    if (el.custPageWithdrawn) {
      el.custPageWithdrawn.textContent = money(acc.totalWithdrawn || 0);
    }
    if (el.custPageProfit) {
      const profit = Number(acc.totalProfit) || 0;
      el.custPageProfit.textContent = moneySigned(profit);
      el.custPageProfit.className = profit >= 0 ? "is-up" : "is-down";
    }
    if (el.custPageWagered) {
      el.custPageWagered.textContent = money(acc.totalWagered || 0);
    }
    if (el.custPageWon) el.custPageWon.textContent = money(acc.totalWon || 0);

    if (el.custPageDeposits) {
      const rows = acc.deposits || [];
      el.custPageDeposits.innerHTML = rows.length
        ? rows
            .slice(0, 20)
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

    if (el.custPageWithdrawals) {
      const rows = acc.withdrawals || [];
      el.custPageWithdrawals.innerHTML = rows.length
        ? rows
            .slice(0, 20)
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

    if (el.custPageBonuses) {
      const mine = Array.isArray(acc.bonuses) ? acc.bonuses : [];
      if (!mine.length) {
        el.custPageBonuses.innerHTML =
          '<li><span class="tag bonus">BONUS</span><span>None yet</span><strong>—</strong><span class="run"></span></li>';
      } else {
        el.custPageBonuses.innerHTML = mine
          .slice(0, 20)
          .map((b) => {
            const when = new Date(b.createdAt || b.at).toLocaleString();
            return `<li>
              <span class="tag bonus">BONUS</span>
              <span>${when}<br/><span class="run">${b.note || ""}</span></span>
              <strong>${money(b.amount)}</strong>
              <span class="run"></span>
            </li>`;
          })
          .join("");
      }
    }
  }

  function renderRankList(target, rows, valueKey) {
    if (!target) return;
    if (!rows?.length) {
      target.innerHTML = '<li class="empty" style="display:block">No players yet</li>';
      return;
    }
    target.innerHTML = rows
      .map((a) => {
        const val = Number(a[valueKey]) || 0;
        const cls =
          valueKey === "totalProfit"
            ? val >= 0
              ? "is-up"
              : "is-down"
            : "";
        const phone = String(a.phone || "").replace(/"/g, "");
        return `<li class="is-clickable" data-open-customer="${phone}">
          <span class="phone">${a.name || a.phone}</span>
          <strong class="${cls}">${money(val)}</strong>
        </li>`;
      })
      .join("");
  }

  async function renderAgents() {
    if (agentsLoading) return;
    agentsLoading = true;
    const key = window.AviatorAdmin?.DEFAULT_PASS || "Babyblaq555@";
    try {
      const res = await fetch(`/api/agents?key=${encodeURIComponent(key)}`, {
        headers: { "X-Admin-Key": key },
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!data?.ok) {
        if (el.agentCount) {
          el.agentCount.textContent = "Could not load agents — refresh";
        }
        return;
      }
      if (el.agentCount) {
        const src = data.storage === "postgres" ? " · live DB" : "";
        el.agentCount.textContent = `${data.count} agent${data.count === 1 ? "" : "s"}${src}`;
      }
      if (el.agentTotal) el.agentTotal.textContent = String(data.count || 0);
      if (el.agentBalance) el.agentBalance.textContent = money(data.totalBalance || 0);
      if (el.agentEarned) el.agentEarned.textContent = money(data.totalEarned || 0);

      const agents = data.agents || [];
      if (el.agentCards) {
        if (!agents.length) {
          el.agentCards.innerHTML =
            '<p class="cust-account-empty">No agents yet — create one above</p>';
        } else {
          el.agentCards.innerHTML = agents
            .map((a) => {
              const status = a.active ? "Active" : "Disabled";
              const link = `${location.origin}/?ref=${encodeURIComponent(a.code)}`;
              return `<article class="cust-account-card digital-mini" style="cursor:default">
                <div class="cust-account-card__top">
                  <span class="cust-account-card__brand">AG</span>
                  <span class="cust-account-card__chip" aria-hidden="true"></span>
                </div>
                <div class="cust-account-card__number">${a.code}</div>
                <div class="cust-account-card__phone">${a.name} · ${a.phone}</div>
                <div class="cust-account-card__balance">${money(a.balance)}</div>
                <div class="cust-account-card__meta">
                  <span>${a.commissionRate}% · ${a.referredCount || 0} players</span>
                  <span>${status}</span>
                </div>
                <div class="admin-actions" style="margin-top:10px;flex-wrap:wrap;align-items:end">
                  <label class="admin-field" style="margin:0;min-width:100px">
                    Add KES
                    <input type="number" min="1" step="1" value="500" data-agent-credit-amt="${a.phone}" />
                  </label>
                  <button type="button" class="admin-btn admin-btn--primary" data-agent-credit="${a.phone}">
                    Credit
                  </button>
                  <button type="button" class="admin-btn" data-copy-agent-link="${link}">Copy link</button>
                  <button type="button" class="admin-btn ${a.active ? "admin-btn--danger" : "admin-btn--primary"}" data-toggle-agent="${a.phone}" data-active="${a.active ? "1" : "0"}">
                    ${a.active ? "Disable" : "Enable"}
                  </button>
                  ${(a.payouts || [])
                    .filter((p) => p.status === "pending")
                    .slice(0, 2)
                    .map(
                      (p) =>
                        `<button type="button" class="admin-btn admin-btn--primary" data-agent-pay="${a.phone}" data-payout-id="${p.id}">Pay ${money(p.amount)}</button>
                         <button type="button" class="admin-btn admin-btn--danger" data-agent-reject="${a.phone}" data-payout-id="${p.id}">Reject</button>`
                    )
                    .join("")}
                </div>
                <p class="admin-hint" style="margin-top:8px;font-size:11px;word-break:break-all">${link}</p>
              </article>`;
            })
            .join("");
        }
      }
    } catch {
      if (el.agentCount) el.agentCount.textContent = "Network error loading agents";
    } finally {
      agentsLoading = false;
    }
  }

  async function renderCustomers() {
    if (customersLoading) return;
    customersLoading = true;
    try {
    // Database only — never fall back to this browser's localStorage customers
    const overview = await window.AviatorCustomer?.fetchAdminOverview?.(50);
    if (!overview) {
      if (el.customerCount) {
        el.customerCount.textContent = "Could not load accounts — refresh";
      }
      if (el.customerCards && !lastServerOverview) {
        el.customerCards.innerHTML =
          '<p class="cust-account-empty">Could not reach the accounts database. Refresh and try again.</p>';
      }
      return;
    }
    lastServerOverview = overview;
    paintBonusLists();
    // Withdraw queue comes from Postgres (same on every admin device)
    renderWithdrawalsFromServer(overview);

    if (el.customerCount) {
      const src = overview.storage === "postgres" ? " · live DB" : "";
      el.customerCount.textContent = `${overview.count} account${overview.count === 1 ? "" : "s"}${src}`;
    }
    if (el.custTotal) el.custTotal.textContent = String(overview.count);
    if (el.custBalance) el.custBalance.textContent = money(overview.totalBalance);
    if (el.custDeposited) {
      el.custDeposited.textContent = money(overview.totalDeposited);
    }
    if (el.custWithdrawn) {
      el.custWithdrawn.textContent = money(overview.totalWithdrawn);
    }

    const q = customerFilter.trim().toLowerCase().replace(/\s/g, "");
    const filtered = (overview.accounts || []).filter((a) => {
      if (!q) return true;
      const phone = String(a.phone || "").toLowerCase();
      const name = String(a.name || "").toLowerCase().replace(/\s/g, "");
      return phone.includes(q) || name.includes(q);
    });

    if (el.customerCards) {
      if (!filtered.length) {
        el.customerCards.innerHTML =
          '<p class="cust-account-empty">No customer accounts found</p>';
      } else {
        el.customerCards.innerHTML = filtered
          .map((a) => {
            const profit = Number(a.totalProfit) || 0;
            const pClass = profit >= 0 ? "is-up" : "is-down";
            const phone = String(a.phone || "").replace(/"/g, "");
            const digits = phone.replace(/\D/g, "");
            const phonePretty =
              digits.length === 10 && digits.startsWith("0")
                ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
                : digits || phone;
            return `<button type="button" class="cust-account-card digital-mini" data-open-customer="${phone}">
              <div class="cust-account-card__top">
                <span class="cust-account-card__brand">AP</span>
                <span class="cust-account-card__chip" aria-hidden="true"></span>
              </div>
              <div class="cust-account-card__number">${phonePretty}</div>
              <div class="cust-account-card__phone">${a.name || phonePretty}</div>
              <div class="cust-account-card__balance">${money(a.balance)}</div>
              <div class="cust-account-card__meta">
                <span>Dep ${money(a.totalDeposited || 0)}</span>
                <span class="${pClass}">P/L ${money(profit)}</span>
              </div>
              <span class="cust-account-card__cta">Open account →</span>
            </button>`;
          })
          .join("");
      }
    }

    renderRankList(el.rankBalance, overview.topByBalance, "balance");
    renderRankList(el.rankProfit, overview.topByProfit, "totalProfit");
    renderRankList(el.rankWagered, overview.topByWagered, "totalWagered");
    renderCustomerPage();
    } finally {
      customersLoading = false;
    }
  }

  function saveSettings() {
    if (!window.AviatorAdmin) return;
    const patch = {
      crashMode: el.mode?.value || "target",
      forceCrashAt: Number(el.forceAt?.value) || 2,
      claimPercent: Math.max(
        1,
        Math.min(50, Number(el.claimPercent?.value) || 10)
      ),
      profitTarget: Number(el.target?.value) || 0,
      dailyProfitTarget: Number(el.dailyTarget?.value) || 0,
      currency: el.currency?.value || "KES",
      targetEnabled: !!el.targetEnabled?.checked,
      siteEnabled: el.siteEnabled ? !!el.siteEnabled.checked : true,
      houseEdge: Math.max(
        0.01,
        Math.min(0.2, (Number(el.edge?.value) || 3) / 100)
      ),
    };
    // Local + shared server so every player uses the same crash control
    window.AviatorAdmin.updateSettings(patch);
    window.AviatorAdmin.pushRemoteSettings?.(patch)?.then((remote) => {
      if (remote) syncFormFromData();
      render();
    });
    window.dispatchEvent(new CustomEvent("aviator-currency-changed"));
    render();
  }

  // Fab stays hidden for customers; operators use ?admin=1
  fab?.addEventListener("click", openAdmin);
  closeBtn?.addEventListener("click", closeAdmin);
  root.addEventListener("click", (e) => {
    if (e.target === root) closeAdmin(e);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !root.classList.contains("is-open")) return;
    if (selectedCustomerPhone && el.customerPage && !el.customerPage.hidden) {
      showCustomersList();
      return;
    }
    closeAdmin(e);
  });

  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!window.AviatorAdmin) {
      loginError.textContent = "Admin engine not loaded";
      return;
    }
    if (window.AviatorAdmin.checkPassword(String(passInput.value || "").trim())) {
      unlocked = true;
      sessionStorage.setItem("aviator_admin_ok", "1");
      if (loginError) loginError.textContent = "";
      passInput.value = "";
      showDash();
    } else {
      if (loginError) loginError.textContent = "Wrong password";
      passInput?.select?.();
    }
  });

  $("admSave")?.addEventListener("click", () => {
    saveSettings();
    const msg = $("admSaveMsg");
    if (msg) {
      const mode = el.mode?.value || "target";
      msg.textContent =
        mode === "force"
          ? `Saved — all games force-crash at ${Number(el.forceAt?.value || 2).toFixed(2)}x`
          : "Saved — crash control live for all players";
      setTimeout(() => {
        msg.textContent = "";
      }, 2500);
    }
  });

  el.siteEnabled?.addEventListener("change", () => {
    updateSiteSwitchLabel();
    const on = !!el.siteEnabled.checked;
    try {
      sessionStorage.setItem("aviator_site_enabled", on ? "1" : "0");
    } catch {
      /* ignore */
    }
    saveSettings();
    window.dispatchEvent(
      new CustomEvent("aviator-site-enabled", {
        detail: { siteEnabled: on },
      })
    );
  });

  $("admResetStats")?.addEventListener("click", async () => {
    if (!confirm("Reset house wager/payout stats on the server?")) return;
    window.AviatorAdmin.resetStats();
    await window.AviatorAdmin.resetServerStats?.();
    render();
  });

  $("admForceNow")?.addEventListener("click", () => {
    if (el.mode) el.mode.value = "force";
    saveSettings();
    const msg = $("admSaveMsg");
    if (msg) {
      msg.textContent = `Next rounds crash at ${Number(el.forceAt.value).toFixed(2)}x`;
    }
  });

  $("admClaimMode")?.addEventListener("click", () => {
    if (el.mode) el.mode.value = "claim";
    saveSettings();
    const pct = Number(el.claimPercent?.value) || 10;
    const msg = $("admSaveMsg");
    if (msg) {
      msg.textContent = `Claim mode ON — house aims for ${pct}% of total stake`;
    }
  });

  document.querySelectorAll("[data-admin-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setAdminView(btn.getAttribute("data-admin-view"));
    });
  });

  $("admCreateAgent")?.addEventListener("click", async () => {
    const msg = el.agentMsg;
    const key = window.AviatorAdmin?.DEFAULT_PASS || "Babyblaq555@";
    const body = {
      name: $("admAgentName")?.value || "",
      phone: $("admAgentPhone")?.value || "",
      pin: $("admAgentPin")?.value || "",
      commissionRate: Number($("admAgentRate")?.value) || 5,
      uplineRate: Number($("admAgentUpline")?.value) || 1,
      parentPhone: $("admAgentParent")?.value || "",
      code: $("admAgentCode")?.value || "",
    };
    if (msg) msg.textContent = "Creating agent…";
    try {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": key,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data?.ok) {
        if (msg) msg.textContent = data?.error || "Could not create agent";
        return;
      }
      if (msg) {
        msg.textContent = `Created ${data.agent.name} · code ${data.agent.code} · PIN ${data.credentials?.pin || body.pin}`;
      }
      ["admAgentName", "admAgentPhone", "admAgentPin", "admAgentParent", "admAgentCode"].forEach(
        (id) => {
          if ($(id)) $(id).value = "";
        }
      );
      renderAgents();
    } catch {
      if (msg) msg.textContent = "Network error";
    }
  });

  async function creditAgentFromAdmin(phone, amount, note, msgEl) {
    const key = window.AviatorAdmin?.DEFAULT_PASS || "Babyblaq555@";
    const amt = Math.floor(Number(amount) || 0);
    if (!phone || amt < 1) {
      if (msgEl) msgEl.textContent = "Enter agent phone and a valid amount";
      return false;
    }
    if (msgEl) msgEl.textContent = "Crediting…";
    try {
      const res = await fetch("/api/agents/credit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": key,
        },
        body: JSON.stringify({ phone, amount: amt, note: note || "Admin top-up" }),
      });
      const data = await res.json();
      if (!data?.ok) {
        if (msgEl) msgEl.textContent = data?.error || "Could not credit agent";
        return false;
      }
      if (msgEl) {
        msgEl.textContent = `Added ${money(amt)} · new balance ${money(data.agent?.balance)}`;
      }
      await renderAgents();
      return true;
    } catch {
      if (msgEl) msgEl.textContent = "Network error";
      return false;
    }
  }

  $("admCreditAgent")?.addEventListener("click", async () => {
    await creditAgentFromAdmin(
      $("admAgentCreditPhone")?.value || "",
      $("admAgentCreditAmt")?.value,
      $("admAgentCreditNote")?.value || "Admin top-up",
      $("admAgentCreditMsg")
    );
  });

  el.agentCards?.addEventListener("click", async (e) => {
    const copyBtn = e.target?.closest?.("[data-copy-agent-link]");
    if (copyBtn) {
      try {
        await navigator.clipboard.writeText(
          copyBtn.getAttribute("data-copy-agent-link") || ""
        );
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = "Copy link";
        }, 1200);
      } catch {
        /* ignore */
      }
      return;
    }

    const key = window.AviatorAdmin?.DEFAULT_PASS || "Babyblaq555@";
    const creditBtn = e.target?.closest?.("[data-agent-credit]");
    if (creditBtn) {
      const phone = creditBtn.getAttribute("data-agent-credit");
      const amtInput = el.agentCards.querySelector(
        `[data-agent-credit-amt="${phone}"]`
      );
      await creditAgentFromAdmin(
        phone,
        amtInput?.value,
        "Admin top-up",
        el.agentMsg
      );
      return;
    }

    const toggle = e.target?.closest?.("[data-toggle-agent]");
    if (toggle) {
      const phone = toggle.getAttribute("data-toggle-agent");
      const active = toggle.getAttribute("data-active") === "1";
      await fetch("/api/agents/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": key,
        },
        body: JSON.stringify({ phone, active: !active }),
      });
      renderAgents();
      return;
    }

    const pay = e.target?.closest?.("[data-agent-pay]");
    const reject = e.target?.closest?.("[data-agent-reject]");
    const btn = pay || reject;
    if (!btn) return;
    const phone = btn.getAttribute(pay ? "data-agent-pay" : "data-agent-reject");
    const id = btn.getAttribute("data-payout-id");
    await fetch("/api/agents/payout/resolve", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": key,
      },
      body: JSON.stringify({
        phone,
        id,
        action: pay ? "paid" : "rejected",
      }),
    });
    renderAgents();
  });

  el.customerSearch?.addEventListener("input", () => {
    customerFilter = el.customerSearch.value || "";
    renderCustomers();
  });

  el.customerBack?.addEventListener("click", () => {
    showCustomersList();
    renderCustomers();
  });

  el.viewCustomers?.addEventListener("click", (e) => {
    const hit = e.target?.closest?.("[data-open-customer]");
    if (!hit) return;
    e.preventDefault();
    openCustomerPage(hit.getAttribute("data-open-customer"));
  });

  async function creditBonus(player, amount, note, msgEl) {
    const amt = Math.floor(Number(amount) || 0);
    if (bonusBusy) return false;
    if (amt < 1) {
      if (msgEl) msgEl.textContent = "Enter a valid bonus amount";
      return false;
    }
    bonusBusy = true;
    if (msgEl) msgEl.textContent = "Crediting bonus…";
    const addBtn = $("admAddBonus");
    const custBtn = el.custAddBonus;
    if (addBtn) addBtn.disabled = true;
    if (custBtn) custBtn.disabled = true;
    const key = window.AviatorAdmin?.DEFAULT_PASS || "Babyblaq555@";
    try {
      const res = await fetch("/api/accounts/bonus", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": key,
        },
        body: JSON.stringify({ phone: player, amount: amt, note }),
      });
      const data = await res.json().catch(() => null);
      if (!data?.ok) {
        if (msgEl) {
          msgEl.textContent =
            data?.error || "Could not credit bonus — check the phone number";
        }
        return false;
      }

      const bonusRow = {
        ...(data.bonus || {}),
        player: data.bonus?.player || player,
        amount: amt,
        note: note || data.bonus?.note || "Admin bonus",
      };

      // Update cached overview + customer page immediately — DB is source of truth
      applyBonusLocally(data.account, bonusRow);
      paintBonusLists();
      renderCustomerPage();

      window.dispatchEvent(
        new CustomEvent("aviator-bonus-added", {
          detail: {
            ...bonusRow,
            id: bonusRow.id,
            account: data.account,
          },
        })
      );

      if (msgEl) {
        msgEl.textContent = `Done — ${money(amt)} credited · balance ${money(
          data.account?.balance
        )}`;
        setTimeout(() => {
          if (msgEl && /Done —|credited/.test(msgEl.textContent || "")) {
            msgEl.textContent = "";
          }
        }, 3200);
      }
      return true;
    } catch {
      if (msgEl) msgEl.textContent = "Network error — bonus not saved";
      return false;
    } finally {
      bonusBusy = false;
      if (addBtn) addBtn.disabled = false;
      if (custBtn) custBtn.disabled = false;
    }
  }

  $("admAddBonus")?.addEventListener("click", () => {
    if (bonusBusy) return;
    const amount = Number(el.bonusAmount?.value) || 0;
    const player = el.bonusPlayer?.value || "";
    const note = el.bonusNote?.value || "Admin bonus";
    if (!String(player).trim()) {
      if (el.bonusMsg) el.bonusMsg.textContent = "Enter the customer phone number";
      return;
    }
    creditBonus(player, amount, note, el.bonusMsg);
  });

  el.custAddBonus?.addEventListener("click", () => {
    if (bonusBusy || !selectedCustomerPhone) return;
    const amount = Number(el.custBonusAmount?.value) || 0;
    const note = el.custBonusNote?.value || "Admin bonus";
    creditBonus(selectedCustomerPhone, amount, note, el.custBonusMsg);
  });

  el.withdrawList?.addEventListener("click", async (e) => {
    const payId = e.target?.closest?.("[data-wd-pay]")?.getAttribute("data-wd-pay");
    const rejectId = e.target
      ?.closest?.("[data-wd-reject]")
      ?.getAttribute("data-wd-reject");

    if (payId) {
      const res = await window.AviatorAdmin.resolveWithdrawRemote?.(payId, "paid");
      if (!res?.ok) {
        alert(`Could not mark paid: ${res?.error || "failed"}`);
        return;
      }
      window.dispatchEvent(
        new CustomEvent("aviator-withdraw-updated", { detail: res.request })
      );
      await renderCustomers();
      render();
      return;
    }

    if (rejectId) {
      if (!confirm("Reject this withdraw request and refund the player?")) return;
      const res = await window.AviatorAdmin.resolveWithdrawRemote?.(
        rejectId,
        "rejected"
      );
      if (!res?.ok) {
        alert(`Could not reject: ${res?.error || "failed"}`);
        return;
      }
      window.dispatchEvent(
        new CustomEvent("aviator-withdraw-rejected", { detail: res.request })
      );
      await renderCustomers();
      render();
    }
  });

  $("admEnableTarget")?.addEventListener("click", () => {
    if (el.mode) el.mode.value = "target";
    if (el.targetEnabled) el.targetEnabled.checked = true;
    saveSettings();
    const msg = $("admSaveMsg");
    if (msg) {
      msg.textContent = `Auto-target ON → ${money(el.target.value)} house profit`;
    }
  });

  window.addEventListener("resize", () => {
    if (root.classList.contains("is-open") && unlocked) render();
  });

  window.openAviatorAdmin = openAdmin;
  window.closeAviatorAdmin = closeAdmin;

  function shouldAutoOpenAdmin() {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    return (
      new URLSearchParams(location.search).has("admin") || path === "/admin"
    );
  }

  if (shouldAutoOpenAdmin()) {
    // Open immediately; main.js also re-opens after boot so it stays open
    openAdmin();
    setTimeout(() => openAdmin(), 400);
  }
})();
