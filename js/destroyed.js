/* ==========================================================================
   DESTROYED — shown instead of the story when `destroyed` is set in config.js.
   Black screen, a few drifting embers, one line of text. Very light.
   ========================================================================== */
(() => {
  "use strict";
  const S = window.SITE || {};
  const text = (S.destroyed && S.destroyed.text) || "Sorry. World destroyed.";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.body.classList.add("is-destroyed");
  document.title = "—";

  const wrap = document.createElement("div");
  wrap.className = "void";
  wrap.innerHTML = `<canvas class="void__embers" aria-hidden="true"></canvas><p class="void__text"></p>`;
  const el = wrap.querySelector(".void__text"), cut = text.indexOf(". ");
  if (cut > 0) { el.append(text.slice(0, cut + 1), document.createElement("br"), text.slice(cut + 2)); } else el.textContent = text;
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add("on"));

  if (reduced) return;
  const c = wrap.querySelector("canvas"), ctx = c.getContext("2d");
  let w, h, pts = [];
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight;
    c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    pts = Array.from({ length: w < 600 ? 26 : 45 }, () => spawn(true));
  };
  const spawn = (any) => ({ x: Math.random() * w, y: any ? Math.random() * h : h + 10, r: Math.random() * 1.5 + 0.4,
    v: Math.random() * 0.35 + 0.12, s: Math.random() * 6.28, a: Math.random() * 0.5 + 0.3 });
  size(); addEventListener("resize", size);
  let last = performance.now();
  (function loop(t) {
    const k = Math.min(4, (t - last) / 16.7); last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (const p of pts) {
      p.y -= p.v * k; p.s += 0.02 * k; p.x += Math.sin(p.s) * 0.25 * k;
      if (p.y < -10) Object.assign(p, spawn(false));
      const fade = Math.min(1, p.y / (h * 0.6)) * p.a * (0.7 + 0.3 * Math.sin(t / 300 + p.s * 5));
      ctx.fillStyle = `rgba(255,${120 + (p.r * 40) | 0},40,${fade})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      ctx.fillStyle = `rgba(255,90,20,${fade * 0.15})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(loop);
  })(last);
})();
