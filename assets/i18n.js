// Site language. The pages are written in English; KQ_STRINGS (strings.js, strings-legal.js) maps
// each English text to its translations. The language is, in this order: ?lang= in the address, the
// visitor's own choice (kept in localStorage as "kq-lang"), the first browser language the site
// has, English. An element marked data-i18n has its content translated; data-i18n-attr="alt title"
// names attributes to translate. A text with no translation stays English.
// An image marked data-i18n-src shows the app in the site's language: its src names the English
// picture (assets/app-grid.jpg), and every other language has the same file names in assets/<language>/.
// Those images are loading="lazy", so that the browser does not fetch the English one first.
(function () {
  var LANGS = [
    ["en", "English", "EN"], ["zh-Hans", "简体中文", "简"], ["zh-Hant", "繁體中文", "繁"], ["ja", "日本語", "日"],
    ["ko", "한국어", "한"], ["de", "Deutsch", "DE"], ["fr", "Français", "FR"], ["es", "Español", "ES"], ["it", "Italiano", "IT"]
  ];
  var STRINGS = window.KQ_STRINGS || {};
  var root = document.documentElement;
  var originals = [];

  function match(tag) {
    tag = String(tag || "").toLowerCase();
    if (tag === "zh" || tag.indexOf("zh-") === 0) return /hant|-(tw|hk|mo)(-|$)/.test(tag) ? "zh-Hant" : "zh-Hans";
    var base = tag.split("-")[0];
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === base) return base;
    return null;
  }
  function saved() {
    try { return localStorage.getItem("kq-lang"); } catch (e) { return null; }
  }
  function initial() {
    var asked = null;
    try { asked = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    var wanted = [asked, saved()].concat(navigator.languages || [navigator.language]);
    for (var i = 0; i < wanted.length; i++) {
      var lang = match(wanted[i]);
      if (lang) return lang;
    }
    return "en";
  }
  function key(text) {
    return text.replace(/\s+/g, " ").trim();
  }
  function translated(source, lang) {
    var entry = STRINGS[key(source)];
    return lang !== "en" && entry && entry[lang] ? entry[lang] : source;
  }

  function picture(img, lang) {
    var english = img.getAttribute("data-en-src") || img.getAttribute("src");
    var src = lang === "en" ? english : english.replace("assets/", "assets/" + lang + "/");
    img.setAttribute("data-en-src", english);
    if (img.getAttribute("src") !== src) img.setAttribute("src", src);
  }
  function pictures(lang) {
    document.querySelectorAll("img[data-i18n-src]").forEach(function (img) { picture(img, lang); });
  }

  function collect() {
    document.querySelectorAll("[data-i18n], [data-i18n-attr]").forEach(function (el) {
      var item = { el: el, html: el.hasAttribute("data-i18n") ? el.innerHTML : null, attrs: {} };
      (el.getAttribute("data-i18n-attr") || "").split(" ").forEach(function (name) {
        if (name) item.attrs[name] = el.getAttribute(name) || "";
      });
      originals.push(item);
    });
  }
  function apply(lang) {
    root.lang = lang;
    pictures(lang);
    originals.forEach(function (item) {
      if (item.html !== null) item.el.innerHTML = translated(item.html, lang);
      Object.keys(item.attrs).forEach(function (name) { item.el.setAttribute(name, translated(item.attrs[name], lang)); });
    });
    document.dispatchEvent(new CustomEvent("kq:lang"));
  }

  // The switcher shows the language's own name (a short mark on narrow screens) over an invisible
  // native menu, so it opens the system picker and works with the keyboard.
  function switcher(current) {
    var nav = document.querySelector(".top .links");
    if (!nav) return;
    var label = document.createElement("label"), name = document.createElement("span"),
        mark = document.createElement("span"), select = document.createElement("select");
    label.className = "lang"; name.className = "lang-name"; mark.className = "lang-mark";
    select.setAttribute("aria-label", "Language");
    LANGS.forEach(function (lang) {
      var option = document.createElement("option");
      option.value = lang[0]; option.textContent = lang[1]; option.lang = lang[0];
      select.appendChild(option);
    });
    function show(code) {
      LANGS.forEach(function (lang) { if (lang[0] === code) { name.textContent = lang[1]; mark.textContent = lang[2]; } });
      select.value = code;
    }
    select.addEventListener("change", function () {
      try { localStorage.setItem("kq-lang", select.value); } catch (e) {}
      show(select.value);
      apply(select.value);
    });
    label.appendChild(name); label.appendChild(mark); label.appendChild(select);
    nav.appendChild(label);
    show(current);
  }

  var lang = initial();
  root.lang = lang;
  // Hide the English text for the moment before the translation is in place.
  if (lang !== "en") root.classList.add("i18n-wait");
  // Give each picture its language as soon as it is in the page, before anything is loaded for it.
  if (lang !== "en" && document.readyState === "loading" && window.MutationObserver) {
    var early = new MutationObserver(function () { pictures(lang); });
    early.observe(root, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", function () { early.disconnect(); });
  }
  function start() {
    try {
      collect();
      switcher(lang);
      if (lang !== "en") apply(lang);
    } finally {
      root.classList.remove("i18n-wait");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  // For checking a page by hand: the English texts on it that a language has no translation for.
  window.KQ_missing = function () {
    var missing = {};
    originals.forEach(function (item) {
      [item.html].concat(Object.keys(item.attrs).map(function (name) { return item.attrs[name]; })).forEach(function (source) {
        if (source === null || !key(source)) return;
        LANGS.slice(1).forEach(function (l) {
          if (!(STRINGS[key(source)] || {})[l[0]]) (missing[l[0]] = missing[l[0]] || []).push(key(source));
        });
      });
    });
    return missing;
  };
})();
