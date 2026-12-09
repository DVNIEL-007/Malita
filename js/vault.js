/* ==========================================================================
   VAULT — passcode lock + in-browser decryption.
   The published site stores every photo, the song and all the messages
   encrypted (AES-256-GCM, key derived from the passcode with PBKDF2-SHA256).
   Nothing personal can be seen, even in the GitHub repo, without the passcode.
   If vault/meta.json is missing (local editing), the plain files are used.
   ========================================================================== */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const lock = $("[data-lock]"), form = $("[data-lock-form]"), input = $("[data-lock-input]");
  const msg = $("[data-lock-msg]"), btn = $("[data-lock-btn]"), eye = $("[data-lock-eye]");
  const enc = new TextEncoder(), dec = new TextDecoder();
  const VER = ((document.currentScript && document.currentScript.src) || "").split("?")[1] || "";
  const bust = (u) => (VER ? u + "?" + VER : u);
  const SESSION_KEY = "malita-vault-key";
  const MIME = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", mp3: "audio/mpeg", mp4: "video/mp4", js: "text/javascript" };
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  let meta = null, key = null, manifest = null;

  // Visit counter (GoatCounter). Waits for the counter script, never breaks the site if it's blocked.
  window.track = function track(name, title, tries = 0) {
    try {
      if (window.goatcounter && window.goatcounter.count) {
        window.goatcounter.count({ path: name, title: title || name, event: true });
      } else if (tries < 20) setTimeout(() => track(name, title, tries + 1), 500);
    } catch (_) { /* counting is optional */ }
  };
  const cache = new Map();

  async function decryptBytes(bytes) {
    const iv = bytes.slice(0, 12), ct = bytes.slice(12);
    return crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  }
  async function fetchPlain(path) {
    const file = manifest[path];
    if (!file) throw new Error("Not in vault: " + path);
    const res = await fetch("vault/" + file);
    if (!res.ok) throw new Error("HTTP " + res.status + " for " + path);
    return decryptBytes(new Uint8Array(await res.arrayBuffer()));
  }

  window.VAULT = {
    url(path) {
      if (!meta) return Promise.resolve(path); // unencrypted (editing) mode
      if (!cache.has(path)) {
        const ext = path.split(".").pop();
        cache.set(path, fetchPlain(path).then((buf) => URL.createObjectURL(new Blob([buf], { type: MIME[ext] || "application/octet-stream" }))));
      }
      return cache.get(path);
    },
  };

  async function deriveKey(passcode) {
    const base = await crypto.subtle.importKey("raw", enc.encode(passcode.trim().toLowerCase()), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: b64(meta.salt), iterations: meta.iter },
      base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
  }
  async function tryKey(k) {
    key = k;
    const raw = b64(meta.manifest);
    manifest = JSON.parse(dec.decode(await decryptBytes(raw))); // throws if the passcode is wrong
  }

  function loadScript(src) {
    return new Promise((ok, fail) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.body.append(s); });
  }
  async function start() {
    if (meta) {
      const code = dec.decode(await fetchPlain("js/config.js"));
      (0, eval)(code); // defines window.SITE
    } else {
      await loadScript(bust("js/config.js"));
    }
    if (window.SITE && window.SITE.destroyed && window.SITE.destroyed.trigger !== "scroll") {
      lock.classList.add("is-burning");                 // the lock screen drops away
      await new Promise((r) => setTimeout(r, 450));
      await loadScript(bust("js/destroyed.js"));
      setTimeout(() => lock.remove(), 300);
      return;
    }
    await loadScript(bust("js/app.js"));
    if (window.SITE && window.SITE.burn) await loadScript(bust("js/burn.js")).catch(() => {});
    if (window.SITE && window.SITE.destroyed) await loadScript(bust("js/destroyed.js")).catch(() => {}); // the trap
    lock.classList.add("is-open");
    setTimeout(() => lock.remove(), 1300);
  }

  async function unlock(e) {
    e && e.preventDefault();
    // Create the audio engine inside the tap itself, so phones allow sound later
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC && !window.__voidAudio) { window.__voidAudio = new AC(); window.__voidAudio.resume(); } } catch (_) {}
    if (!input.value.trim()) { msg.textContent = "Type the passcode first."; input.focus(); return; }
    btn.disabled = true; msg.textContent = "Opening…";
    try {
      const k = await deriveKey(input.value);
      await tryKey(k);
      window.track("unlocked", "Unlocked with the passcode");
      try { sessionStorage.setItem(SESSION_KEY, toB64(await crypto.subtle.exportKey("raw", k))); } catch (_) {}
      input.blur();
      msg.textContent = "";
      await start();
    } catch (err) {
      if (manifest) { console.error(err); msg.textContent = "Something went wrong opening it. Please refresh."; btn.disabled = false; return; }
      key = null;
      msg.textContent = "That's not quite it. Try again.";
      form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
      input.select();
      btn.disabled = false;
    }
  }

  eye.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", show);
    eye.setAttribute("aria-label", show ? "Hide passcode" : "Show passcode");
  });
  form.addEventListener("submit", unlock);

  // Soft glowing dust behind the lock card
  (function glow() {
    const c = $(".lock__glow"); if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d"); let w, h, pts;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = c.offsetWidth; h = c.offsetHeight; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      pts = Array.from({ length: w < 600 ? 22 : 40 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.6 + .4, v: Math.random() * .2 + .05, p: Math.random() * 6 })); };
    size(); addEventListener("resize", size);
    const loop = (t) => { if (!document.body.contains(c)) return; ctx.clearRect(0, 0, w, h);
      for (const q of pts) { q.y -= q.v; if (q.y < -5) { q.y = h + 5; q.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.29); ctx.fillStyle = `rgba(232,198,196,${.25 + .25 * Math.sin(t / 900 + q.p)})`; ctx.fill(); }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  })();

  (async () => {
    try {
      const res = await fetch(bust("vault/meta.json"), { cache: "no-store" });
      if (res.ok) meta = await res.json();
    } catch (_) { /* no vault: editing mode */ }
    if (!meta) { lock.remove(); return start(); }
    if (!window.crypto || !crypto.subtle) { msg.textContent = "This browser can't open the lock. Try Chrome or Safari."; btn.disabled = true; return; }
    const saved = (() => { try { return sessionStorage.getItem(SESSION_KEY); } catch (_) { return null; } })();
    if (saved) {
      try {
        const k = await crypto.subtle.importKey("raw", b64(saved), { name: "AES-GCM" }, true, ["decrypt"]);
        await tryKey(k); return start();
      } catch (_) { manifest = null; key = null; try { sessionStorage.removeItem(SESSION_KEY); } catch (__) {} }
    }
    input.focus({ preventScroll: true });
  })();
})();
