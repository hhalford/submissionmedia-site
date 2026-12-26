/* The "views to clients" dot funnel in #views.
   Scroll scrubs p (0..1) through its own GSAP proxy tween on .f-pin; a rAF loop draws the dots only while
   the stage is on screen. Without html.motion this file does nothing and the static end state stays.
   Flat dots, no glow. Only transform, opacity and canvas pixels change. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (!root.classList.contains("motion")) return;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var pin = document.querySelector("#views .f-pin");
  if (!gsap || !ST || !pin) { root.classList.add("funnel-off"); return; }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eo = t => 1 - Math.pow(1 - t, 3);
  const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (p, a, b) => clamp((p - a) / (b - a));

  const st = pin.querySelector(".f-stage"), cv = st.querySelector("canvas.dots"), ctx = cv.getContext("2d");
  const vid = st.querySelector(".a-video"), cal = st.querySelector(".a-cal"), cells = [...st.querySelectorAll("#fGrid .cell")];
  const bar = vid.querySelector(".pbar"), fill = bar.querySelector("i"), knob = bar.querySelector("b");
  const elV = st.querySelector("#fViews"), elR = st.querySelector("#fRight"), elB = st.querySelector("#fBooked"), cap = st.querySelector("#fCap");
  const K = 7, slotIdx = [6, 1, 12, 8, 3, 14, 10], VIEWS = 48210;
  const caps = [[0, "You post a video. People watch."], [.30, "Most of them were never going to buy."],
    [.55, "A few were looking for someone like you."], [.9, "They book a call. That's the whole job."]];
  const fine = matchMedia("(pointer:fine)").matches;
  const mouse = { x: -9999, y: -9999 };
  if (fine) {
    addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; wake(); }, { passive: true });
    document.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  }

  let dots = [], W = 0, H = 0, dpr = 1, N = 0, geo = null, barW = 0;
  let inView = false, raf = 0, lastMove = -1e9, booked = 0, lastP = 0, shown = { v: "", r: "", b: "", cap: "" };

  const rnd = s => { const x = Math.sin(s) * 43758.5453; return x - Math.floor(x); };
  function build(n) {
    dots = [];
    for (let i = 0; i < n; i++) {
      const r = k => rnd(i * 12.9898 + k * 78.233 + .5);
      dots.push({ u: r(1), v: r(2), su: r(3), te: r(4) * .24, tl: .30 + r(5) * .22, lx: (r(6) - .5) * 2, ly: .35 + r(7) * .9,
        ph: r(8) * 6.283, sp: .6 + r(9) * .8, sz: .7 + r(10) * .6, k: i < K ? i : -1 });
    }
    N = n;
  }
  function resize() {
    const w = st.clientWidth, h = st.clientHeight;
    if (w === W && h === H && geo) return;
    W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const n = W >= 760 ? 950 : 460;
    if (n !== N) build(n);
    const b = st.getBoundingClientRect(), rel = el => {
      const a = el.getBoundingClientRect();
      return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    };
    const v = rel(vid), c = rel(cal);
    geo = { v, slots: slotIdx.map(i => rel(cells[i])),
      cloud: { x: c.x + 6, y: v.y + v.h + 14, w: c.w - 12, h: Math.max(30, c.y - (v.y + v.h) - 28) } };
    barW = bar.clientWidth;
  }
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
  function text(el, key, s) { if (shown[key] !== s) { shown[key] = s; el.textContent = s; } }

  function render(p, t) {
    resize();
    lastP = p;
    const sr = st.getBoundingClientRect(), mx = mouse.x - sr.left, my = mouse.y - sr.top;
    const { v, slots, cloud } = geo, base = W >= 760 ? 1.9 : 1.6;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    let right = 0;
    const arrived = new Array(K).fill(false);
    const wob = 3.4 * (1 - seg(t - lastMove, 3500, 5000));   // the dots settle 5 s after the last scroll (WCAG 2.2.2)
    for (const d of dots) {
      if (p < d.te) continue;
      const e = eo(seg(p, d.te, d.te + .09));
      const sx = v.x + v.w * (.1 + .8 * d.su), sy = v.y + v.h - 8;
      let x = lerp(sx, cloud.x + cloud.w * d.u, e), y = lerp(sy, cloud.y + cloud.h * d.v, e);
      x += Math.sin(t * .0011 * d.sp + d.ph) * wob * e;
      y += Math.cos(t * .0013 * d.sp + d.ph * 1.3) * wob * e;
      let a = clamp((p - d.te) / .015), r = base * d.sz, vi = 0;
      if (d.k < 0) {
        const l = eio(seg(p, d.tl, d.tl + .14));
        x += d.lx * l * W * .16; y += d.ly * l * H * .3; a *= 1 - l * .94;
      } else {
        const tv = .56 + d.k * .035, m = eio(seg(p, tv + .025, tv + .1)), s = slots[d.k];
        vi = seg(p, tv, tv + .03);
        x = lerp(x, s.x + s.w / 2, m); y = lerp(y, s.y + s.h / 2, m);
        if (vi > 0) right++;
        if (m >= 1) { arrived[d.k] = true; a = 0; }
        r = lerp(r, 4.4, vi);
      }
      const dx = x - mx, dy = y - my, dd = Math.hypot(dx, dy);
      if (dd < 110 && dd > .1) { const f = Math.pow(1 - dd / 110, 2) * 30; x += dx / dd * f; y += dy / dd * f; }
      if (a <= .01) continue;
      if (vi > 0) { ctx.fillStyle = "#6C4BFF"; ctx.globalAlpha = a; }
      else { ctx.fillStyle = "#111111"; ctx.globalAlpha = a * .72; }
      circle(x, y, r);
    }
    ctx.globalAlpha = 1;
    booked = arrived.filter(Boolean).length;
    cells.forEach((c, i) => { const k = slotIdx.indexOf(i); c.classList.toggle("on", k >= 0 && arrived[k]); });
    text(elV, "v", Math.round(VIEWS * eo(seg(p, .02, .32))).toLocaleString("en-GB"));
    text(elR, "r", String(right));
    text(elB, "b", String(booked));
    const f = clamp(p / .95);
    fill.style.transform = `scaleX(${f})`;
    knob.style.transform = `translateX(${-(1 - f) * barW}px)`;
    let line = caps[0][1];
    for (const [th, s] of caps) if (p >= th) line = s;
    if (line !== shown.cap) {
      shown.cap = line;
      cap.style.opacity = 0;
      setTimeout(() => { cap.textContent = shown.cap; cap.style.opacity = 1; }, 180);
    }
  }

  ST.config({ ignoreMobileResize: true });
  gsap.registerPlugin(ST);
  const proxy = { p: 0 };
  gsap.to(proxy, {
    p: 1, ease: "none",
    scrollTrigger: {
      trigger: pin, start: "top top", end: () => "+=" + Math.max(1, pin.offsetHeight - st.offsetHeight),
      scrub: 0.5, invalidateOnRefresh: true
    },
    onUpdate: wake
  });

  /* the loop runs while the stage is on screen and something has moved in the last 5 s, then stops */
  function frame(t) {
    raf = 0;
    if (!inView) return;
    render(proxy.p, t);
    if (t - lastMove < 5000) raf = requestAnimationFrame(frame);
  }
  function wake() {
    lastMove = performance.now();
    if (inView && !raf) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => {
    inView = es[es.length - 1].isIntersecting;
    if (inView) wake();
  }).observe(st);
  // focus or find-in-page must never scroll the pinned stage (overflow:clip does this where supported)
  st.addEventListener("scroll", () => { st.scrollTop = 0; st.scrollLeft = 0; }, { passive: true });
  addEventListener("resize", () => { geo = null; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { geo = null; });

  /* live from here: clear the static end state, the dots will earn it */
  cells.forEach(c => c.classList.remove("on"));
  resize();

  HDY.funnel = {
    render,
    state: () => ({ count: N, running: raf !== 0, inView, p: lastP, booked })
  };
})();
