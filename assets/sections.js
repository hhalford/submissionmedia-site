/* The first-90-days player in #days: a video player whose chapters are the weeks.
   Scroll scrubs it; each chapter switches the scene on the screen and the text beside it.
   No GSAP: one passive scroll listener, drawn at most once a frame, and nothing moves unless the page scrolls.
   Without html.motion this file does nothing and the plain four-row list stays.
   Only transform and opacity change. */
(function () {
  "use strict";
  var H = window.HDY || (window.HDY = {});
  var root = document.documentElement;
  if (!root.classList.contains("motion")) return;
  var pin = document.querySelector("#days .d-pin");
  if (!pin) { root.classList.add("days-off"); return; }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const st = pin.querySelector(".d-stage"), bar = pin.querySelector(".d-bar"), knob = bar.querySelector("b");
  const fills = [...bar.querySelectorAll("i")], weeks = [...pin.querySelectorAll(".week")], scenes = [...pin.querySelectorAll(".scene")];
  const label = pin.querySelector(".d-chap"), N = weeks.length;
  let at = -1, p = 0, queued = false, barW = 0, dist = 1;

  function measure() {
    barW = bar.clientWidth;
    dist = Math.max(1, pin.offsetHeight - st.offsetHeight);
  }
  function show(i) {
    if (i === at) return;
    at = i;
    weeks.forEach((w, k) => w.classList.toggle("on", k === i));
    scenes.forEach((s, k) => s.classList.toggle("on", k === i));
    label.textContent = weeks[i].querySelector("b").textContent;
  }
  function draw() {
    queued = false;
    const top = pin.getBoundingClientRect().top;
    if (top > innerHeight || top < -pin.offsetHeight) return;
    // the first and last twentieth of the scroll hold still, so the first and last chapters get read
    p = clamp((-top / dist - .03) / .92);
    fills.forEach((f, i) => { f.style.transform = `scaleX(${clamp(p * N - i)})`; });
    knob.style.transform = `translateX(${p * barW}px)`;
    show(Math.min(N - 1, Math.floor(p * N)));
  }
  const kick = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const again = () => { measure(); kick(); };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", again);
  addEventListener("load", again);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  // focus or find-in-page must never scroll the pinned stage (overflow:clip does this where supported)
  st.addEventListener("scroll", () => { st.scrollTop = 0; st.scrollLeft = 0; }, { passive: true });
  measure();
  show(0);
  draw();

  H.days = { state: () => ({ p, at }) };
})();
