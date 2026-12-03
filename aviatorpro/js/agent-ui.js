(() => {
  const $ = (id) => document.getElementById(id);
  const root = $("agentRoot");
  const loginView = $("agentLogin");
  const dashView = $("agentDash");
  const SESSION_KEY = "aviator_agent_phone";

  let phone = sessionStorage.getItem(SESSION_KEY) || "";
  let refreshTimer = null;

  function money(n) {
    if (window.AviatorAdmin?.formatMoney) {
      return window.AviatorAdmin.formatMoney(n);
    }
    return `KSh${Number(n || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function openAgent(e) {
    e?.preventDefault?.();
    if (!root) return;
    root.hidden = false;
    root.setAttribute("aria-hidden", "false");
    root.classList.add("is-open");
    document.body.classList.add("agent-open");
    if (phone) {
      showDash();
    } else {
      if (loginView) loginView.hidden = false;
      if (dashView) dashView.hidden = true;
    }
  }

  function closeAgent(e) {
    e?.preventDefault?.();
    if (!root) return;
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    root.classList.remove("is-open");
    document.body.classList.remove("agent-open");
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
    try {
      const url = new URL(location.href);
      if (url.searchParams.has("agent") || url.pathname.replace(/\/+$/, "") === "/agent") {
        url.pathname = "/";
        url.searchParams.delete("agent");
        history.replaceState({}, "", url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  }

  function showDash() {
    if (loginView) loginView.hidden = true;
    if (dashView) dashView.hidden = false;
    loadDash();
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(loadDash, 15_000);
  }

  async function loadDash() {
    if (!phone) return;
    try {
      const res = await fetch(
        `/api/agents/me?phone=${encodeURIComponent(phone)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!data?.ok) {
        sessionStorage.removeItem(SESSION_KEY);
        phone = "";
        if (loginView) loginView.hidden = false;
        if (dashView) dashView.hidden = true;
        return;
      }
      paint(data);
    } catch {
      /* keep last paint */
    }
  }

  function paint(data) {
    const a = data.agent || {};
    if ($("agentBal")) $("agentBal").textContent = money(a.balance);
    if ($("agentEarned")) $("agentEarned").textContent = money(a.totalEarned);
    if ($("agentRefs")) $("agentRefs").textContent = String(data.referredCount || 0);
    if ($("agentNetDep")) {
      $("agentNetDep").textContent = money(data.networkDeposits || 0);
    }
    if ($("agentCode")) $("agentCode").textContent = a.code || "—";
    if ($("agentRate")) $("agentRate").textContent = `${a.commissionRate || 0}%`;
    const link =
      a.referralPath ||
      `/?ref=${encodeURIComponent(a.code || "")}`;
    const full = `${location.origin}${link.startsWith("/") ? link : `/${link}`}`;
    if ($("agentLink")) $("agentLink").textContent = full;

    const players = data.referredPlayers || [];
    if ($("agentPlayers")) {
      $("agentPlayers").innerHTML = players.length
        ? players
            .map(
              (p) =>
                `<li><span>${p.name || p.phone}</span><strong>${money(
                  p.totalDeposited || 0
                )}</strong></li>`
            )
            .join("")
        : "<li><span>No referrals yet — share your link</span></li>";
    }

    const down = data.downlineAgents || [];
    if ($("agentDownline")) {
      $("agentDownline").innerHTML = down.length
        ? down
            .map(
              (d) =>
                `<li><span>${d.name} · ${d.code}</span><strong>${money(
                  d.totalEarned || 0
                )}</strong></li>`
            )
            .join("")
        : "<li><span>No downline agents yet (admin assigns parent)</span></li>";
    }

    const cms = a.commissions || [];
    if ($("agentCommissions")) {
      $("agentCommissions").innerHTML = cms.length
        ? cms
            .slice(0, 30)
            .map((c) => {
              const when = new Date(c.at).toLocaleString();
              return `<li>
                <span class="tag bonus">${(c.type || "direct").toUpperCase()}</span>
                <span>${c.player || "—"} · ${when}</span>
                <strong>${money(c.amount)}</strong>
                <span class="run">${c.rate}% of ${money(c.deposit)}</span>
              </li>`;
            })
            .join("")
        : '<li><span class="tag bonus">—</span><span>No commissions yet</span><strong>—</strong><span class="run"></span></li>';
    }

    const pays = a.payouts || [];
    if ($("agentPayouts")) {
      $("agentPayouts").innerHTML = pays.length
        ? pays
            .map(
              (p) =>
                `<li><span>${p.status} · ${new Date(p.at).toLocaleString()}</span><strong>${money(
                  p.amount
                )}</strong></li>`
            )
            .join("")
        : "<li><span>No payout requests</span></li>";
    }
  }

  $("agentLoginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("agentLoginError");
    const p = String($("agentPhone")?.value || "").trim();
    const pin = String($("agentPin")?.value || "").trim();
    if (err) err.textContent = "Signing in…";
    try {
      const res = await fetch("/api/agents/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: p, pin }),
      });
      const data = await res.json();
      if (!data?.ok) {
        if (err) err.textContent = data?.error || "Login failed";
        return;
      }
      phone = data.agent.phone;
      sessionStorage.setItem(SESSION_KEY, phone);
      if (err) err.textContent = "";
      showDash();
    } catch {
      if (err) err.textContent = "Network error";
    }
  });

  $("agentCopyLink")?.addEventListener("click", async () => {
    const text = $("agentLink")?.textContent || "";
    try {
      await navigator.clipboard.writeText(text);
      $("agentCopyLink").textContent = "Copied";
      setTimeout(() => {
        $("agentCopyLink").textContent = "Copy";
      }, 1500);
    } catch {
      /* ignore */
    }
  });

  $("agentPayoutBtn")?.addEventListener("click", async () => {
    const msg = $("agentPayoutMsg");
    const amount = Number($("agentPayoutAmt")?.value) || 0;
    if (msg) msg.textContent = "Submitting…";
    try {
      const res = await fetch("/api/agents/payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, amount }),
      });
      const data = await res.json();
      if (!data?.ok) {
        if (msg) msg.textContent = data?.error || "Failed";
        return;
      }
      if (msg) msg.textContent = "Payout requested — admin will pay out";
      loadDash();
    } catch {
      if (msg) msg.textContent = "Network error";
    }
  });

  $("agentClose")?.addEventListener("click", closeAgent);

  function shouldOpen() {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    return (
      new URLSearchParams(location.search).has("agent") || path === "/agent"
    );
  }

  window.openAviatorAgent = openAgent;
  window.closeAviatorAgent = closeAgent;

  if (shouldOpen()) {
    openAgent();
    setTimeout(() => openAgent(), 400);
  }
})();
