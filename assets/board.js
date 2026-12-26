/* The self-building board.
   Scroll drives one number, P (0..1), through a GSAP proxy tween; render(P) draws the board for that P.
   The static page is the default: without html.motion this file does nothing and the finished board stays.
   Only transform, opacity and stroke animate. layout() is the one place that sets left/top/width/height. */
(function () {
  "use strict";
  var H = window.HDY || (window.HDY = {});
  var root = document.documentElement;
  if (!root.classList.contains("motion")) return;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var sec = document.getElementById("board");
  if (!gsap || !ST || !sec) { root.classList.add("board-off"); return; }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eo = t => 1 - Math.pow(1 - t, 3);
  const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (p, a, b) => clamp((p - a) / (b - a));

  const st = sec.querySelector(".stage"), cvs = st.querySelector(".c-canvas"), svg = st.querySelector(".arrows");
  const cur = st.querySelector(".hcur"), hero = st.querySelector(".hero"), zflag = st.querySelector("#zflag");
  const items = {};
  st.querySelectorAll(".it").forEach(el => { items[el.dataset.id] = el; });

  /* Layout per mode. pos: id -> [x, y, width, extra gap]. y is a number, or a list of ids to sit
     below (their lowest bottom + GAP + extra gap). zones: which items each camera stop frames. */
  const GAP = 22;
  const L = {
    wide: {
      pos: {
        head: [40, 14, 640], thumb: [40, ["head"], 380], stats: [40, ["thumb"], 380],
        curve: [450, ["head"], 440], n1: [930, 96, 220], n2: [930, ["n1"], 220, 40],
        n3: [450, ["curve"], 212, 8], n4: [690, ["curve"], 212, 8],
        z2head: [1480, 14, 700], pack: [1480, ["z2head"], 380], edit: [1890, ["z2head"], 710],
        upload: [1480, ["pack", "edit"], 300], shorts: [1800, ["pack", "edit"], 330], calls: [2150, ["pack", "edit"], 450],
        final: [1480, ["upload", "shorts", "calls"], 1120]
      },
      zones: [["head", "thumb", "stats", "curve", "n1", "n2", "n3", "n4"],
              ["z2head", "pack", "edit", "upload", "shorts", "calls", "final"]],
      pans: [[.47, .56, 1]]
    },
    tall: {
      pos: {
        head: [16, 0, 368], thumb: [16, ["head"], 196], stats: [222, ["head"], 162],
        n3: [16, ["thumb"], 196], n4: [222, ["stats"], 162],          // each note sits next to what it points at
        curve: [16, ["n3", "n4"], 368], n1: [16, ["curve"], 176], n2: [208, ["curve"], 176],
        z2head: [16, ["n1", "n2"], 368, 60], pack: [16, ["z2head"], 368], edit: [16, ["pack"], 368],
        shorts: [16, ["edit"], 368, 60], upload: [16, ["shorts"], 176], calls: [208, ["shorts"], 176],
        final: [16, ["upload", "calls"], 368]
      },
      zones: [["head", "thumb", "stats", "curve", "n1", "n2", "n3", "n4"],
              ["z2head", "pack", "edit"],
              ["shorts", "upload", "calls", "final"]],
      pans: [[.47, .56, 1], [.69, .72, 2]]
    }
  };
  const PAD = { wide: [40, 24], tall: [16, 14] };
  const TOP = 70, BOT = 14;   // camera insets: the strip sits over the top 58px
  const FLOOR = .8;           // never shrink text below this; a zone taller than that gets a drifting camera
  const win = {
    head: [.01, .05], thumb: [.04, .09], stats: [.08, .13], curve: [.12, .16],
    n1: [.22, .25], n2: [.28, .31], n3: [.33, .36], n4: [.38, .41],
    z2head: [.535, .58], pack: [.59, .64], edit: [.64, .69], shorts: [.7, .75],
    upload: [.79, .83], calls: [.83, .87], final: [.91, .96]
  };
  const rot = { n1: -2, n2: 1.6, n3: 1.2, n4: -1.4 };
  const arrows = [["n1", "#mk1", .24, .28], ["n2", "#mk2", .3, .34], ["n3", ".c-thumb img", .35, .39], ["n4", "#mk3", .4, .44]];
  const way = [[0, "head", .92, 1.1], [.06, "thumb", .6, .6], [.11, "stats", .8, .3], [.15, "curve", .06, .3],
    [.27, "curve", .95, .8], [.31, "n2", .55, .6], [.36, "n3", .55, .6], [.41, "n4", .55, .6],
    [.58, "z2head", .6, .9], [.63, "pack", .7, .55], [.72, "edit", .5, .6], [.76, "shorts", .6, .5],
    [.83, "upload", .4, .6], [.88, "calls", .6, .55], [.95, "final", .82, .55], [1, "final", .84, .6]];
  const calOn = [1, 3, 4, 6, 8, 9];

  const line = st.querySelector(".c-curve .ln"), area = st.querySelector(".c-curve .ar");
  const mks = ["#mk1", "#mk2", "#mk3"].map(s => st.querySelector(s));
  const tlx = st.querySelector("#tlx"), blocks = [...st.querySelectorAll("#tlx .trk i")], phd = st.querySelector("#phd");
  const vts = [...st.querySelectorAll(".vt")], abA = st.querySelector("#abA"), abWin = st.querySelector("#abWin");
  const cks = [...st.querySelectorAll("#ckl .ckr")], cal = [...st.querySelectorAll("#mcal i")];
  const paths = arrows.map(() => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.appendChild(g);
    return g;
  });

  let mode = "", W = 0, Hh = 0, G = null, cams = [], geo = {}, tgt = [], len = 0, phTravel = 0;
  let lastP = 0, lastZone = 0, lastMove = -1e9, raf = 0, inView = true, flagText = "";

  /* item boxes for a mode, in canvas units; heights depend only on width, so this is cached per mode */
  function measure(m) {
    const P = L[m].pos, hgt = {}, g = {};
    for (const id in P) items[id].style.width = P[id][2] + "px"; // layout-only
    for (const id in P) hgt[id] = items[id].offsetHeight;
    for (const id in P) {
      const [x, y, w, extra = 0] = P[id];
      g[id] = { x, y: Array.isArray(y) ? Math.max(...y.map(d => g[d].y + g[d].h)) + GAP + extra : y, w, h: hgt[id] };
    }
    return g;
  }
  function zoneBox(m, ids) {
    const g = G[m], [px, py] = PAD[m];
    const x0 = Math.min(...ids.map(i => g[i].x)) - px, y0 = Math.min(...ids.map(i => g[i].y)) - py;
    const x1 = Math.max(...ids.map(i => g[i].x + g[i].w)) + px, y1 = Math.max(...ids.map(i => g[i].y + g[i].h)) + py;
    return { x0, y0, zw: x1 - x0, zh: y1 - y0 };
  }
  const fits = (m, w, h) => Math.min(...L[m].zones.map(ids => {
    const z = zoneBox(m, ids);
    return Math.min((w - 24) / z.zw, (h - TOP - BOT) / z.zh);
  }));

  function layout(force) {
    const w = st.clientWidth, h = st.clientHeight;
    if (!force && G && w === W && h === Hh) return;
    W = w; Hh = h;
    let relay = force || !G;
    if (relay) G = { wide: measure("wide"), tall: measure("tall") };
    const m = fits("tall", w, h) > fits("wide", w, h) ? "tall" : "wide";   // whichever reads bigger
    if (m !== mode) { mode = m; relay = true; }
    if (relay) {
      geo = G[mode];
      const [px, py] = PAD[mode];
      let mx = 0, my = 0;
      for (const id in geo) {
        const b = geo[id], s = items[id].style;
        s.left = b.x + "px"; // layout-only
        s.top = b.y + "px"; // layout-only
        s.width = b.w + "px"; // layout-only
        mx = Math.max(mx, b.x + b.w); my = Math.max(my, b.y + b.h);
      }
      cvs.style.width = (mx + px) + "px"; // layout-only
      cvs.style.height = (my + py) + "px"; // layout-only
      svg.setAttribute("width", mx + px);
      svg.setAttribute("height", my + py);
      len = line.getTotalLength();
      line.style.strokeDasharray = len;
      phTravel = Math.max(0, tlx.clientWidth - 44);
      tgt = [];
    }
    const visH = Hh - TOP - BOT;
    cams = L[mode].zones.map(ids => {
      const { x0, y0, zw, zh } = zoneBox(mode, ids);
      const s = Math.min((W - 24) / zw, Math.max(visH / zh, FLOOR));
      const x = (W - zw * s) / 2 - x0 * s;
      if (zh * s <= visH + .5) return { s, x, y: TOP + (visH - zh * s) / 2 - y0 * s, fit: true };
      /* too tall at the floor: start top-aligned, drift down as lower cards land */
      const view = visH / s, need = {};
      ids.forEach(id => { need[id] = clamp((geo[id].y + geo[id].h + PAD[mode][1] - (y0 + view)) / (zh - view)); });
      return { s, x, yTop: TOP - y0 * s, yBot: TOP + visH - (y0 + zh) * s, ids, need, fit: false };
    });
  }

  function camAt(z, p) {
    const c = cams[z];
    if (c.fit) return c;
    let f = 0;
    for (const id of c.ids) f = Math.max(f, eo(seg(p, win[id][0], win[id][1])) * c.need[id]);
    return { s: c.s, x: c.x, y: lerp(c.yTop, c.yBot, f) };
  }

  /* centre of an element inside an item, in canvas units; read once the item has fully landed */
  function inner(sel, s) {
    const a = st.querySelector(sel).getBoundingClientRect(), b = cvs.getBoundingClientRect();
    return { x: (a.left - b.left) / s + a.width / s / 2, y: (a.top - b.top) / s + a.height / s / 2 };
  }

  function render(P, t) {
    layout();
    lastP = P;
    const hk = eio(seg(P, .02, .1));
    hero.style.opacity = 1 - hk;
    hero.style.transform = `translateY(${-hk * 60}px) scale(${1 - hk * .04})`;
    hero.style.pointerEvents = hk > .8 ? "none" : "";
    hero.style.visibility = hk >= 1 ? "hidden" : "";
    const p = seg(P, .1, 1);

    let cam = camAt(0, p), zi = 0;
    for (const [a, b, to] of L[mode].pans) {
      const k = eio(seg(p, a, b)), c = camAt(to, p);
      cam = { s: lerp(cam.s, c.s, k), x: lerp(cam.x, c.x, k), y: lerp(cam.y, c.y, k) };
      if (k > .5) zi = to;
    }
    lastZone = zi;
    const s = cam.s;
    cvs.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${s})`;
    zflag.style.opacity = mode === "wide" ? seg(P, .12, .16) : 0;   // on phones the zone headings say it
    const ft = zi === 0 ? "The breakdown" : "The services";
    if (ft !== flagText) { flagText = ft; zflag.textContent = ft; }

    for (const id in win) {
      const [a, b] = win[id], k = eo(seg(p, a, b)), el = items[id];
      el.style.opacity = k;
      el.style.transform = `translateY(${(1 - k) * 18}px) scale(${.96 + .04 * k}) rotate(${(rot[id] || 0) * k}deg)`;
      const off = k < .99;   // links on a card that hasn't landed stay out of the tab order
      if (el._off !== off) {
        el._off = off;
        el.querySelectorAll("a[href], button").forEach(a => off ? a.setAttribute("tabindex", "-1") : a.removeAttribute("tabindex"));
      }
    }
    const d = seg(p, .15, .27);
    line.style.strokeDashoffset = len * (1 - d);
    area.style.opacity = d;
    mks[0].style.opacity = seg(p, .22, .25);
    mks[1].style.opacity = seg(p, .28, .31);
    mks[2].style.opacity = seg(p, .38, .41);

    arrows.forEach(([from, to, a, b], i) => {
      const k = eio(seg(p, a, b)), g = paths[i];
      if (k <= 0) { g.setAttribute("d", ""); return; }
      const n = geo[from], T = tgt[i] || (tgt[i] = inner(to, s));
      const sx = clamp(T.x, n.x, n.x + n.w), sy = clamp(T.y, n.y, n.y + n.h);
      const ex = lerp(sx, T.x, .92), ey = lerp(sy, T.y, .92);
      const mxp = (sx + ex) / 2, myp = (sy + ey) / 2, dx = ex - sx, dy = ey - sy, dl = Math.hypot(dx, dy) || 1;
      const qcx = mxp - dy / dl * 34, qcy = myp + dx / dl * 34;
      const qx = u => (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * qcx + u * u * ex;
      const qy = u => (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * qcy + u * u * ey;
      let ds = `M${sx.toFixed(1)},${sy.toFixed(1)}`;
      for (let j = 1; j <= 24; j++) { const u = k * j / 24; ds += ` L${qx(u).toFixed(1)},${qy(u).toFixed(1)}`; }
      if (k > .98) {
        const ang = Math.atan2(ey - qy(.95), ex - qx(.95)), h1 = ang + 2.6, h2 = ang - 2.6;
        ds += ` M${(ex + Math.cos(h1) * 11).toFixed(1)},${(ey + Math.sin(h1) * 11).toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)} L${(ex + Math.cos(h2) * 11).toFixed(1)},${(ey + Math.sin(h2) * 11).toFixed(1)}`;
      }
      g.setAttribute("d", ds);
    });

    /* the service cards come alive */
    abWin.style.opacity = seg(p, .66, .68);
    abA.style.opacity = 1 - .45 * seg(p, .66, .68);
    blocks.forEach((el, i) => { el.style.opacity = seg(p, .66 + i * .004, .67 + i * .004); });
    phd.style.transform = `translateX(${phTravel * seg(p, .67, mode === "tall" ? .7 : .8)}px)`;
    vts.forEach((v, i) => {
      const k = eo(seg(p, .72 + i * .012, .75 + i * .012));
      v.style.opacity = k;
      v.style.transform = `translateX(${(1 - k) * -26}px)`;
    });
    cks.forEach((c, i) => c.classList.toggle("on", p >= .82 + i * .012));
    cal.forEach((c, i) => { const k = calOn.indexOf(i); c.classList.toggle("on", k >= 0 && p >= .87 + k * .008); });

    /* Henry's cursor; its wobble dies away 5 s after the last scroll */
    let i = 0;
    while (i < way.length - 2 && p >= way[i + 1][0]) i++;
    const [p0, id0, fx0, fy0] = way[i], [p1, id1, fx1, fy1] = way[i + 1], k = eio(seg(p, p0, p1));
    const b0 = geo[id0], b1 = geo[id1], amp = 2 * (1 - seg(t - lastMove, 3500, 5000));
    const hx = lerp(b0.x + b0.w * fx0, b1.x + b1.w * fx1, k) + Math.sin(t * .002) * amp;
    const hy = lerp(b0.y + b0.h * fy0, b1.y + b1.h * fy1, k) + Math.cos(t * .0017) * amp;
    cur.style.transform = `translate(${hx.toFixed(2)}px,${hy.toFixed(2)}px)`;
    cur.style.opacity = seg(P, .09, .14);
  }

  /* idle loop: keeps the cursor breathing while someone reads, then stops */
  function idle(t) {
    raf = 0;
    if (!inView) return;
    render(lastP, t);
    if (t - lastMove < 5000) raf = requestAnimationFrame(idle);
  }
  function wake() {
    lastMove = performance.now();
    if (!raf) raf = requestAnimationFrame(idle);
  }

  ST.config({ ignoreMobileResize: true });
  gsap.registerPlugin(ST);
  const proxy = { P: 0 };
  const tween = gsap.to(proxy, {
    P: 1, ease: "none",
    scrollTrigger: {
      trigger: sec, start: "top top", end: () => "+=" + Math.max(1, sec.offsetHeight - st.offsetHeight),
      scrub: 0.5, invalidateOnRefresh: true
    },
    onUpdate: () => { render(proxy.P, performance.now()); wake(); }
  });

  new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; if (inView) wake(); }).observe(st);
  // focus or find-in-page must never scroll the pinned stage (overflow:clip does this where supported)
  st.addEventListener("scroll", () => { st.scrollTop = 0; st.scrollLeft = 0; }, { passive: true });
  addEventListener("resize", () => { tgt = []; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(true); render(lastP, performance.now()); });

  HDY.board = {
    render,
    progress: () => lastP,
    state: () => ({ live: true, mode, zone: lastZone, P: lastP, scale: cams.map(c => c.s) })
  };
  /* a refresh (load, resize, restored scroll on reload) sets the tween's progress without onUpdate */
  ST.addEventListener("refresh", () => { render(proxy.P, performance.now()); wake(); });
  render(proxy.P, performance.now());
  wake();
})();
