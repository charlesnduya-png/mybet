(() => {
  let lastChallenge = "";

  function normalizePhone(value) {
    let d = String(value || "").replace(/\D/g, "");
    if (d.startsWith("254") && d.length >= 12) d = `0${d.slice(3)}`;
    if (d.length === 9 && /^[17]/.test(d)) d = `0${d}`;
    return d;
  }

  async function post(path, body) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error || data?.message || `Request failed (${res.status})`,
        ...data,
      };
    }
    return data || { ok: false, error: "Empty response" };
  }

  async function sendCode(phone, purpose) {
    const res = await post("/api/otp/send", {
      phone: normalizePhone(phone),
      purpose,
      challenge: lastChallenge || undefined,
    });
    if (res?.ok && res.challenge) {
      lastChallenge = res.challenge;
      try {
        sessionStorage.setItem("aviator_otp_challenge", res.challenge);
      } catch {
        /* ignore */
      }
    }
    return res;
  }

  async function verifyCode(phone, code, purpose) {
    let challenge = lastChallenge;
    if (!challenge) {
      try {
        challenge = sessionStorage.getItem("aviator_otp_challenge") || "";
      } catch {
        challenge = "";
      }
    }
    const res = await post("/api/otp/verify", {
      phone: normalizePhone(phone),
      code: String(code || "").trim(),
      purpose,
      challenge: challenge || undefined,
    });
    if (res?.ok) {
      lastChallenge = "";
      try {
        sessionStorage.removeItem("aviator_otp_challenge");
      } catch {
        /* ignore */
      }
    }
    return res;
  }

  window.AviatorSmsOtp = {
    sendCode,
    verifyCode,
    normalizePhone,
  };
})();
