/* MAKODIGITALHUB — noyau du site : langue, navigation sans rechargement (une seule page),
   en-tête, pied de page, liens WhatsApp, réglages modifiables depuis l'espace administrateur. */
(function () {
  "use strict";
  var C = window.CONFIG, D = window.I18N;

  // ---------- Langue ----------
  var lang = C.langueParDefaut || "fr";
  try { var saved = localStorage.getItem("mdh_lang"); if (saved && D[saved]) lang = saved; } catch (e) { /* stockage indisponible */ }
  function t(key, vars) {
    var s = (D[lang] && D[lang][key]) || D.fr[key] || key;
    if (vars) for (var k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  }

  // ---------- Outils sûrs (jamais d'HTML venant de la base : tout passe par textContent) ----------
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    for (var a in (attrs || {})) {
      if (a === "text") n.textContent = attrs[a];
      else if (a === "i18n") n.setAttribute("data-i18n", attrs[a]);
      else n.setAttribute(a, attrs[a]);
    }
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function isPlaceholderNumber() { return !/^\d{8,15}$/.test(C.whatsapp) || /^0+$/.test(C.whatsapp); }
  function waLink(message) { return "https://wa.me/" + encodeURIComponent(C.whatsapp) + "?text=" + encodeURIComponent(message); }
  function safeHttps(url) { return typeof url === "string" && /^https:\/\//i.test(url) ? url : ""; }
  function hasDb() { return !!(C.supabaseUrl && C.supabaseCle); }
  function rest(path) {
    var h = { apikey: C.supabaseCle };
    if (C.supabaseCle.indexOf("sb_publishable_") !== 0) h.Authorization = "Bearer " + C.supabaseCle;
    return fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + path, { headers: h })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }

  var SERVICES = [
    { id: "it", items: 5, device: "pc", icon: '<path d="M4 5h16v10H4zM8 19h8M12 15v4"/>' },
    { id: "mt", items: 5, device: "pc", icon: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.3-.7-.7-2.3z"/>' },
    { id: "ph", items: 6, device: "phone", icon: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>' }
  ];
  var CATEGORIES = ["screens", "batteries", "chargers", "audio", "cases", "connectors", "it", "other"];
  function icon(path) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }
  var LOGO = '<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 22V10l7 8 7-8v12" fill="none" stroke="var(--gold)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- Navigation sans rechargement ----------
  var VIEWS = ["home", "services", "boutique", "reparation", "realisations", "a-propos", "contact", "mentions"];
  var NAV = [["home", "nav.home"], ["services", "nav.services"], ["boutique", "nav.shop"], ["realisations", "nav.work"], ["a-propos", "nav.about"], ["contact", "nav.contact"]];
  var current = { view: "home", arg: "" };
  function href(v) { return v === "home" ? "#/" : "#/" + v; }

  function parseHash() {
    var parts = (location.hash || "").replace(/^#\/?/, "").split("/");
    var v = parts[0] || "home";
    if (VIEWS.indexOf(v) < 0) v = "home";
    return { view: v, arg: parts[1] || "" };
  }
  function updateNav() {
    document.querySelectorAll("#main-nav a[data-view]").forEach(function (a) {
      if (a.getAttribute("data-view") === current.view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function updateMeta() {
    document.title = t("seo." + current.view + ".t");
    var m = document.querySelector('meta[name="description"]');
    if (m) m.setAttribute("content", t("seo." + current.view + ".d"));
  }
  function route() {
    current = parseHash();
    VIEWS.forEach(function (v) { var n = document.getElementById("view-" + v); if (n) n.classList.toggle("hidden", v !== current.view); });
    updateNav(); updateMeta();
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent("mdh:route", { detail: current }));
  }
  window.addEventListener("hashchange", route);

  // ---------- En-tête et pied de page ----------
  var keyBound = false;
  function buildHeader() {
    var host = document.getElementById("site-header"); if (!host) return;
    host.textContent = "";
    var links = NAV.map(function (p) { return el("a", { href: href(p[0]), "data-view": p[0], i18n: p[1] }); });
    var nav = el("nav", { id: "main-nav", class: "nav", "aria-label": "Navigation principale" }, links);
    nav.appendChild(el("a", { href: "#/reparation", class: "btn btn-gold nav-cta", i18n: "nav.repair" }));
    var langBtn = el("button", { type: "button", class: "lang-btn", "data-i18n-aria": "lang.aria", i18n: "lang.switch" });
    var burger = el("button", { type: "button", class: "burger", "aria-expanded": "false", "aria-controls": "main-nav", "data-i18n-aria": "nav.menu" });
    burger.innerHTML = "<span></span><span></span><span></span>";
    var brand = el("a", { href: "#/", class: "brand", "aria-label": C.nom });
    brand.innerHTML = LOGO + '<span class="brand-name"></span>';
    brand.querySelector(".brand-name").textContent = C.nom;
    var skip = el("a", { href: "#contenu", class: "skip", i18n: "skip" });
    skip.addEventListener("click", function (e) { e.preventDefault(); var m = document.getElementById("contenu"); if (m) m.focus(); });
    host.appendChild(skip);
    if (isPlaceholderNumber()) host.appendChild(el("div", { class: "notice-bar", role: "status", i18n: "notice.placeholder" }));
    host.appendChild(el("div", { class: "header-bar" }, [el("div", { class: "container header-inner" }, [brand, nav, langBtn, burger])]));

    function closeMenu() { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
    burger.addEventListener("click", function () { var o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", String(o)); });
    nav.addEventListener("click", function (e) { if (e.target.tagName === "A") closeMenu(); });
    brand.addEventListener("click", closeMenu);
    langBtn.addEventListener("click", function () { var l = window.LANGS; setLang(l[(l.indexOf(lang) + 1) % l.length]); });
    if (!keyBound) { keyBound = true; document.addEventListener("keydown", function (e) { if (e.key === "Escape") { var n = document.getElementById("main-nav"), b = document.querySelector(".burger"); if (n) n.classList.remove("open"); if (b) b.setAttribute("aria-expanded", "false"); } }); }
    updateNav();
  }

  function buildFooter() {
    var host = document.getElementById("site-footer"); if (!host) return;
    host.textContent = "";
    var cols = el("div", { class: "container footer-grid" });
    var c1 = el("div"), b = el("div", { class: "brand brand-footer" });
    b.innerHTML = LOGO + '<span class="brand-name"></span>'; b.querySelector(".brand-name").textContent = C.nom;
    c1.appendChild(b); c1.appendChild(el("p", { class: "muted", i18n: "brand.desc" })); c1.appendChild(el("p", { class: "tagline", i18n: "tagline" }));
    cols.appendChild(c1);

    var c2 = el("div"); c2.appendChild(el("h3", { i18n: "footer.links" })); var ul2 = el("ul");
    NAV.forEach(function (p) { ul2.appendChild(el("li", {}, [el("a", { href: href(p[0]), i18n: p[1] })])); });
    c2.appendChild(ul2); cols.appendChild(c2);

    var c3 = el("div"); c3.appendChild(el("h3", { i18n: "footer.services" })); var ul3 = el("ul");
    SERVICES.forEach(function (s) { ul3.appendChild(el("li", {}, [el("a", { href: "#/services", i18n: "svc." + s.id })])); });
    ul3.appendChild(el("li", {}, [el("a", { href: "#/boutique", i18n: "nav.shop" })]));
    ul3.appendChild(el("li", {}, [el("a", { href: "#/reparation", i18n: "nav.repair" })]));
    c3.appendChild(ul3); cols.appendChild(c3);

    var c4 = el("div"); c4.appendChild(el("h3", { i18n: "footer.contact" })); var ul4 = el("ul");
    ul4.appendChild(el("li", {}, [el("a", { href: waLink(t("wa.hello")), "data-wa-hello": "1", target: "_blank", rel: "noopener noreferrer", i18n: "wa.button" })]));
    if (C.telephone) ul4.appendChild(el("li", {}, [el("a", { href: "tel:" + C.telephone.replace(/[^\d+]/g, ""), text: C.telephone })]));
    if (C.email) ul4.appendChild(el("li", {}, [el("a", { href: "mailto:" + C.email, text: C.email })]));
    if (C.ville) ul4.appendChild(el("li", { text: C.ville }));
    if (C.horaires) ul4.appendChild(el("li", { text: C.horaires }));
    var soc = C.reseaux || {};
    Object.keys(soc).forEach(function (k) {
      var u = safeHttps(soc[k]);
      if (u) ul4.appendChild(el("li", {}, [el("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: k.charAt(0).toUpperCase() + k.slice(1) })]));
    });
    c4.appendChild(ul4); cols.appendChild(c4);

    host.appendChild(cols);
    host.appendChild(el("div", { class: "container footer-bottom" }, [el("span", { id: "copyright" }), el("a", { href: "#/mentions", i18n: "footer.legal" })]));
  }

  // ---------- Textes ----------
  function applyI18n(root) {
    var r = root || document;
    r.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = t(n.getAttribute("data-i18n")); });
    r.querySelectorAll("[data-i18n-ph]").forEach(function (n) { n.setAttribute("placeholder", t(n.getAttribute("data-i18n-ph"))); });
    r.querySelectorAll("[data-i18n-aria]").forEach(function (n) { n.setAttribute("aria-label", t(n.getAttribute("data-i18n-aria"))); });
    document.documentElement.lang = lang;
    var cr = document.getElementById("copyright");
    if (cr) cr.textContent = "© " + new Date().getFullYear() + " " + C.nom + ". " + t("footer.rights");
    document.querySelectorAll("[data-wa-hello]").forEach(function (a) { a.href = waLink(t("wa.hello")); });
    updateMeta();
  }
  function setLang(l) {
    lang = l;
    try { localStorage.setItem("mdh_lang", l); } catch (e) { /* ignoré */ }
    applyI18n();
    document.dispatchEvent(new CustomEvent("mdh:lang", { detail: l }));
  }

  // ---------- Réglages saisis dans l'espace administrateur (table site_settings) ----------
  function applySettings(d) {
    if (!d || typeof d !== "object") return;
    function str(k, max) { return typeof d[k] === "string" ? d[k].trim().slice(0, max) : null; }
    var v;
    if ((v = str("whatsapp", 15)) !== null && /^\d{8,15}$/.test(v)) C.whatsapp = v;
    ["telephone", "ville", "adresse", "horaires"].forEach(function (k) { if ((v = str(k, 200)) !== null) C[k] = v; });
    if ((v = str("email", 120)) !== null && (v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) C.email = v;
    C.reseaux = C.reseaux || {};
    ["facebook", "instagram", "tiktok", "youtube"].forEach(function (k) { if ((v = str(k, 200)) !== null && (v === "" || safeHttps(v))) C.reseaux[k] = v; });
    C.histoire = { fr: str("histoire_fr", 2000) || "", en: str("histoire_en", 2000) || "" };
    C.profil = { nom: str("profil_nom", 80) || "", titre: str("profil_titre", 120) || "", photo: safeHttps(str("profil_photo", 600) || ""), bio: { fr: str("profil_bio_fr", 1500) || "", en: str("profil_bio_en", 1500) || "" } };
    C.heroPhoto = safeHttps(str("hero_photo", 600) || "");
  }
  var cachedSettings = "";
  try { cachedSettings = localStorage.getItem("mdh_settings") || ""; if (cachedSettings) applySettings(JSON.parse(cachedSettings)); } catch (e) { cachedSettings = ""; }
  function fetchSettings() {
    if (!hasDb()) return;
    rest("site_settings?select=data&id=eq.1").then(function (rows) {
      var data = rows && rows[0] && rows[0].data, txt = JSON.stringify(data || {});
      if (!data || txt === "{}" || txt === cachedSettings) return;
      try { localStorage.setItem("mdh_settings", txt); } catch (e) { /* ignoré */ }
      cachedSettings = txt; applySettings(data);
      buildHeader(); buildFooter(); applyI18n();
      document.dispatchEvent(new CustomEvent("mdh:settings"));
    }).catch(function () { /* hors ligne : on garde les valeurs déjà connues */ });
  }

  // ---------- Démarrage ----------
  window.MDH = { t: t, el: el, icon: icon, waLink: waLink, safeHttps: safeHttps, rest: rest, hasDb: hasDb, SERVICES: SERVICES, CATEGORIES: CATEGORIES, applyI18n: applyI18n, lang: function () { return lang; }, current: function () { return current; } };
  buildHeader(); buildFooter();
  var started = false;
  function start() {
    if (started) return; started = true;
    applyI18n(); route();
    document.dispatchEvent(new CustomEvent("mdh:ready"));
    fetchSettings(); setInterval(fetchSettings, C.rafraichissementMs || 120000);
  }
  document.addEventListener("DOMContentLoaded", start);
  if (document.readyState === "complete") start();
})();
