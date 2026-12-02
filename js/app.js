/* ==========================================================================
   Malita — Our Little Universe · app
   No build step, no dependencies. Content comes from js/config.js.
   ========================================================================== */
(() => {
  "use strict";
  const S = window.SITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), S);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const HEART = '<svg class="heart" viewBox="0 0 64 58" aria-hidden="true"><path d="M32 54S4 37 4 18C4 9 11 3 18.5 3 25 3 29.5 7 32 12c2.5-5 7-9 13.5-9C53 3 60 9 60 18c0 19-28 36-28 36z"/></svg><span class="sr-only">love</span>';
  const rich = (t) => esc(t).replace(/(\S*)\s*❤️/g, (_, w) => `<span class="nowrap">${w}${HEART}</span>`);
  const pad2 = (n) => String(n).padStart(2, "0");

  /* ---------------------------------------------------------- photos ---- */
  // All media goes through VAULT (js/vault.js), which decrypts it after the passcode.
  // Without a vault (local editing) paths are used as-is.
  const asset = (path) => (window.VAULT ? window.VAULT.url(path) : Promise.resolve(path));
  function photoSrc(id, w) { return `images/${id}-${w}.webp`; }
  function pickWidth(p, share) {
    const need = Math.min(innerWidth, 1400) * Math.min(devicePixelRatio || 1, 2) * share;
    return p.sizes.find((w) => w >= need) || p.sizes[p.sizes.length - 1];
  }
  const nearIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return; nearIO.unobserve(e.target); e.target._load();
  }), { rootMargin: "900px 0px" });
  function makePhoto(id, { wide = false } = {}) {
    const p = S.photos[id];
    const wrap = document.createElement("div");
    wrap.className = "ph";
    if (!p) { wrap.classList.add("broken"); console.warn("Unknown photo id:", id); return wrap; }
    asset(`images/${id}-blur.webp`).then((u) => (wrap.style.backgroundImage = `url(${u})`)).catch(() => {});
    const img = new Image();
    img.alt = p.alt || "";
    img.decoding = "async";
    img.draggable = false;
    img.width = p.w; img.height = p.h;
    img.style.objectPosition = p.focus || "50% 50%";
    img.addEventListener("load", () => img.classList.add("loaded"));
    img.addEventListener("error", () => { wrap.classList.add("broken"); console.warn("Photo failed:", id); });
    wrap._load = () => asset(photoSrc(id, pickWidth(p, wide ? 1 : 0.75)))
      .then((u) => (img.src = u)).catch(() => wrap.classList.add("broken"));
    nearIO.observe(wrap);
    wrap.append(img);
    return wrap;
  }

  /* --------------------------------------------------------- content ---- */
  function splitWords(el, text) {
    el.setAttribute("aria-label", text.replace(/❤️/g, "").trim());
    el.innerHTML = text.split(/\s+/).map((w, i) =>
      `<span class="w" aria-hidden="true"><span style="--i:${i}">${rich(w)}</span></span>`).join(" ");
  }
  $$("[data-text]").forEach((el) => {
    const t = get(el.dataset.text);
    if (t == null) return;
    el.classList.contains("split") ? splitWords(el, t) : (el.innerHTML = rich(t));
  });
  $$("[data-paragraphs]").forEach((el) => {
    el.innerHTML = (get(el.dataset.paragraphs) || []).map((t, i) => `<p style="--i:${i}">${rich(t)}</p>`).join("");
  });
  $$("[data-paragraphs-inline]").forEach((el) => {
    el.innerHTML = (get(el.dataset.paragraphsInline) || []).map((t) => `<span class="env-p">${rich(t)}</span>`).join("");
  });
  $$("[data-text-her]").forEach((el) => (el.textContent = S.her + ","));
  $$("[data-text-him]").forEach((el) => (el.textContent = S.him));
  $$("[data-year]").forEach((el) => (el.textContent = S.milestone.iso.slice(0, 4)));
  $("[data-signature]").textContent = S.letter.signature;
  $("[data-enter-label]").textContent = S.opening.button;
  $("[data-opening-lines]").innerHTML = S.opening.lines.map((t) => `<p>${rich(t)}</p>`).join("");
  $("[data-finale-lines]").innerHTML = S.finale.lines.map((t) => `<p>${rich(t)}</p>`).join("");
  document.title = S.title;

  // Opening background (heavily blurred, so the small size is plenty)
  const ob = $("[data-photo-bg]");
  ob.onerror = () => ob.remove();
  asset(photoSrc(S.placement.opening, 640)).then((u) => (ob.src = u)).catch(() => ob.remove());

  // Placed photos
  $$("[data-photo]").forEach((slot) => {
    const key = slot.dataset.photo;
    const id = get("placement." + key);
    const ph = makePhoto(id, { wide: key === "nextChapter" });
    if (slot.hasAttribute("data-kenburns")) ph.querySelector("img").dataset.kenburns = "";
    slot.replaceWith(ph);
  });

  /* --------------------------------------------------------- gallery ---- */
  const galleryIds = S.gallery.filter((id) => S.photos[id]);
  function autoLayout(ids) {
    const out = []; const cycle = ["full", "overlap", "offset", "inset"]; let c = 0;
    for (let i = 0; i < ids.length; i++) {
      const p = S.photos[ids[i]];
      let layout = p.layout || (p.w > p.h * 1.15 ? "wide" : cycle[c++ % cycle.length]);
      if (layout === "overlap") {
        const n = ids[i + 1] && S.photos[ids[i + 1]];
        if (n && !n.layout && n.h >= n.w) { out.push({ layout, ids: [ids[i], ids[i + 1]] }); i++; continue; }
        layout = "offset";
      }
      out.push({ layout, ids: [ids[i]] });
    }
    return out;
  }
  const gallery = $("[data-gallery]");
  autoLayout(galleryIds).forEach((block) => {
    const item = document.createElement("figure");
    item.className = `g-item g--${block.layout}`;
    const wide = block.layout === "full" || block.layout === "wide";
    const frameFor = (id) => {
      const idx = galleryIds.indexOf(id);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "g-frame mask-reveal";
      btn.setAttribute("aria-label", `View photo: ${S.photos[id].caption || S.photos[id].alt}`);
      btn.append(makePhoto(id, { wide }));
      btn.addEventListener("click", () => openLightbox(idx, btn));
      const cap = document.createElement("figcaption");
      cap.className = "g-cap reveal";
      cap.innerHTML = `<small>${pad2(idx + 1)}</small><span>${esc(S.photos[id].caption || "")}</span>`;
      return [btn, cap];
    };
    if (block.layout === "overlap") {
      block.ids.forEach((id) => { const sub = document.createElement("div"); sub.className = "g-sub"; sub.append(...frameFor(id)); item.append(sub); });
    } else if (block.layout === "inset") {
      const [btn, cap] = frameFor(block.ids[0]); const mat = document.createElement("div");
      mat.className = "g-mat"; mat.append(btn); item.append(mat, cap);
    } else {
      item.append(...frameFor(block.ids[0]));
    }
    if (block.layout === "offset") item.dataset.parallax = "0.04";
    gallery.append(item);
  });

  /* ------------------------------------------------------------ films ---- */
  const films = [];
  const filmList = (S.films && S.films.list) || [];
  if (!filmList.length) { const w = $("[data-films-wrap]"); w && w.remove(); }
  const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  filmList.forEach((f, i) => {
    const fig = document.createElement("figure");
    fig.className = "film";
    fig.innerHTML = `
      <div class="film__frame mask-reveal" role="button" tabindex="0" aria-label="Play video: ${esc(f.caption || "video " + (i + 1))}">
        <video playsinline preload="none" disablepictureinpicture controlslist="nodownload noplaybackrate" aria-hidden="true"></video>
        <span class="film__play">${PLAY_ICON}</span>
        <span class="film__bar"><span></span></span>
        <button class="film__full" type="button" aria-label="Watch full screen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
      </div>
      <figcaption class="reveal"><span>${esc(f.caption || "")}</span></figcaption>`;
    const frame = fig.querySelector(".film__frame"), video = fig.querySelector("video"), bar = fig.querySelector(".film__bar span");
    asset(`videos/${f.id}-poster.webp`).then((u) => (frame.style.backgroundImage = `url(${u})`)).catch(() => {});
    let ready = null;
    const load = () => ready || (ready = asset(`videos/${f.id}.mp4`).then((u) => { video.src = u; }));
    const toggle = () => {
      if (!video.paused) { video.pause(); return; }
      fig.classList.add("loading");
      load().then(() => video.play()).catch((e) => { console.warn("Video failed:", f.id, e); showToast("This video couldn't play."); })
        .finally(() => fig.classList.remove("loading"));
    };
    frame.addEventListener("click", (e) => { if (!e.target.closest(".film__full")) toggle(); });
    frame.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    fig.querySelector(".film__full").addEventListener("click", (e) => {
      e.stopPropagation();
      load().then(() => {
        if (video.paused) video.play().catch(() => {});
        if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
        else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      });
    });
    video.addEventListener("play", () => {
      fig.classList.add("started", "playing");
      films.forEach((o) => { if (o !== video && !o.paused) o.pause(); });
      songPausedFor(video);
    });
    video.addEventListener("pause", () => { fig.classList.remove("playing"); songResumeAfter(video); });
    video.addEventListener("ended", () => { fig.classList.remove("playing"); video.currentTime = 0; bar.style.transform = "scaleX(0)"; });
    video.addEventListener("timeupdate", () => { if (video.duration) bar.style.transform = `scaleX(${video.currentTime / video.duration})`; });
    films.push(video);
    $("[data-films]").append(fig);
  });
  // Background song steps aside while a video with sound plays
  let songWasPlaying = false, songOwner = null;
  function songPausedFor(v) {
    const a = $("[data-audio]");
    if (!songOwner) songWasPlaying = !a.paused;
    songOwner = v;
    if (!a.paused) a.pause();
  }
  function songResumeAfter(v) {
    setTimeout(() => {
      if (songOwner !== v || films.some((o) => !o.paused)) return;
      songOwner = null;
      if (songWasPlaying) $("[data-audio]").play().catch(() => {});
    }, 250);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) films.forEach((v) => v.pause()); });

  /* ---------------------------------------------------- little notes ---- */
  $("[data-notes]").innerHTML = S.littleThings.notes.map((t, i) => `
    <li class="reveal" style="transition-delay:${i * 90}ms">
      <button class="note" type="button" aria-pressed="false" aria-label="Little thing ${i + 1}">
        <span class="note__face note__front" aria-hidden="true"><span class="note__num">${pad2(i + 1)}</span><span class="note__tap">Open</span></span>
        <span class="note__face note__back"><p>${rich(t)}</p><small>${pad2(i + 1)} / ${pad2(S.littleThings.notes.length)}</small></span>
      </button>
    </li>`).join("");
  $$(".note").forEach((n) => n.addEventListener("click", () => {
    const open = n.classList.toggle("open");
    n.setAttribute("aria-pressed", open);
  }));

  /* ------------------------------------------------------- chapters ---- */
  const chapterSections = $$("[data-chapter]");
  $("[data-chapter-list]").innerHTML = chapterSections.map((s, i) =>
    `<li style="--i:${i}"><a href="#${s.id}">${esc(s.dataset.chapter)}</a></li>`).join("");
  const menu = $("#chapters"), menuBtn = $("[data-menu-toggle]");
  function setMenu(open) {
    menuBtn.setAttribute("aria-expanded", open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add("open")); document.body.style.overflow = "hidden"; }
    else { menu.classList.remove("open"); document.body.style.overflow = ""; setTimeout(() => { if (!menu.classList.contains("open")) menu.hidden = true; }, 900); }
  }
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });

  /* --------------------------------------------------------- reveals ---- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      (proxies.get(el) || [el]).forEach((t) => t.classList.add("in"));
      if (proxies.has(el)) { io.unobserve(el); return; }
      el.classList.add("in");
      if (el.classList.contains("paper")) setTimeout(() => el.classList.add("signed"), reduced ? 0 : 1600);
      if (el.classList.contains("finale")) revealFinale();
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  // A clip-path'd element reports as invisible to IntersectionObserver, so masked
  // images are observed through their (unclipped) parent instead.
  const proxies = new Map();
  const observeAll = () => {
    proxies.clear();
    $$(".reveal, .split, .prose, .paper, .finale").forEach((el) => io.observe(el));
    $$(".mask-reveal").forEach((el) => {
      const host = el.parentElement;
      if (!proxies.has(host)) proxies.set(host, []);
      proxies.get(host).push(el);
      io.observe(host);
    });
  };

  function revealFinale() {
    $$("[data-finale-lines] p").forEach((p, i) => setTimeout(() => p.classList.add("in"), reduced ? 0 : 500 + i * 1300));
  }

  /* -------------------------------------------- scroll: bar, parallax ---- */
  const topbar = $(".topbar"), bar = $(".progress span");
  const darkSections = $$(".yes, .next");
  const parallaxEls = () => $$("[data-parallax]");
  let lastY = 0, ticking = false, pEls = [];
  function onScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    topbar.classList.toggle("is-solid", y > 60);
    topbar.classList.toggle("is-hidden", y > lastY && y > 300 && menuBtn.getAttribute("aria-expanded") !== "true");
    lastY = y;
    const probe = 40;
    topbar.classList.toggle("on-dark", darkSections.some((s) => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; }));
    if (!reduced) pEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) return;
      const d = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(el.dataset.parallax);
      el.style.translate = `0 ${(-d).toFixed(1)}px`;
    });
    ticking = false;
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", () => requestAnimationFrame(onScroll));

  const sectionIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      $$("#chapters a").forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { threshold: 0.35 });
  chapterSections.forEach((s) => sectionIO.observe(s));

  /* ------------------------------------------------------- particles ---- */
  class Particles {
    constructor(canvas) {
      this.c = canvas; this.ctx = canvas.getContext("2d");
      this.n = reduced ? 0 : +canvas.dataset.particles || 20;
      this.gold = canvas.classList.contains("particles--gold");
      this.running = false; this.p = [];
      this.resize(); addEventListener("resize", () => this.resize());
      new IntersectionObserver(([e]) => (e.isIntersecting ? this.start() : this.stop())).observe(canvas);
    }
    resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = this.c.getBoundingClientRect();
      this.w = r.width; this.h = r.height; this.c.width = r.width * dpr; this.c.height = r.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = r.width < 600;
      this.p = Array.from({ length: Math.round(this.n * (mobile ? .6 : 1)) }, () => this.spawn(true));
    }
    spawn(any) {
      return { x: Math.random() * this.w, y: any ? Math.random() * this.h : this.h + 10, r: Math.random() * 1.8 + .4,
        vy: -(Math.random() * .25 + .08), vx: (Math.random() - .5) * .12, ph: Math.random() * 6.28, a: Math.random() * .5 + .25 };
    }
    start() { if (this.running || !this.n) return; this.running = true; const loop = (t) => { if (!this.running) return; this.draw(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
    stop() { this.running = false; }
    draw(t) {
      const { ctx } = this; ctx.clearRect(0, 0, this.w, this.h);
      for (const p of this.p) {
        p.y += p.vy; p.x += p.vx + Math.sin(t / 1800 + p.ph) * .12;
        if (p.y < -10) Object.assign(p, this.spawn(false));
        const tw = .6 + .4 * Math.sin(t / 900 + p.ph);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = this.gold ? `rgba(232,210,170,${p.a * tw})` : `rgba(232,198,196,${p.a * tw})`;
        ctx.shadowBlur = 8; ctx.shadowColor = this.gold ? "rgba(232,210,170,.8)" : "rgba(232,198,196,.8)";
        ctx.fill();
      }
    }
  }
  $$("canvas.particles").forEach((c) => new Particles(c));

  /* ---------------------------------------------------------- envelope ---- */
  const env = $("[data-envelope]"), envHint = $("[data-envelope-hint]");
  function measureEnvelope() {
    if (!env.classList.contains("open")) return;
    const inner = $(".envelope__letter-inner", env), envH = env.offsetHeight;
    const lh = inner.scrollHeight + 4;
    env.style.setProperty("--lh", lh + "px");
    const lift = envH * 0.45;
    env.style.setProperty("--lift", lift + "px");
    env.style.setProperty("--room", Math.max(0, lh + lift - envH * 0.96 + 12) + "px");
  }
  env.addEventListener("click", () => {
    const open = env.classList.toggle("open");
    env.setAttribute("aria-expanded", open);
    envHint.style.opacity = open ? 0 : 1;
    if (open) measureEnvelope(); else { ["--lh", "--lift", "--room"].forEach((v) => env.style.removeProperty(v)); }
  });
  addEventListener("resize", measureEnvelope);
  document.fonts && document.fonts.ready.then(measureEnvelope);

  /* ---------------------------------------------------------- lightbox ---- */
  const lb = $("[data-lightbox]"), lbImg = $("[data-lb-img]"), lbCap = $("[data-lb-caption]"), lbCount = $("[data-lb-count]");
  let lbIndex = 0, lbReturn = null;
  function showLb(i) {
    lbIndex = (i + galleryIds.length) % galleryIds.length;
    const id = galleryIds[lbIndex], p = S.photos[id];
    lbImg.classList.remove("loaded");
    lbImg.onload = () => lbImg.classList.add("loaded");
    lbImg.onerror = () => { lbCap.textContent = "This photo couldn't load."; };
    lbImg.alt = p.alt || "";
    lbImg.removeAttribute("src");
    asset(photoSrc(id, p.sizes[p.sizes.length - 1])).then((u) => { if (galleryIds[lbIndex] === id) lbImg.src = u; });
    lbCap.textContent = p.caption || "";
    lbCount.textContent = `${pad2(lbIndex + 1)} / ${pad2(galleryIds.length)}`;
  }
  function openLightbox(i, from) {
    lbReturn = from; showLb(i); lb.hidden = false; document.body.style.overflow = "hidden";
    requestAnimationFrame(() => lb.classList.add("open")); $("[data-lb-close]").focus();
  }
  function closeLightbox() {
    lb.classList.remove("open"); document.body.style.overflow = "";
    setTimeout(() => { lb.hidden = true; lbReturn && lbReturn.focus({ preventScroll: true }); }, 400);
  }
  $("[data-lb-close]").addEventListener("click", closeLightbox);
  $("[data-lb-prev]").addEventListener("click", () => showLb(lbIndex - 1));
  $("[data-lb-next]").addEventListener("click", () => showLb(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lightbox__figure")) closeLightbox(); });
  let tx = 0, ty = 0;
  lb.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) showLb(lbIndex + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeLightbox();
  });
  addEventListener("keydown", (e) => {
    if (!lb.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") showLb(lbIndex + 1);
      if (e.key === "ArrowLeft") showLb(lbIndex - 1);
      if (e.key === "Tab") { const f = $$("button", lb); const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    } else if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") setMenu(false);
  });

  /* ------------------------------------------------------------- music ---- */
  const audio = $("[data-audio]"), player = $("[data-player]"), playBtn = $("[data-play]");
  const seek = $("[data-seek]"), curEl = $("[data-cur]"), durEl = $("[data-dur]"), toast = $("[data-toast]");
  const hasSong = !!(S.song && S.song.src);
  if (!hasSong) { const n = $(".opening__note"); if (n) n.remove(); }
  $("[data-song-title]").textContent = hasSong ? S.song.title : "";
  $("[data-song-artist]").textContent = hasSong ? S.song.artist : "";
  const ring = $("[data-ring]"), RING = 2 * Math.PI * 27, moreBtn = $("[data-more]"), panel = $("[data-panel]");
  function setPanel(open) {
    moreBtn.setAttribute("aria-expanded", open);
    panel.hidden = !open;
  }
  moreBtn.addEventListener("click", (e) => { e.stopPropagation(); setPanel(panel.hidden); });
  document.addEventListener("click", (e) => { if (!panel.hidden && !e.target.closest("[data-player]")) setPanel(false); });
  addEventListener("scroll", () => { if (!panel.hidden && !panel.contains(document.activeElement)) setPanel(false); }, { passive: true });
  const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}` : "–:––");
  let seeking = false, audioFailed = false, toastTimer;

  function showToast(html, ms = 5000) {
    toast.innerHTML = html; toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add("show"));
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(hideToast, ms);
  }
  function hideToast() { toast.classList.remove("show"); setTimeout(() => (toast.hidden = true), 500); }

  let audioReady = null;
  function loadAudio() {
    if (!hasSong) return Promise.resolve();
    if (!audioReady) audioReady = asset(S.song.src).then((u) => { audio.src = u; audio.preload = "auto"; audio.load(); })
      .catch(() => audio.dispatchEvent(new Event("error")));
    return audioReady;
  }
  loadAudio(); // start fetching/decrypting the song straight away
  function play() {
    if (!hasSong) return Promise.resolve();
    if (audioFailed) { showToast("Our song couldn't load, but the story is all here. ❤️".replace("❤️", HEART)); return Promise.resolve(); }
    return loadAudio().then(() => audio.play()).then(hideToast).catch((err) => {
      if (err && err.name === "NotAllowedError") {
        showToast(`Tap to start our song <button type="button" data-toast-play>Play</button>`, 0);
        $("[data-toast-play]").addEventListener("click", () => play());
      } else if (err && err.name !== "AbortError") console.warn("Playback problem:", err);
    });
  }
  playBtn.addEventListener("click", () => (audio.paused ? play() : audio.pause()));
  audio.addEventListener("play", () => {
    if (typeof films !== "undefined") films.forEach((v) => { if (!v.paused) v.pause(); });
    songOwner = null; player.classList.add("playing"); playBtn.setAttribute("aria-label", "Pause our song"); });
  audio.addEventListener("pause", () => { player.classList.remove("playing"); playBtn.setAttribute("aria-label", "Play our song"); });
  audio.addEventListener("ended", () => { audio.currentTime = 0; ring.style.strokeDashoffset = RING; });
  audio.addEventListener("loadedmetadata", () => (durEl.textContent = fmt(audio.duration)));
  audio.addEventListener("timeupdate", () => {
    if (seeking || !audio.duration) return;
    const v = (audio.currentTime / audio.duration) * 1000;
    seek.value = v; seek.style.setProperty("--p", v / 10 + "%");
    ring.style.strokeDashoffset = RING * (1 - v / 1000);
    curEl.textContent = fmt(audio.currentTime);
  });
  audio.addEventListener("error", () => {
    audioFailed = true; player.classList.add("error"); player.classList.remove("playing"); seek.disabled = true;
    durEl.textContent = "–:––";
    showToast("Our song couldn't load, but the story is all here. " + HEART);
    console.warn("Audio failed to load:", S.song.src);
  });
  seek.addEventListener("input", () => {
    seeking = true; seek.style.setProperty("--p", seek.value / 10 + "%");
    if (audio.duration) curEl.textContent = fmt((seek.value / 1000) * audio.duration);
  });
  seek.addEventListener("change", () => {
    loadAudio();
    if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration;
    seeking = false;
  });
  if (hasSong && "mediaSession" in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: S.song.title, artist: S.song.artist, album: S.title,
        artwork: [{ src: "images/icon-512.png", sizes: "512x512", type: "image/png" }] });
      navigator.mediaSession.setActionHandler("play", play);
      navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    } catch (_) { /* optional */ }
  }

  /* ----------------------------------------------- opening & replay ---- */
  const opening = $("#opening"), enterBtn = $("[data-enter]");
  let openingTimers = [];
  function runOpening() {
    openingTimers.forEach(clearTimeout); openingTimers = [];
    const lines = $$("[data-opening-lines] p");
    lines.forEach((p) => p.classList.remove("in")); enterBtn.classList.remove("in");
    const t0 = reduced ? 0 : 900, gap = reduced ? 0 : 1900;
    lines.forEach((p, i) => openingTimers.push(setTimeout(() => p.classList.add("in"), t0 + i * gap)));
    openingTimers.push(setTimeout(() => enterBtn.classList.add("in"), t0 + lines.length * gap + 200));
  }
  function enter() {
    window.track && window.track("entered", "Tapped Enter our little world");
    play();
    opening.classList.add("is-leaving");
    document.body.classList.remove("is-locked");
    player.hidden = !hasSong;
    if (hasSong) setTimeout(() => player.classList.add("show"), reduced ? 0 : 1300);
    setTimeout(() => { opening.classList.add("is-gone"); }, reduced ? 50 : 1600);
    pEls = parallaxEls(); observeAll(); onScroll();
    setTimeout(() => $("#beginning h2").focus?.({ preventScroll: true }), 1700);
  }
  enterBtn.addEventListener("click", enter);

  function resetStory() {
    $$(".in").forEach((el) => { if (!el.closest("#opening")) el.classList.remove("in"); });
    $$(".paper").forEach((p) => p.classList.remove("signed"));
    films.forEach((v) => { v.pause(); v.currentTime = 0; });
    $$(".film").forEach((f) => f.classList.remove("started", "playing"));
    $$(".note.open").forEach((n) => { n.classList.remove("open"); n.setAttribute("aria-pressed", "false"); });
    if (env.classList.contains("open")) env.click();
  }
  $("[data-replay]").addEventListener("click", () => {
    opening.classList.remove("is-gone");
    opening.style.transition = "none"; opening.classList.add("is-leaving"); void opening.offsetWidth;
    opening.style.transition = ""; opening.classList.remove("is-leaving");
    setTimeout(() => {
      document.body.classList.add("is-locked");
      scrollTo({ top: 0, behavior: "instant" });
      resetStory();
      audio.pause(); if (audio.readyState) audio.currentTime = 0;
      player.classList.remove("show");
      runOpening();
    }, reduced ? 50 : 1500);
  });

  /* ------------------------------------------------- copy deterrents ---- */
  // A web page cannot block screenshots or screen recording (no browser allows it).
  // These make casual saving harder and hide the photos when the page loses focus.
  const PHOTO_SEL = ".ph, .lightbox__figure, .opening__bg, .film";
  addEventListener("contextmenu", (e) => { if (e.target.closest(PHOTO_SEL) || e.target.tagName === "IMG") e.preventDefault(); });
  addEventListener("dragstart", (e) => { if (e.target.tagName === "IMG") e.preventDefault(); });
  const veil = (on) => document.documentElement.classList.toggle("is-veiled", on);
  addEventListener("blur", () => veil(true));
  addEventListener("focus", () => veil(false));
  document.addEventListener("visibilitychange", () => veil(document.hidden));
  addEventListener("keydown", (e) => {
    const k = e.key || "";
    if (k === "PrintScreen" || (e.metaKey && e.shiftKey && /^[345s]$/i.test(k)) || (e.ctrlKey && e.key === "p")) {
      if (e.ctrlKey && e.key === "p") e.preventDefault();
      veil(true); setTimeout(() => veil(!document.hasFocus()), 1500);
    }
  });
  addEventListener("keyup", (e) => { if (e.key === "PrintScreen") { veil(true); setTimeout(() => veil(!document.hasFocus()), 1500); } });

  $("#beginning h2").setAttribute("tabindex", "-1");
  runOpening();
  onScroll();
})();
