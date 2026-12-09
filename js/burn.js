/* ==========================================================================
   BURN — one continuous fire front sweeps down the page as she scrolls.
   Everything above it is burnt to ash and stays burnt (scrolling back up
   shows only ash, and the burn is remembered on that device).
   Rendered with a WebGL shader: flame tongues, smoke, embers, charring.
   Enabled with `burn: true` in config.js.
   ========================================================================== */
(() => {
  "use strict";
  const KEY = "malita-burn-v2";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document.documentElement;
  const sections = [...document.querySelectorAll("main > section")];
  const RES = Math.min(devicePixelRatio || 1, 1.5) * 0.7; // fire is soft; render below screen res

  const canvas = document.createElement("canvas");
  canvas.className = "burn-gl"; canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const sparkC = document.createElement("canvas");
  sparkC.className = "burn-sparks"; sparkC.setAttribute("aria-hidden", "true");
  document.body.append(sparkC);
  const sctx = sparkC.getContext("2d");

  // ---------------- burn front (document px) ----------------
  const docH = () => doc.scrollHeight;
  let saved = 0;
  try { saved = parseFloat(localStorage.getItem(KEY)) || 0; } catch (_) {}
  let front = saved * docH();          // displayed front
  let target = front;                  // where the front is heading (never goes back)
  let started = saved > 0, endTimer = 0;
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
precision highp float;
uniform vec2 uRes; uniform float uScroll, uFront, uTime, uScale;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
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
  vec2 q=vec2(x*.0045, docY*.0045);
  float warp=fbm(q*1.3+vec2(0.,t*.05));
  float edgeOff=(fbm(q+warp*.8+vec2(t*.03,0.))-.5)*170.;
  float d=uFront+edgeOff-docY;
  vec3 col=vec3(0.); float a=0.;
  if(d<-60.){ gl_FragColor=vec4(0.); return; }
  if(d<0.){
    float s=1.+d/60.; s=s*s;
    float tex=fbm(vec2(x,docY)*.03);
    col=mix(vec3(.30,.17,.08),vec3(.06,.03,.02),s)*(0.85+.3*tex);
    a=s*.92;
    float glow=smoothstep(-14.,0.,d);
    col+=fire(.55+.4*fbm(vec2(x*.02,t*1.5)))*glow*1.1; a=max(a,glow);
  } else {
    float ash=fbm(vec2(x,docY)*.012+vec2(0.,t*.01));
    col=vec3(.055,.035,.032)+vec3(.05,.035,.03)*ash;
    a=1.;
    float rim=exp(-d/16.)*(.75+.45*fbm(vec2(x*.03,docY*.03-t*1.2)));
    col=mix(col,fire(rim),clamp(rim*1.25,0.,1.));
    float fy=d/230.;
    float tongue=fbm(vec2(x*.012,(docY+t*170.)*.009))*1.15
               + fbm(vec2(x*.035,(docY+t*260.)*.02))*.45;
    float flame=smoothstep(fy*.95+.42,fy*.95+.78,tongue)*smoothstep(1.4,.0,fy);
    col=mix(col,fire(flame*(1.05-fy*.55)),clamp(flame*1.4,0.,1.));
    float smoke=fbm(vec2(x*.006,(docY+t*60.)*.006))*exp(-d/700.)*smoothstep(80.,260.,d);
    col=mix(col,vec3(.13,.11,.11),smoke*.55);
    float e=n(vec2(x,docY)*.09+vec2(0.,t*.05));
    float ember=smoothstep(.93,.99,e)*exp(-d/900.)*(.5+.5*sin(t*3.+e*40.));
    col+=fire(.7)*ember*.9;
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
    const count = Math.min(6, dt * 0.08);
    for (let i = 0; i < count; i++) {
      if (sparks.length > 160) break;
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
      sctx.shadowBlur = 12; sctx.shadowColor = "rgba(255,110,20,.95)";
      sctx.fill();
    }
  }

  // ---------------- loop ----------------
  let last = performance.now(), saveAt = 0;
  function frame(now) {
    const dt = Math.min(64, now - last); last = now;
    updateTarget(now);
    const gap = target - front;  // ease toward the target; never jumps, never goes back
    if (gap > 0) front += Math.min(gap, Math.max(0.6, gap * 0.045) * (dt / 16.7), 950 * dt / 1000);
    render(now);
    emit(dt); drawSparks(dt);
    doc.classList.toggle("burnt-top", front - scrollY > 70);
    for (const s of sections) {
      const gone = s.offsetTop + s.offsetHeight < front - 90;
      if (s.inert !== gone) s.inert = gone;
    }
    if (now > saveAt) { saveAt = now + 800; try { localStorage.setItem(KEY, String(front / docH())); } catch (_) {} }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
