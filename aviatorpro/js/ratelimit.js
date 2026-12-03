(() => {
  /** @type {Map<string, number[]>} */
  const hits = new Map();

  function prune(key, windowMs, now) {
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    hits.set(key, list);
    return list;
  }

  /**
   * @param {string} key
   * @param {{ limit?: number, windowMs?: number }} [opts]
   */
  function check(key, opts = {}) {
    const limit = opts.limit ?? 6;
    const windowMs = opts.windowMs ?? 60_000;
    const now = Date.now();
    const list = prune(key, windowMs, now);
    if (list.length >= limit) {
      const retryMs = Math.max(0, windowMs - (now - list[0]));
      return {
        ok: false,
        remaining: 0,
        retryMs,
        error: `Too many attempts. Wait ${Math.ceil(retryMs / 1000)}s`,
      };
    }
    return { ok: true, remaining: limit - list.length, retryMs: 0 };
  }

  function hit(key, opts = {}) {
    const limit = opts.limit ?? 6;
    const windowMs = opts.windowMs ?? 60_000;
    const now = Date.now();
    const list = prune(key, windowMs, now);
    list.push(now);
    hits.set(key, list);
    return {
      ok: list.length <= limit,
      remaining: Math.max(0, limit - list.length),
      retryMs: list.length > limit ? Math.max(0, windowMs - (now - list[0])) : 0,
    };
  }

  /** Simple TTL memory cache */
  const store = new Map();

  function cacheGet(key) {
    const row = store.get(key);
    if (!row) return undefined;
    if (Date.now() > row.expires) {
      store.delete(key);
      return undefined;
    }
    return row.value;
  }

  function cacheSet(key, value, ttlMs = 5000) {
    store.set(key, { value, expires: Date.now() + ttlMs });
    return value;
  }

  function cacheDel(key) {
    store.delete(key);
  }

  window.AviatorRateLimit = { check, hit };
  window.AviatorCache = { get: cacheGet, set: cacheSet, del: cacheDel };
})();
