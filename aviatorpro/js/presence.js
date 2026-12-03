(() => {
  const SESSION_KEY = "aviatorpro_presence_id";
  const HEARTBEAT_MS = 12_000;

  function sessionId() {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  }

  let timer = null;
  let last = {
    online: 0,
    capacity: 1000,
    available: 1000,
    loadPercent: 0,
    status: "ok",
  };

  function emit() {
    window.dispatchEvent(
      new CustomEvent("aviator-capacity", { detail: { ...last } })
    );
  }

  async function ping() {
    try {
      const phone =
        window.AviatorCustomer?.current?.()?.phone ||
        window.AviatorCustomer?.current?.()?.name ||
        "";
      const res = await fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: sessionId(), phone }),
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 || data.error === "capacity_full") {
        last = {
          online: data.online ?? last.online,
          capacity: data.capacity ?? 1000,
          available: data.available ?? 0,
          loadPercent: data.loadPercent ?? 100,
          status: "full",
          message: data.message || "Server is full. Try again shortly.",
        };
        emit();
        return last;
      }
      if (data && typeof data.online === "number") {
        last = {
          online: data.online,
          capacity: data.capacity ?? 1000,
          available: data.available ?? 0,
          loadPercent: data.loadPercent ?? 0,
          status: data.status || "ok",
          message: "",
        };
        emit();
      }
    } catch {
      // offline / server restart — keep last known
    }
    return last;
  }

  async function leave() {
    try {
      await fetch("/api/presence", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: sessionId() }),
        keepalive: true,
        cache: "no-store",
      });
    } catch {
      /* ignore */
    }
  }

  function start() {
    if (timer) return;
    ping();
    timer = setInterval(ping, HEARTBEAT_MS);
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") ping();
    });
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
    leave();
  }

  function get() {
    return { ...last };
  }

  window.AviatorPresence = { start, stop, ping, get, sessionId };
})();
