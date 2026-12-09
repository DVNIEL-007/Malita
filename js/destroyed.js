/* ==========================================================================
   DESTROYED — shown instead of the story when `destroyed` is set in config.js.
   Sequence: the "world" (a photo) appears → rumble → explosion (flash, boom,
   shake, fireball, shockwave, the photo shatters and scatters, sparks, debris
   sounds) → smoke and embers → the song returns slowed and warped →
   the message burns in. All sound is synthesised with the Web Audio API.
   ========================================================================== */
window.__startVoid = (opts) => {
  opts = opts || {};
  const S = window.SITE || {};
  const cfg = S.destroyed || {};
  const text = cfg.text || "Sorry. World destroyed.";
  const PHOTO = "images/" + (cfg.photo || "kiss") + "-1080.webp";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const asset = (p) => (window.VAULT ? window.VAULT.url(p) : Promise.resolve(p));
  document.body.classList.add("is-destroyed");
  document.title = "—";

  // ---------------- DOM ----------------
  const root = document.createElement("div");
  root.className = "void";
  root.innerHTML = `
    <canvas class="void__fx" aria-hidden="true"></canvas>
    <div class="void__flash" aria-hidden="true"></div>
    <p class="void__text" aria-live="polite"></p>
    <button class="void__tap" type="button" hidden>tap</button>`;
  document.body.append(root);
  const fx = root.querySelector(".void__fx"), ctx = fx.getContext("2d");
  const flash = root.querySelector(".void__flash"), msg = root.querySelector(".void__text");
  const cut = text.indexOf(". ");
  const lines = cut > 0 ? [text.slice(0, cut + 1), text.slice(cut + 2)] : [text];
  msg.innerHTML = lines.map((l, i) => `<span class="void__line" style="--d:${i * 1.6}s">${[...l].map((ch, j) =>
    `<span class="void__ch" style="--j:${j}">${ch === " " ? "&nbsp;" : ch.replace(/[&<>]/g, "")}</span>`).join("")}</span>`).join("");
  msg.setAttribute("aria-label", text);

  let W, H, DPR;
  function size() { DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; fx.width = W * DPR; fx.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  size(); addEventListener("resize", size);

  // ---------------- AUDIO ----------------
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = window.__voidAudio || null;
  let master, noiseBuf;
  function audioInit() {
    if (!ac && AC) { try { ac = new AC(); } catch (_) { ac = null; } }
    if (!ac) return false;
    if (ac.state === "suspended") ac.resume();
    master = ac.createDynamicsCompressor();
    master.threshold.value = -10; master.ratio.value = 6;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const noise = (dur) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = dur > 3; return s; };
  function curve(k) { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; }

  function rumble(t, dur) { // low rising rumble before the blast
    const n = noise(dur), lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = "lowpass"; lp.frequency.setValueAtTime(60, t); lp.frequency.linearRampToValueAtTime(220, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + dur);
    n.connect(lp).connect(g).connect(master); n.start(t); n.stop(t + dur + 0.05);
  }
  function boom(t) {
    // crack
    const c = noise(1), hp = ac.createBiquadFilter(), cg = ac.createGain();
    hp.type = "highpass"; hp.frequency.value = 1200;
    cg.gain.setValueAtTime(1.4, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    c.connect(hp).connect(cg).connect(master); c.start(t); c.stop(t + 0.4);
    // body: noise through a falling low-pass, distorted
    const b = noise(4), lp = ac.createBiquadFilter(), sh = ac.createWaveShaper(), bg = ac.createGain();
    lp.type = "lowpass"; lp.frequency.setValueAtTime(6000, t); lp.frequency.exponentialRampToValueAtTime(90, t + 1.6);
    sh.curve = curve(30); bg.gain.setValueAtTime(1.6, t); bg.gain.exponentialRampToValueAtTime(0.001, t + 3.8);
    b.connect(lp).connect(sh).connect(bg).connect(master); b.start(t); b.stop(t + 4);
    // sub thump
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    og.gain.setValueAtTime(1.8, t); og.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    o.connect(og).connect(master); o.start(t); o.stop(t + 2.3);
    // long rolling tail
    const r = noise(8), rl = ac.createBiquadFilter(), rg = ac.createGain();
    rl.type = "lowpass"; rl.frequency.value = 160;
    rg.gain.setValueAtTime(0.0001, t); rg.gain.linearRampToValueAtTime(0.9, t + 0.4); rg.gain.exponentialRampToValueAtTime(0.001, t + 7);
    r.connect(rl).connect(rg).connect(master); r.start(t); r.stop(t + 7.2);
  }
  function debris(t) { // pieces scattering and landing: clicks, crunches, glass
    for (let i = 0; i < 70; i++) {
      const at = t + 0.15 + Math.pow(Math.random(), 1.6) * 2.6;
      const n = noise(0.2), bp = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
      bp.type = "bandpass"; bp.frequency.value = 900 + Math.random() * 5000; bp.Q.value = 2 + Math.random() * 6;
      const v = (0.15 + Math.random() * 0.5) * (1 - (at - t) / 3.2);
      g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.03 + Math.random() * 0.09);
      let node = n.connect(bp).connect(g);
      if (p) { p.pan.value = Math.random() * 2 - 1; node = node.connect(p); }
      node.connect(master); n.start(at, Math.random() * 2); n.stop(at + 0.15);
    }
    for (let i = 0; i < 16; i++) { // glass tinkles
      const at = t + 0.3 + Math.random() * 2.2, o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = 2500 + Math.random() * 4500;
      g.gain.setValueAtTime(0.05 + Math.random() * 0.06, at); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.25 + Math.random() * 0.4);
      o.connect(g).connect(master); o.start(at); o.stop(at + 0.7);
    }
  }
  async function brokenSong(t) { // the song, slowed, warped and crackling
    try {
      const url = await asset(S.song && S.song.src ? S.song.src : "audio/best-part.mp3");
      const buf = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer());
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      src.playbackRate.value = 0.74;
      const wob = ac.createOscillator(), wobG = ac.createGain();       // tape warble
      wob.frequency.value = 0.35; wobG.gain.value = 45; wob.connect(wobG).connect(src.detune); wob.start();
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 1.4;
      const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 120;
      const sh = ac.createWaveShaper(); sh.curve = curve(4);
      const dl = ac.createDelay(1.5), fb = ac.createGain(), wet = ac.createGain();  // hollow echo
      dl.delayTime.value = 0.42; fb.gain.value = 0.38; wet.gain.value = 0.45;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 5);
      src.connect(hp).connect(sh).connect(lp).connect(g);
      lp.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(g);
      g.connect(master);
      src.start(t, 20);
      // vinyl crackle
      const cr = noise(10), cb = ac.createBiquadFilter(), cg = ac.createGain();
      cb.type = "highpass"; cb.frequency.value = 3000;
      const crackle = ac.createScriptProcessor ? null : null; // (kept simple)
      cg.gain.setValueAtTime(0.0001, t); cg.gain.linearRampToValueAtTime(0.035, t + 3);
      cr.connect(cb).connect(cg).connect(master); cr.start(t);
      // occasional skips: the record catching
      setInterval(() => { if (ac.state !== "running") return; const now = ac.currentTime;
        g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0.08, now + 0.04); g.gain.linearRampToValueAtTime(0.55, now + 0.35); }, 6800);
    } catch (e) { console.warn("Song could not play:", e); }
  }

  // ---------------- VISUALS ----------------
  let img = null, shards = [], sparks = [], smoke = [], embers = [];
  let tBoom = Infinity, shake = 0, phase = "world", worldScale = 1.08;
  function cover(iw, ih) { const s = Math.max(W / iw, H / ih); return { w: iw * s, h: ih * s, x: (W - iw * s) / 2, y: (H - ih * s) / 2, s }; }

  function explode(now) {
    tBoom = now; phase = "boom"; shake = reduced ? 0 : 1;
    const cx = W / 2, cy = H * 0.46;
    if (img) { // shatter the photo into pieces
      const c = cover(img.naturalWidth, img.naturalHeight), cols = W < 600 ? 9 : 14, rows = Math.round(cols * H / W);
      const pw = W / cols, ph = H / rows;
      // jittered grid → each cell split into two jagged triangles
      const J = (v, m) => v + (Math.random() - 0.5) * m;
      const pts = [];
      for (let r = 0; r <= rows; r++) { pts.push([]); for (let q = 0; q <= cols; q++) {
        const edge = r === 0 || q === 0 || r === rows || q === cols;
        pts[r].push([edge ? q * pw : J(q * pw, pw * 0.7), edge ? r * ph : J(r * ph, ph * 0.7)]); } }
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const A = pts[r][q], B = pts[r][q + 1], C = pts[r + 1][q + 1], D = pts[r + 1][q];
        const tris = Math.random() < 0.5 ? [[A, B, C], [A, C, D]] : [[A, B, D], [B, C, D]];
        for (const tri of tris) {
          const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
          const xs = tri.map((v) => v[0]), ys = tri.map((v) => v[1]);
          const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
          const dx = mx - cx, dy = my - cy, dist = Math.hypot(dx, dy) + 1;
          const f = (7 + Math.random() * 15) * (1.15 - Math.min(0.75, dist / Math.max(W, H)));
          shards.push({ x: mx, y: my, poly: tri.map((v) => [v[0] - mx, v[1] - my]), bx: x0 - mx, by: y0 - my, bw: x1 - x0 + 1, bh: y1 - y0 + 1,
            sx: (x0 - c.x) / c.s, sy: (y0 - c.y) / c.s, sw: (x1 - x0 + 1) / c.s, shh: (y1 - y0 + 1) / c.s,
            vx: dx / dist * f * (0.6 + Math.random()), vy: dy / dist * f * (0.6 + Math.random()) - Math.random() * 5,
            rot: 0, vr: (Math.random() - 0.5) * 0.3, life: 1, burn: Math.random() * 0.6 });
        }
      }
    }
    for (let i = 0; i < (W < 600 ? 160 : 260); i++) {
      const a = Math.random() * 6.283, v = 4 + Math.random() * 22;
      sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, life: 1, r: Math.random() * 2 + 0.6 });
    }
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * 6.283, v = 1 + Math.random() * 4;
      smoke.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.8, r: 40 + Math.random() * 70, life: 1, g: 0.05 + Math.random() * 0.09 });
    }
    flash.classList.add("go");
  }

  function draw(now) {
    const t = Math.max(0, (now - tBoom) / 1000);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#050303"; ctx.fillRect(0, 0, W, H);
    if (shake > 0) { const m = shake * 26; ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m); shake *= 0.9; if (shake < 0.01) shake = 0; }

    if (phase === "world" && img) { // the calm before
      worldScale += 0.0006;
      const c = cover(img.naturalWidth, img.naturalHeight);
      const ox = c.x - (c.w * (worldScale - 1)) / 2, oy = c.y - (c.h * (worldScale - 1)) / 2, cw = c.w * worldScale, ch = c.h * worldScale;
      ctx.globalAlpha = Math.min(1, (now - worldStart) / 600);
      if (opts.glitch) {
        // corrupted: horizontal slices torn sideways, some missing, red/cyan ghosts
        const slices = 26, sh = H / slices;
        for (let i = 0; i < slices; i++) {
          if (Math.random() < 0.18) continue;                       // dropped lines
          const off = (Math.random() < 0.45 ? (Math.random() - 0.5) * 90 : 0);
          const sy = i * sh, srcY = (sy - oy) / ch * img.naturalHeight, srcH = sh / ch * img.naturalHeight;
          ctx.drawImage(img, 0, srcY, img.naturalWidth, srcH, ox + off, sy, cw, sh + 1);
        }
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.22;
        ctx.filter = "sepia(1) hue-rotate(-40deg) saturate(8)";
        ctx.drawImage(img, ox + 9, oy, cw, ch);
        ctx.filter = "sepia(1) hue-rotate(140deg) saturate(6)";
        ctx.drawImage(img, ox - 9, oy, cw, ch);
        ctx.filter = "none"; ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(0,0,0,.28)";
        for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);       // scan lines
        if (Math.random() < 0.35) { ctx.fillStyle = Math.random() < 0.5 ? "rgba(255,40,70,.5)" : "rgba(255,255,255,.55)"; ctx.fillRect(0, Math.random() * H, W, 2 + Math.random() * 10); }
      } else {
        ctx.drawImage(img, ox, oy, cw, ch);
      }
      ctx.globalAlpha = 1;
      const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)"); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    }
    if (phase !== "boom") return;
    const cx = W / 2, cy = H * 0.46;

    // smoke (behind)
    for (const s of smoke) {
      s.x += s.vx; s.y += s.vy; s.vx *= 0.985; s.vy = s.vy * 0.985 - 0.04; s.r += 1.1; s.life -= 0.0035;
      if (s.life <= 0 || s.r <= 0) continue;
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, `rgba(40,30,28,${s.g * s.life * 2})`); g.addColorStop(1, "rgba(40,30,28,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = "lighter";
    // fireball
    if (t < 1.9) {
      const k = Math.min(1, t / 0.3), fade = Math.pow(Math.max(0, 1 - t / 1.9), 1.6);
      const R = (Math.min(W, H) * 0.25 + Math.max(W, H) * 0.55 * k) * (1 + 0.06 * Math.sin(now / 40));
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, `rgba(255,250,230,${fade})`); g.addColorStop(0.18, `rgba(255,200,90,${fade * 0.95})`);
      g.addColorStop(0.42, `rgba(240,90,20,${fade * 0.75})`); g.addColorStop(0.7, `rgba(140,25,5,${fade * 0.35})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.globalCompositeOperation = "source-over";
    // shards of the photo: jagged pieces that tumble, char and glow at the edges
    if (img) for (const p of shards) {
      if (p.life <= 0) continue;
      p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.32; p.rot += p.vr * 0.6; p.life -= 0.0045 + p.burn * 0.005;
      if (p.y > H + 200) { p.life = 0; continue; }
      const L = Math.max(0, p.life), sc = 0.55 + 0.45 * L;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(sc, sc);
      ctx.globalAlpha = Math.min(1, L * 1.8);
      ctx.beginPath(); ctx.moveTo(p.poly[0][0], p.poly[0][1]); ctx.lineTo(p.poly[1][0], p.poly[1][1]); ctx.lineTo(p.poly[2][0], p.poly[2][1]); ctx.closePath();
      ctx.save(); ctx.clip();
      ctx.drawImage(img, p.sx, p.sy, p.sw, p.shh, p.bx, p.by, p.bw, p.bh);
      ctx.fillStyle = `rgba(16,7,4,${Math.min(0.92, (1 - L) * 1.15)})`; ctx.fillRect(p.bx, p.by, p.bw, p.bh); // charring
      ctx.restore();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(255,${(110 + 90 * L) | 0},30,${0.35 + 0.5 * (1 - L)})`; ctx.lineWidth = 1.4; ctx.stroke(); // ember edge
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";
    // shockwave ring
    if (t < 1.4) {
      const R = Math.max(1, t * Math.max(W, H) * 1.3), a = Math.max(0, 1 - t / 1.4);
      ctx.strokeStyle = `rgba(255,220,180,${a * 0.6})`; ctx.lineWidth = 2 + 26 * a;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
    }
    // sparks
    for (const s of sparks) {
      if (s.life <= 0) continue;
      s.x += s.vx; s.y += s.vy; s.vx *= 0.965; s.vy = s.vy * 0.965 + 0.18; s.life -= 0.009;
      ctx.strokeStyle = `rgba(255,${150 + 100 * s.life | 0},60,${s.life})`; ctx.lineWidth = s.r;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 1.6, s.y - s.vy * 1.6); ctx.stroke();
    }
    // embers drifting in the dark afterwards
    if (t > 1.2) {
      if (embers.length < (W < 600 ? 34 : 60) && Math.random() < 0.3) embers.push({ x: Math.random() * W, y: H + 10, v: 0.2 + Math.random() * 0.5, r: Math.random() * 1.6 + 0.4, s: Math.random() * 6.28 });
      for (const e of embers) {
        e.y -= e.v; e.s += 0.02; e.x += Math.sin(e.s) * 0.3;
        if (e.y < -10) { e.y = H + 10; e.x = Math.random() * W; }
        const a = Math.min(1, e.y / (H * 0.7)) * (0.55 + 0.35 * Math.sin(now / 280 + e.s * 4));
        if (a <= 0) continue;
      ctx.fillStyle = `rgba(255,130,40,${a})`; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(255,80,20,${a * 0.12})`; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 5, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = "source-over";
    // glowing ground haze
    const hz = ctx.createLinearGradient(0, H * 0.6, 0, H);
    hz.addColorStop(0, "rgba(60,14,4,0)"); hz.addColorStop(1, `rgba(60,14,4,${Math.min(0.5, t * 0.2)})`);
    ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);
  }

  let worldStart = performance.now();
  function loop(now) {
    try { draw(now); } catch (e) { console.warn("frame skipped:", e.message); }
    requestAnimationFrame(loop);              // never let one bad frame freeze the scene
  }

  // ---------------- SEQUENCE ----------------
  async function run() {
    const hasAudio = audioInit();
    try { const u = await asset(PHOTO); img = new Image(); img.src = u; await img.decode(); } catch (_) { img = null; }
    root.classList.add("on");
    worldStart = performance.now();
    requestAnimationFrame(loop);
    const T0 = hasAudio ? ac.currentTime : 0;
    const CALM = opts.calm || 1.9; // seconds of the world before it goes
    if (hasAudio) {
      rumble(T0 + 0.2, CALM - 0.2); boom(T0 + CALM); debris(T0 + CALM);
      // load the song only after the blast, so nothing competes with the animation
      setTimeout(() => brokenSong(Math.max(ac.currentTime + 0.1, T0 + CALM + 3.2)), (CALM + 2.2) * 1000);
    }
    setTimeout(() => explode(performance.now()), CALM * 1000);
    setTimeout(() => root.classList.add("speak"), (CALM + 3.4) * 1000);
  }

  // Needs a tap for sound if the passcode wasn't just typed (e.g. after a refresh)
  if (ac && ac.state !== "closed") run();
  else {
    const tap = root.querySelector(".void__tap");
    tap.hidden = false; root.classList.add("on", "waiting");
    tap.addEventListener("click", () => { tap.remove(); root.classList.remove("waiting"); run(); }, { once: true });
  }
};

/* ---------------- THE TRAP ----------------
   With destroyed.trigger = "scroll", the original site loads as normal.
   Once she has scrolled a little way in, the page starts to corrupt, the
   status screenshot flickers through, and then everything explodes. */
(() => {
  const S = window.SITE || {}, cfg = S.destroyed || {};
  if (cfg.trigger !== "scroll") { window.__startVoid(); return; }
  const asset = (p) => (window.VAULT ? window.VAULT.url(p) : Promise.resolve(p));
  const shotUrl = asset("images/" + (cfg.photo || "status") + "-1080.webp"); // decrypt early, quietly
  let fired = false;
  function check() {
    if (fired || document.body.classList.contains("is-locked")) return;
    if (scrollY < innerHeight * (cfg.after || 0.6)) return;
    fired = true; removeEventListener("scroll", check); corrupt();
  }
  addEventListener("scroll", check, { passive: true });

  async function corrupt() {
    const DUR = 3200;
    const html = document.documentElement, body = document.body;
    html.style.overflow = body.style.overflow = "hidden";           // no escaping it now
    const targets = [...document.querySelectorAll("main, .topbar, .progress")];
    const audio = document.querySelector("[data-audio]");
    const ac = window.__voidAudio;
    const url = await shotUrl.catch(() => null);
    const ov = document.createElement("div");
    ov.className = "glitch";
    ov.innerHTML = url ? `<img class="glitch__c" src="${url}" alt=""><img class="glitch__r" src="${url}" alt=""><img class="glitch__m" src="${url}" alt="">` : "";
    ov.innerHTML += `<div class="glitch__scan"></div><div class="glitch__bars"></div>`;
    body.append(ov);
    const imgs = [...ov.querySelectorAll("img")], bars = ov.querySelector(".glitch__bars");

    function staticBurst(len, vol) {
      if (!ac) return;
      const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.3 ? 1 : 0.3);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = b; f.type = "bandpass"; f.frequency.value = 800 + Math.random() * 3000; g.gain.value = vol;
      s.connect(f).connect(g).connect(ac.destination); s.start();
    }
    const t0 = performance.now(); let nextBurst = 0, nextRate = 0;
    (function tick(now) {
      const k = Math.min(1, (now - t0) / DUR), r = Math.random;
      // the page itself starts to tear
      const jx = (r() - 0.5) * 18 * k * k, sk = (r() - 0.5) * 6 * k * k;
      for (const el of targets) {
        el.style.filter = `contrast(${1 + k * 0.7}) saturate(${1 + k * 1.5}) hue-rotate(${(r() - 0.5) * 70 * k}deg)`;
        el.style.transform = r() < 0.2 + k * 0.5 ? `translateX(${jx}px) skewX(${sk}deg)` : "";
      }
      // the screenshot flickers through, more and more
      const show = r() < 0.04 + k * k * 0.75;
      const top = (r() * 90) | 0, h = (8 + r() * 40 * (0.3 + k)) | 0;
      imgs.forEach((im, i) => {
        im.style.opacity = show ? (i === 2 ? 0.45 + 0.35 * k : 0.65) : 0;
        im.style.transform = `translate(${(i === 0 ? -1 : i === 1 ? 1 : 0) * (4 + 14 * k) + jx}px, ${(r() - 0.5) * 6 * k}px)`;
        // always torn: only strips of it ever show, never the whole picture cleanly
        const h2 = Math.min(70, h + 30 * k);
        im.style.clipPath = `inset(${top}% 0 ${Math.max(0, 100 - top - h2)}% 0)`;
      });
      bars.style.opacity = r() < 0.15 + k * 0.5 ? 0.5 + 0.5 * k : 0;
      bars.style.backgroundPosition = `0 ${(r() * 400) | 0}px`;
      ov.style.opacity = 1;
      // the song stutters and warps
      if (audio && !audio.paused && now > nextRate) {
        nextRate = now + 120 + r() * (500 - 380 * k);
        audio.playbackRate = r() < 0.25 + 0.5 * k ? 0.55 + r() * 0.9 : 1;
        audio.volume = Math.max(0.15, 1 - r() * k);
      }
      if (now > nextBurst) { nextBurst = now + 140 + r() * (700 - 600 * k); staticBurst(0.04 + r() * 0.12 * (0.4 + k), 0.12 + 0.35 * k); }
      if (k < 1) return requestAnimationFrame(tick);
      // takeover complete → explode
      if (audio) { audio.pause(); audio.playbackRate = 1; }
      window.__startVoid({ calm: 0.9, glitch: true });
      setTimeout(() => { ov.remove(); targets.forEach((el) => { el.style.filter = ""; el.style.transform = ""; }); }, 600);
    })(t0);
  }
})();