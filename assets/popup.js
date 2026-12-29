/* The Channel Doctor email pop-up on the homepage. Shows once per visitor, never to someone already on the list.
   It sends to the same Mailchimp audience as the forms on /tools/, and a signup unlocks the prompt there (hdy_doctor). */
(() => {
  // Same address as MC in /tools/index.html: change both together.
  const MC = "https://gmail.us1.list-manage.com/subscribe/post-json?u=dab6b84a9b86720eb3276690e&id=98b17ef0c0&f_id=00e3c3e1f0";
  const store = {
    get: (k, s = localStorage) => { try { return s.getItem(k) || ""; } catch (e) { return ""; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const source = () => (new URLSearchParams(location.search).get("utm_source")
    || new URLSearchParams(store.get("hdy_utm", sessionStorage)).get("utm_source") || "").toLowerCase();

  // /#doctor is the link in video descriptions: they asked for it, so it opens at once, even if they closed it before.
  const asked = location.hash === "#doctor", member = store.get("hdy_doctor") || source() === "email";
  if (asked && member) { location.replace("/tools/" + location.search + "#doctor"); return; }
  if (member || (store.get("hdy_pop") && !asked)) return;
  if (location.hash === "#book" || !window.HTMLDialogElement) return;

  const css = document.createElement("style");
  css.textContent = `
.pop{width:min(480px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:32px;border:1px solid var(--line);border-radius:20px;background:var(--card);color:var(--ink);overflow:auto;overscroll-behavior:contain;box-shadow:0 24px 70px rgba(17,17,17,.28)}
.pop::backdrop{background:rgba(17,17,17,.55)}
.pop h2{margin:0 44px 12px 0;font:800 30px/1.1 var(--head);letter-spacing:-.02em}
.pop p{margin:0;color:var(--soft);font:400 16px/1.5 var(--body)}
.pop form{display:grid;gap:8px;margin:20px 0 0}
.pop label{font:600 15px/1.3 var(--body)}
.pop input{width:100%;min-height:48px;padding:0 14px;border:1px solid #8A857B;border-radius:12px;background:#fff;color:var(--ink);font:400 16px var(--body)}
.pop :focus-visible{outline:3px solid var(--uv);outline-offset:2px}
.pop h2:focus{outline:none}
.pop .btn{border:0;margin-top:8px;cursor:pointer}
.pop .btn:focus-visible{outline-color:var(--ink)}
.pop .btn[disabled]{opacity:.6}
.pop .x{position:absolute;top:14px;right:14px;width:44px;height:44px;border:0;border-radius:50%;background:var(--paper);color:var(--ink);font:400 24px/1 var(--body);cursor:pointer}
.pop .small{margin-top:12px;font-size:14px;color:var(--mute)}
.pop .small a{color:inherit}
.pop .msg:not(:empty){margin-top:4px;color:var(--ink);font-weight:600}
.pop .more{margin-top:22px;padding-top:20px;border-top:1px solid var(--line)}
.pop .more b{color:var(--ink)}
.pop .btn.line{margin-top:14px;background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--ink)}
.pop .hp{position:absolute;left:-5000px}
@media (max-width:600px){.pop{width:100%;max-width:100%;margin:auto 0 0;padding:26px 20px 24px;border-radius:20px 20px 0 0}.pop h2{font-size:26px}}`;

  const d = document.createElement("dialog");
  d.className = "pop";
  d.setAttribute("aria-labelledby", "pop-h");
  d.innerHTML = `
<button class="x" type="button" aria-label="Close">&times;</button>
<h2 id="pop-h" tabindex="-1">Find out which of your videos bring in clients</h2>
<p class="say">Channel Doctor is a free prompt for ChatGPT, Claude or Gemini. Paste in your last 10 to 20 videos and it tells you which ones attract buyers, and what to make next.</p>
<form novalidate>
  <label for="pop-n">First name</label>
  <input id="pop-n" name="FNAME" autocomplete="given-name">
  <label for="pop-e">Email</label>
  <input id="pop-e" name="EMAIL" type="email" autocomplete="email" required aria-describedby="pop-m">
  <div class="hp" aria-hidden="true"><label for="pop-hp">Leave this empty</label><input id="pop-hp" name="b_dab6b84a9b86720eb3276690e_98b17ef0c0" tabindex="-1" autocomplete="off"></div>
  <p class="msg" id="pop-m" role="status"></p>
  <button class="btn" type="submit">Get Channel Doctor free</button>
</form>
<p class="small">You'll also get every new tool the day it's out, and The Breakdown every Tuesday. Unsubscribe any time. <a href="/privacy/">Privacy</a></p>`;

  const form = d.querySelector("form"), msg = d.querySelector(".msg"), send = form.querySelector(".btn");
  const born = performance.now();
  const seen = el => { const r = el && el.getBoundingClientRect(); return !!r && r.height > 0 && r.top < innerHeight && r.bottom > 0; };
  const busy = () => seen(document.getElementById("book"))
    || [...document.querySelectorAll("video")].some(v => v.controls && !v.paused)
    || document.querySelector(".vsl-frame iframe")
    || /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test((document.activeElement || {}).tagName || "");

  const show = () => {
    if (d.open || busy()) return;
    removeEventListener("scroll", onScroll);
    document.removeEventListener("mouseout", onLeave);
    document.head.append(css);
    document.body.append(d);
    store.set("hdy_pop", "1");
    d.showModal();
    d.querySelector("h2").focus({ preventScroll: true });   // no phone keyboard until they tap a box
  };
  const age = () => performance.now() - born;
  const onScroll = () => { if (age() > 12000 && scrollY > innerHeight * 2) show(); };
  const onLeave = e => { if (!e.relatedTarget && e.clientY <= 0 && age() > 8000) show(); };
  addEventListener("scroll", onScroll, { passive: true });
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) document.addEventListener("mouseout", onLeave);

  if (asked) show();

  d.querySelector(".x").addEventListener("click", () => d.close());
  d.addEventListener("click", e => {   // a click on the dark area closes it
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });

  const joined = text => {
    store.set("hdy_doctor", "1");
    d.querySelector("h2").textContent = text;
    d.querySelector(".say").textContent = "Your prompt is ready. The swipe file with 40 title formats is yours too.";
    form.remove();
    const p = d.querySelector(".small");
    p.innerHTML = '<a href="/swipe/">Open the swipe file</a>';
    const go = document.createElement("a");
    go.className = "btn"; go.href = "/tools/#doctor"; go.textContent = "Open Channel Doctor";
    go.style.marginTop = "20px";
    p.before(go);
    const skool = (window.HDY_CONFIG || {}).SKOOL_URL;
    if (skool) {
      const more = document.createElement("div"), s = document.createElement("a");
      more.className = "more";
      more.innerHTML = "<p><b>Want me to help you use it?</b> Clicks To Clients is my paid Skool community. It's new, so early members get one-to-one help from me.</p>";
      s.className = "btn line"; s.href = skool; s.target = "_blank"; s.rel = "noopener"; s.textContent = "Join the Skool community";
      more.append(s); d.append(more);
    }
    go.focus();
  };

  form.addEventListener("submit", e => {
    e.preventDefault();
    if (send.disabled) return;
    const email = form.EMAIL.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Please enter a valid email address."; form.EMAIL.focus(); return; }
    if (form.querySelector(".hp input").value) { d.close(); return; }   // only bots fill it
    send.disabled = true; msg.textContent = "Adding you...";
    const from = ({ youtube: "youtube", yt: "youtube", instagram: "instagram", ig: "instagram", x: "x", twitter: "x", linkedin: "linkedin", skool: "skool" })[source()] || "direct";
    const cb = "mcpop" + Date.now(), sc = document.createElement("script");
    const fail = text => { end(); send.disabled = false; msg.textContent = text; };
    const end = () => { clearTimeout(slow); sc.remove(); window[cb] = () => {}; };
    const slow = setTimeout(() => fail("That's taking too long. Please try again."), 15000);
    window[cb] = r => {
      if (r && r.result === "success") { end(); joined("You're in."); }
      else if (/already subscribed/i.test(r && r.msg || "")) { end(); joined("You're already on the list."); }
      else fail("That didn't work. Check your email and try again.");
    };
    sc.onerror = () => fail("That didn't work. If you use an ad blocker, pause it and try again.");
    sc.src = MC + "&EMAIL=" + encodeURIComponent(email) + "&FNAME=" + encodeURIComponent(form.FNAME.value.trim()) + "&SOURCE=" + from + "&c=" + cb;
    document.body.append(sc);
  });
})();
