// Page behaviour: the screenshot gallery, reveal on scroll, and the header's scrolled state.
// Loaded with `defer`. Without it the page still reads top to bottom: every screenshot's caption is
// in its alt text and nothing is hidden unless this script has run.
(function () {
  var root = document.documentElement;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  root.classList.add("js");
  if (!calm.matches) root.classList.add("motion");

  // Header: clear at the top of the page, a material once content scrolls under it.
  function scrolled() { root.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", scrolled, { passive: true });
  scrolled();

  // Reveal: an element rises into place the first time it comes into view. Siblings follow each
  // other by a few hundredths of a second.
  var targets = document.querySelectorAll(".block-head > *, .tile, .card, .faq, .buy, .block.center .note, .app-row, .closing > *");
  if (root.classList.contains("motion") && "IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      var order = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty("--rv-delay", Math.min(order++, 5) * 70 + "ms");
        entry.target.classList.add("in");
        seen.unobserve(entry.target);
        // Once settled, the element goes back to its own transitions (hover and the like).
        (function (el) { setTimeout(function () { el.classList.remove("rv", "in"); el.style.removeProperty("--rv-delay"); }, 1700); })(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    targets.forEach(function (el) { el.classList.add("rv"); seen.observe(el); });
  }

  // Gallery: named tabs under the window. A highlight slides to the chosen tab and fills while the
  // picture is on show; when it is full the next picture comes up. Pointing at the gallery pauses
  // it, choosing a tab yourself stops it.
  var g = document.querySelector(".gallery");
  if (!g) return;
  var imgs = g.querySelectorAll(".window img"), tabs = g.querySelector(".tabs"), cap = g.querySelector(".caption");
  var pill = document.createElement("span"), fill = document.createElement("i"), buttons = [];
  var i = 0, timer = null, auto = !calm.matches, inView = false, DWELL = 6000;
  pill.className = "pill"; pill.setAttribute("aria-hidden", "true"); pill.appendChild(fill); tabs.appendChild(pill);

  function place() {
    var b = buttons[i];
    pill.style.width = b.offsetWidth + "px";
    pill.style.height = b.offsetHeight + "px";
    pill.style.transform = "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)";
  }
  function run() {
    if (timer) { timer.cancel(); timer = null; }
    if (!auto || !fill.animate) return;
    timer = fill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: DWELL, easing: "linear" });
    timer.onfinish = function () { show(i + 1); };
    hold();
  }
  function hold() {
    if (!timer) return;
    if (inView && !document.hidden && !g.matches(":hover") && !g.contains(document.activeElement)) timer.play(); else timer.pause();
  }
  function show(n) {
    var changed = (n + imgs.length) % imgs.length !== i;
    i = (n + imgs.length) % imgs.length;
    imgs.forEach(function (im, k) { im.classList.toggle("on", k === i); });
    buttons.forEach(function (b, k) { b.textContent = imgs[k].dataset.tab; b.setAttribute("aria-current", k === i); });
    cap.textContent = imgs[i].dataset.caption;
    if (changed) { cap.classList.remove("swap"); void cap.offsetWidth; cap.classList.add("swap"); }
    place();
    run();
  }
  function choose(n) { auto = false; show(n); }

  imgs.forEach(function (im, k) {
    var b = document.createElement("button"); b.type = "button";
    b.addEventListener("click", function () { choose(k); });
    tabs.appendChild(b); buttons.push(b);
  });
  g.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    choose(i + (e.key === "ArrowLeft" ? -1 : 1));
    buttons[i].focus();
  });
  ["pointerenter", "pointerleave", "focusin", "focusout"].forEach(function (name) { g.addEventListener(name, function () { setTimeout(hold, 0); }); });
  document.addEventListener("visibilitychange", hold);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; hold(); }, { threshold: 0.35 }).observe(g);
  } else inView = true;
  window.addEventListener("resize", place);
  document.addEventListener("kq:lang", function () { show(i); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  show(0);
  // The highlight takes its first place without sliding there.
  requestAnimationFrame(function () { requestAnimationFrame(function () { tabs.classList.add("ready"); }); });
})();
