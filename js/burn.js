/* ==========================================================================
   BURN — one continuous fire front sweeps down the page as she scrolls.
   Everything above it is burnt to ash and stays burnt for the rest of the
   visit (scrolling back up shows only ash). Each new visit starts whole.
   Rendered with a WebGL shader: flame tongues, smoke, embers, charring.
   Enabled with `burn: true` in config.js.
   ========================================================================== */
(() => {
  "use strict";
  const KEY = "malita-burn-v2";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document.documentElement;
  const sections = [...document.querySelectorAll("main > section")];
  const RES = 0.34; // fire is soft: render at ~42% of CSS size and let the browser smooth it

  const canvas = document.createElement("canvas");
  canvas.className = "burn-gl"; canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const sparkC = document.createElement("canvas");
  sparkC.className = "burn-sparks"; sparkC.setAttribute("aria-hidden", "true");
  document.body.append(sparkC);
  const sctx = sparkC.getContext("2d");

  // ---------------- burn front (document px) ----------------
  const docH = () => doc.scrollHeight;
  // Every visit starts whole; within a visit, what has burned stays burned.
  try { localStorage.removeItem(KEY); } catch (_) {}
  let front = -400;                    // displayed front (document px)
  let target = front;                  // where the front is heading (never goes back)
  let started = false, endTimer = 0;
  const FRONT_AT = 0.42;               // front sits ~42% down the screen while scrolling

  function updateTarget(now) {
    const y = scrollY, vh = innerHeight, H = docH();
    if (y > 40) started = true;
    if (started) target = Math.max(target, y + vh * FRONT_AT);
    if (y + vh >= H - 30) {            // reached the end: let the rest burn by itself
      if (!endTimer) endTimer = now + 3500;
      if (now > endTimer) target = Math.max(target, H + 400);
    }
  }

  // ---------------- WebGL fire ----------------
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `
precision mediump float;
uniform vec2 uRes; uniform float uScroll, uFront, uTime, uScale;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*n(p)+.3*n(p*2.03+vec2(1.7,9.2))+.15*n(p*4.1+vec2(5.3,2.8));}
vec3 fire(float t){
  t=clamp(t,0.,1.);
  vec3 c=mix(vec3(.08,.01,.0),vec3(.55,.06,.01),smoothstep(0.,.3,t));
  c=mix(c,vec3(.95,.32,.04),smoothstep(.25,.6,t));
  c=mix(c,vec3(1.,.72,.25),smoothstep(.55,.85,t));
  return mix(c,vec3(1.,.95,.8),smoothstep(.85,1.,t));
}
void main(){
  vec2 fc=gl_FragCoord.xy/uScale;
  float x=fc.x, docY=uScroll+(uRes.y/uScale-fc.y);
  float t=uTime;
  float edgeOff=(fbm(vec2(x,docY)*.0045+vec2(t*.03,t*.02))-.5)*170.;
  float d=uFront+edgeOff-docY;
  if(d<-60.){ gl_FragColor=vec4(0.); return; }
  vec3 col; float a;
  if(d<0.){
    float s=1.+d/60.; s=s*s;
    col=mix(vec3(.30,.17,.08),vec3(.06,.03,.02),s);
    a=s*.92;
    float glow=smoothstep(-14.,0.,d);
    col+=fire(.6+.35*n(vec2(x*.03,t*2.)))*glow*1.1; a=max(a,glow);
  } else {
    a=1.;
    col=vec3(.07,.045,.04)+.03*n(vec2(x,docY)*.012);
    if(d<420.){
      float rim=exp(-d/16.)*(.8+.4*n(vec2(x*.04,docY*.04-t*1.5)));
      col=mix(col,fire(rim),clamp(rim*1.25,0.,1.));
      float fy=d/230.;
      float tongue=fbm(vec2(x*.012,(docY+t*170.)*.009))*1.15+n(vec2(x*.035,(docY+t*260.)*.02))*.45;
      float flame=smoothstep(fy*.95+.42,fy*.95+.78,tongue)*smoothstep(1.4,.0,fy);
      col=mix(col,fire(flame*(1.05-fy*.55)),clamp(flame*1.4,0.,1.));
      col=mix(col,vec3(.13,.11,.11),n(vec2(x*.006,(docY+t*60.)*.006))*smoothstep(80.,260.,d)*.45);
    }
    float e=n(vec2(x,docY)*.09);
    col+=fire(.7)*smoothstep(.95,.99,e)*exp(-d/900.)*(.5+.5*sin(t*3.+e*40.))*.9;
  }
  gl_FragColor=vec4(col*a,a);
}`;
  let prog, uni = {};
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  let useGL = !!gl;
  if (useGL) {
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog); gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const u of ["uRes", "uScroll", "uFront", "uTime", "uScale"]) uni[u] = gl.getUniformLocation(prog, u);
    } catch (e) { console.warn("Burn shader unavailable:", e); useGL = false; }
  }
  const ctx2d = useGL ? null : canvas.getContext("2d");

  function size() {
    canvas.width = Math.round(innerWidth * RES); canvas.height = Math.round(innerHeight * RES);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    sparkC.width = innerWidth * dpr; sparkC.height = innerHeight * dpr; sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (useGL) gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size(); addEventListener("resize", size);

  function render(t) {
    if (useGL) {
      gl.uniform2f(uni.uRes, canvas.width, canvas.height);
      gl.uniform1f(uni.uScroll, scrollY); gl.uniform1f(uni.uFront, front);
      gl.uniform1f(uni.uTime, t / 1000); gl.uniform1f(uni.uScale, RES);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      const fy = (front - scrollY) * RES, W = canvas.width, Hh = canvas.height;
      ctx2d.clearRect(0, 0, W, Hh);
      if (fy > 0) {
        ctx2d.fillStyle = "#120a09"; ctx2d.fillRect(0, 0, W, Math.min(fy, Hh));
        const g = ctx2d.createLinearGradient(0, fy - 40 * RES, 0, fy + 10 * RES);
        g.addColorStop(0, "rgba(18,10,9,1)"); g.addColorStop(.6, "rgba(255,120,20,1)"); g.addColorStop(1, "rgba(255,120,20,0)");
        ctx2d.fillStyle = g; ctx2d.fillRect(0, fy - 40 * RES, W, 50 * RES);
      }
    }
  }

  // ---------------- sparks ----------------
  const sparks = [];
  function emit(dt) {
    if (reduced) return;
    const sy = front - scrollY;
    if (sy < -40 || sy > innerHeight + 40 || front >= docH() + 300) return;
    const count = Math.min(3, dt * 0.04);
    for (let i = 0; i < count; i++) {
      if (sparks.length > 70) break;
      sparks.push({ x: Math.random() * innerWidth, y: sy + (Math.random() - 0.7) * 60,
        vx: (Math.random() - 0.5) * 0.9, vy: -(Math.random() * 2.2 + 0.8), life: 1, r: Math.random() * 1.6 + 0.5, w: Math.random() * 6.28 });
    }
  }
  function drawSparks(dt) {
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    const k = dt / 16.7;
    sctx.globalCompositeOperation = "lighter";
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.w += 0.08 * k; s.x += (s.vx + Math.sin(s.w) * 0.45) * k; s.y += s.vy * k; s.vy *= 0.995; s.life -= 0.011 * k;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      sctx.beginPath(); sctx.arc(s.x, s.y, s.r * (0.6 + s.life * 0.6), 0, 6.283);
      sctx.fillStyle = `rgba(255,${(140 + 100 * s.life) | 0},${(40 + 60 * s.life) | 0},${Math.min(1, s.life * 1.3)})`;
      sctx.fill();
      sctx.beginPath(); sctx.arc(s.x, s.y, s.r * 3, 0, 6.283);
      sctx.fillStyle = `rgba(255,110,20,${s.life * 0.18})`; sctx.fill();
    }
  }

  // ---------------- loop ----------------
  let last = performance.now(), nextFire = 0, nextInert = 0, cleared = false, sparksLive = false;
  function frame(now) {
    const dt = Math.min(64, now - last); last = now;
    updateTarget(now);
    const gap = target - front;  // ease toward the target; never jumps, never goes back
    if (gap > 0) front += Math.min(gap, Math.max(0.6, gap * 0.045) * (dt / 16.7), 950 * dt / 1000);
    const sy = front - scrollY;                       // front position on screen
    const fireOnScreen = sy > -500 && sy < innerHeight + 120;
    const ashOnScreen = sy > 0;
    if (fireOnScreen && now >= nextFire) { render(now); nextFire = now + 33; cleared = false; }      // ~30 fps is plenty for flames
    else if (!fireOnScreen && ashOnScreen && now >= nextFire) { render(now); nextFire = now + 250; cleared = false; } // all ash: barely changes
    else if (!ashOnScreen && !cleared) { render(now); cleared = true; }
    if (fireOnScreen) emit(dt);
    if (sparks.length || sparksLive) { drawSparks(dt); sparksLive = sparks.length > 0; }
    doc.classList.toggle("burnt-top", sy > 70);
    if (now >= nextInert) {
      nextInert = now + 300;
      for (const s of sections) { const gone = s.offsetTop + s.offsetHeight < front - 90; if (s.inert !== gone) s.inert = gone; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
