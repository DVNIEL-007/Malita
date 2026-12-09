/* ==========================================================================
   BURN — each chapter catches fire from the top as it is scrolled past and
   burns away to ash. Enabled with `burn: true` in config.js.
   ========================================================================== */
(() => {
  "use strict";
  const SCALE = 3;                 // canvas pixels are 5×5 CSS px (soft, cheap)
  const EDGE = 0.07, CHAR = 0.035; // width of glowing edge / scorch band (in field units)
  const ASH = [17, 10, 10];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sections = [...document.querySelectorAll("main > section")];
  const last = sections[sections.length - 1];

  // ---------- smooth value noise ----------
  function noiseField(w, h, seed) {
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const out = new Float32Array(w * h);
    let amp = 1, total = 0;
    for (const cell of [34, 14, 6, 3]) {
      const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
      const g = new Float32Array(gw * gh).map(rnd);
      for (let y = 0; y < h; y++) {
        const fy = y / cell, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
        for (let x = 0; x < w; x++) {
          const fx = x / cell, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
          const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1];
          out[y * w + x] += amp * ((a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy);
        }
      }
      total += amp; amp *= 0.5;
    }
    for (let i = 0; i < out.length; i++) out[i] /= total;
    return out;
  }

  // ---------- one burner per section ----------
  const burners = sections.map((sec, i) => {
    const c = document.createElement("canvas");
    c.className = "burn-canvas";
    c.setAttribute("aria-hidden", "true");
    sec.append(c);
    const b = { sec, c, ctx: c.getContext("2d"), p: -1, drawnP: -2, edges: [], seed: 1234 + i * 977 };
    b.resize = () => {
      const w = Math.max(8, Math.ceil(sec.offsetWidth / SCALE)), h = Math.max(8, Math.ceil(sec.offsetHeight / SCALE));
      if (w === b.w && h === b.h) return;
      b.w = w; b.h = h; c.width = w; c.height = h;
      const n = noiseField(w, h, b.seed);
      b.field = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b.field[y * w + x] = 0.66 * (y / h) + 0.34 * n[y * w + x];
      b.img = b.ctx.createImageData(w, h);
      b.drawnP = -2;
    };
    b.resize();
    return b;
  });

  // Progress: starts when the section's top reaches 30% of the screen,
  // finished once most of it has scrolled away. The last chapter burns
  // by itself shortly after she reaches the end.
  let finaleStart = 0;
  function progressOf(b) {
    const r = b.sec.getBoundingClientRect(), vh = innerHeight;
    if (b.sec === last) {
      const atEnd = r.bottom <= vh + 40;
      if (atEnd && !finaleStart) finaleStart = performance.now() + 6000;
      if (!finaleStart) return -1;
      return (performance.now() - finaleStart) / 7000 * 1.2 - 0.1;
    }
    return (vh * 0.3 - r.top) / Math.max(r.height * 0.85, vh * 0.6) * 1.2 - 0.1;
  }

  function draw(b, t) {
    const { w, h, field, img } = b, d = img.data, thr = b.p, edges = [];
    const flick = 0.012 * Math.sin(t / 90) + 0.008 * Math.sin(t / 37);
    for (let i = 0, k = 0; i < field.length; i++, k += 4) {
      const v = field[i], dist = thr - v; // >0 burnt
      if (dist > EDGE) {
        const g = (v * 997 % 1) * 8; // a little texture in the ash
        d[k] = ASH[0] + g; d[k + 1] = ASH[1] + g * 0.6; d[k + 2] = ASH[2] + g * 0.5; d[k + 3] = 255;
      } else if (dist > 0) {
        const e = dist / EDGE + flick;            // 0 at the flame front → 1 into the ash
        const heat = Math.max(0, 1 - e);
        d[k] = 40 + 215 * Math.min(1, heat * 1.6);
        d[k + 1] = 12 + 190 * Math.pow(heat, 1.8);
        d[k + 2] = 6 + 90 * Math.pow(heat, 5);
        d[k + 3] = 255;
        if (heat > 0.75 && (i % 7 === 0)) edges.push(i);
      } else if (dist > -CHAR) {
        const s = 1 + dist / CHAR;               // scorch just ahead of the flames
        d[k] = 70; d[k + 1] = 38; d[k + 2] = 20; d[k + 3] = 170 * s * s;
      } else d[k + 3] = 0;
    }
    b.ctx.putImageData(img, 0, 0);
    b.edges = edges;
  }

  // ---------- sparks ----------
  const sparkC = document.createElement("canvas");
  sparkC.className = "burn-sparks"; sparkC.setAttribute("aria-hidden", "true");
  document.body.append(sparkC);
  const sctx = sparkC.getContext("2d");
  const sparks = [];
  function sizeSparks() { const dpr = Math.min(devicePixelRatio || 1, 2); sparkC.width = innerWidth * dpr; sparkC.height = innerHeight * dpr; sctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  sizeSparks();
  function emit(b) {
    if (reduced || !b.edges.length || sparks.length > 140) return;
    const r = b.sec.getBoundingClientRect();
    for (let n = 0; n < 3; n++) {
      const i = b.edges[(Math.random() * b.edges.length) | 0], x = r.left + (i % b.w) * SCALE, y = r.top + ((i / b.w) | 0) * SCALE;
      if (y < -20 || y > innerHeight + 20) continue;
      sparks.push({ x, y, vx: (Math.random() - 0.5) * 0.8, vy: -(Math.random() * 1.6 + 0.6), life: 1, r: Math.random() * 1.8 + 0.6 });
    }
  }
  function drawSparks() {
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx + Math.sin(s.y / 30) * 0.3; s.y += s.vy; s.life -= 0.012;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      sctx.beginPath(); sctx.arc(s.x, s.y, s.r, 0, 6.283);
      sctx.fillStyle = `rgba(255,${(150 + 80 * s.life) | 0},60,${s.life})`;
      sctx.shadowBlur = 10; sctx.shadowColor = "rgba(255,120,30,.9)";
      sctx.fill();
    }
  }

  // ---------- loop ----------
  function frame(t) {
    let active = false;
    for (const b of burners) {
      const r = b.sec.getBoundingClientRect();
      const near = r.bottom > -innerHeight && r.top < innerHeight * 2;
      const p = Math.max(-0.2, Math.min(1.3, progressOf(b)));
      b.p = p;
      const burning = p > -CHAR && p < 1 + EDGE;
      if (near && (burning || Math.abs(p - b.drawnP) > 0.001)) { draw(b, t); b.drawnP = p; }
      if (near && burning) { active = true; emit(b); }
      const gone = p >= 1 + EDGE;
      if (b.sec.inert !== gone) b.sec.inert = gone;
      b.sec.classList.toggle("is-ash", gone);
    }
    drawSparks();
    document.documentElement.classList.toggle("is-burning", active);
    requestAnimationFrame(frame);
  }
  addEventListener("resize", () => { burners.forEach((b) => b.resize()); sizeSparks(); });
  requestAnimationFrame(frame);

  // Replay starts again from an intact page
  const replay = document.querySelector("[data-replay]");
  replay && replay.addEventListener("click", () => { finaleStart = 0; });
})();
