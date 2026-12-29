/* Page behaviour: the strip and its progress bar, link tags (utm_*) carried to Calendly and other pages,
   the booking embed (loaded only once someone asks for it), fade-ups and the proof count-ups.
   Works without GSAP. Only transform and opacity animate; the tick positions are set once per layout. */
(function () {
  "use strict";
  var H = window.HDY || (window.HDY = {});
  var root = document.documentElement;
  const CAL = "https://calendly.com/henry-submissionmedia/free-youtube-call";
  const motion = root.classList.contains("motion");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const eo = t => 1 - Math.pow(1 - t, 3);

  /* Link tags from YouTube descriptions (utm_*) ride through to Calendly and the other pages,
     so each booking shows which video sent it. They last for the visit (sessionStorage). */
  function carryTags() {
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    const here = new URLSearchParams(location.search);
    let tags = new URLSearchParams();
    keys.forEach(k => here.get(k) && tags.set(k, here.get(k)));
    try {
      if ([...tags].length) sessionStorage.setItem("hdy_utm", tags.toString());
      else tags = new URLSearchParams(sessionStorage.getItem("hdy_utm") || "");
    } catch (e) {}
    return tags;
  }
  const tags = carryTags();
  function tagLink(a) {
    if (![...tags].length) return;
    const u = new URL(a.href, location.href);
    const otherPage = u.hostname === location.hostname && u.pathname !== location.pathname;
    if (u.hostname !== "calendly.com" && !otherPage) return;
    tags.forEach((v, k) => u.searchParams.has(k) || u.searchParams.set(k, v));
    a.href = u.href;
  }
  document.querySelectorAll("a[href]").forEach(tagLink);

  function bookingUrl() {
    const u = new URL(CAL);
    tags.forEach((v, k) => u.searchParams.has(k) || u.searchParams.set(k, v));
    return u.href;
  }

  /* The booking embed: nothing from Calendly loads until someone asks to book. */
  const book = document.getElementById("book");
  const slot = book && book.querySelector(".cal-embed"), cal = document.getElementById("cal"), heading = document.getElementById("book-h");
  function openBooking() {
    if (!slot || slot.querySelector("iframe")) return;
    const u = new URL(bookingUrl());
    u.searchParams.set("embed_type", "Inline");
    u.searchParams.set("embed_domain", location.hostname);
    const f = document.createElement("iframe");
    f.src = u.href;
    f.title = "Pick a time for your free call";
    const wait = document.createElement("p");   // Calendly can take several seconds, and a blank box looks broken
    wait.className = "cal-wait"; wait.setAttribute("role", "status");
    wait.textContent = "Loading the calendar. If it doesn't show up, use the link above.";
    f.addEventListener("load", () => wait.remove());
    slot.append(wait, f);
    if (cal) {   // the new-tab link stays, as the way through if the embed is blocked
      cal.textContent = "Open the booking page in a new tab";
      cal.classList.remove("btn");
      cal.classList.add("quiet");
    }
  }
  function goBook(e) {
    if (e) e.preventDefault();
    openBooking();
    if (location.hash !== "#book") history.pushState(null, "", "#book");
    book.scrollIntoView({ block: "start" });   // a jump, not a smooth scroll through the board
    if (heading) heading.focus({ preventScroll: true });
  }
  if (book) {
    document.addEventListener("click", e => {
      const a = e.target.closest && e.target.closest('a[href$="#book"]');
      if (a && new URL(a.href, location.href).pathname === location.pathname) goBook(e);
    });
    if (location.hash === "#book") openBooking();
  }

  /* The strip: brand, offer line, CTA and a progress bar with a tick at each section start.
     It fades in as the hero fades out (100–240px of scroll). */
  let stripOn = false;
  function initStrip(opts = {}) {
    const strip = document.getElementById("strip");
    if (!strip) return;
    if (opts.ctaHref) {   // a new href keeps the link tags, so the strip's button still credits the video
      const cta = strip.querySelector("a.btn");
      cta.href = opts.ctaHref;
      tagLink(cta);
    }
    if (stripOn) return;
    stripOn = true;
    const sbar = strip.querySelector(".sbar"), fill = sbar.querySelector("i"), knob = sbar.querySelector("b");
    const secs = [...document.querySelectorAll(opts.sections || "main > section[id]")];
    const ticks = secs.map(() => { const t = document.createElement("span"); t.className = "tk"; sbar.appendChild(t); return t; });
    let max = 1, barW = 0, shown = -1, queued = false;
    function measure() {
      max = Math.max(1, root.scrollHeight - innerHeight);
      barW = sbar.clientWidth;
      secs.forEach((s, i) => {
        const at = clamp((s.getBoundingClientRect().top + scrollY) / max) * 100;
        ticks[i].style.left = at + "%"; // layout-only
      });
    }
    function update() {
      queued = false;
      const y = scrollY, f = clamp(y / max), o = clamp((y - 100) / 140);
      fill.style.transform = `scaleX(${f})`;
      knob.style.transform = `translateX(${f * barW}px)`;
      if (o !== shown) {
        shown = o;
        strip.style.opacity = o;
        strip.style.visibility = o > 0 ? "visible" : "hidden";
      }
    }
    const kick = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    const again = () => { measure(); kick(); };
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", again);
    addEventListener("load", again);
    if (window.ScrollTrigger) window.ScrollTrigger.addEventListener("refresh", again);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    measure();
    update();
  }
  const s0 = document.getElementById("strip");
  if (s0 && !s0.hasAttribute("data-manual")) initStrip();   // other pages call HDY.page.initStrip() themselves

  if (motion) {
    /* fade-ups */
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".fade").forEach(el => io.observe(el));

    /* proof count-ups: count up to the number already written in the HTML */
    const proof = document.getElementById("proof");
    const nums = proof ? [...proof.querySelectorAll("[data-count]")].map(el => {
      const end = el.textContent, n = el.dataset.count, dec = (n.split(".")[1] || "").length;
      const tail = end.replace(/^[\d.,]+/, "");
      // screen readers and crawlers keep the real figure; only the eye sees the count
      const sr = document.createElement("span");
      sr.className = "sr";
      sr.textContent = end;
      el.after(sr);
      el.setAttribute("aria-hidden", "true");
      el.textContent = (0).toFixed(dec) + tail;
      return { el, end, to: parseFloat(n), dec, tail };
    }) : [];
    if (nums.length) {
      const io2 = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io2.disconnect();
        const t0 = performance.now();
        const step = t => {
          const k = eo(clamp((t - t0) / 1100));
          nums.forEach(m => { m.el.textContent = k >= 1 ? m.end : (m.to * k).toLocaleString("en-GB", { minimumFractionDigits: m.dec, maximumFractionDigits: m.dec }) + m.tail; });
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: .4 });
      io2.observe(proof);
    }
  }

  HDY.page = { bookingUrl, openBooking, initStrip };
})();
