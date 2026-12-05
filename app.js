/* MAKOtech — noyau du site : langue, navigation sans rechargement (une seule page),
   barre du haut, en-tête avec menu Services déroulant, pied de page, liens WhatsApp,
   réglages modifiables depuis l'espace administrateur. */
(function () {
  "use strict";
  var C = window.CONFIG, D = window.I18N;

  // ---------- Langue ----------
  var lang = C.langueParDefaut || "fr";
  try { var saved = localStorage.getItem("mdh_lang"); if (saved && D[saved]) lang = saved; } catch (e) { /* stockage indisponible */ }
  function t(key, vars) {
    var s = (D[lang] && D[lang][key]) || D.fr[key] || key;
    if (vars) for (var k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s.split("{nom}").join(C.nom); // le nom du site vient de config.js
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

  // ---------- Icônes (dessins fixes écrits ici, jamais issus de la base) ----------
  var P = {
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 20h20"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    wifi: '<path d="M3 9.5a14 14 0 0 1 18 0M6 13a9.5 9.5 0 0 1 12 0M9 16.5a5 5 0 0 1 6 0"/><circle cx="12" cy="20" r="1.2" fill="currentColor"/>',
    cart: '<path d="M3 4h2l2.4 11h10.2l2-8H6.6"/><circle cx="9" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
    call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    facebook: '<path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2H8v3.5h2.5V21H14v-7.5h2.5l.5-3.5h-3V8.8c0-.5.3-.8.8-.8z"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17" cy="7" r=".9" fill="currentColor"/>',
    tiktok: '<path d="M15.5 3v10.2a4.2 4.2 0 1 1-4.2-4.2M15.5 3c.3 2.4 1.8 4 4.2 4.2"/>',
    youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2l5 2.8-5 2.8z" fill="currentColor"/>',
    whatsapp: '<path d="M3.5 20.5l1.4-4.3A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-.8.8c-.8-.4-1.600-1.200-2-2l.8-.8-1-2z"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.3-.7-.7-2.3z"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
    shield: '<path d="M12 3l8 3v6c0 4.500-3.200 8-8 9-4.800-1-8-4.500-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.500"/><rect x="17" y="14" width="4" height="6" rx="1.500"/><path d="M20 20a4 4 0 0 1-4 2h-2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>'
  };
  function icon(path) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }
  function hydrate(root) { // remplit les <span data-ico="nom"> avec l'icône correspondante
    (root || document).querySelectorAll("[data-ico]").forEach(function (n) { if (!n.firstChild && P[n.getAttribute("data-ico")]) n.innerHTML = icon(P[n.getAttribute("data-ico")]); });
  }
  // Logo : un « M » bleu nuit (couleur du texte) et une virgule dorée
  var MARK = '<svg class="logo-mark" viewBox="0 0 64 40" aria-hidden="true"><path d="M5 35 L16 7 L28 26 L40 7 L51 35" fill="none" stroke="currentColor" stroke-width="7.500" stroke-linejoin="miter" stroke-linecap="butt"/><path d="M21 27 C38 25 52 15 62 4 C55 21 40 32 21 33 Z" fill="var(--gold)"/></svg>';

  var SERVICES = [
    { id: "pc", items: 5, device: "pc", icon: P.laptop },
    { id: "ph", items: 6, device: "phone", icon: P.phone },
    { id: "mt", items: 5, device: "pc", icon: P.gear },
    { id: "net", items: 3, device: "pc", icon: P.wifi },
    { id: "shop", link: "#/boutique", icon: P.cart }
  ];
  var CATEGORIES = ["screens", "batteries", "chargers", "audio", "cases", "connectors", "it", "other"];
  function svcHref(s) { return s.link || "#/services/" + s.id; }

  // ---------- Navigation sans rechargement ----------
  var VIEWS = ["home", "services", "boutique", "reparation", "realisations", "a-propos", "temoignages", "contact", "mentions"];
  var NAV = [["home", "nav.home"], ["services", "nav.services"], ["a-propos", "nav.about"], ["realisations", "nav.work"], ["temoignages", "nav.testi"], ["contact", "nav.contact"]];
  var FOOT_LINKS = [["home", "nav.home"], ["services", "nav.services"], ["boutique", "nav.shop"], ["a-propos", "nav.about"], ["realisations", "nav.work"], ["temoignages", "nav.testi"], ["contact", "nav.contact"]];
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

  // ---------- Logo ----------
  function brand(extra) {
    var a = el("a", { href: "#/", class: "brand" + (extra ? " " + extra : ""), "aria-label": C.nom });
    a.innerHTML = MARK;
    var name = el("span", { class: "brand-name" }), m = /^([A-Z]{2,})([a-z]+)$/.exec(C.nom);
    if (m) { name.appendChild(document.createTextNode(m[1])); name.appendChild(el("span", { class: "brand-accent", text: m[2] })); } else name.textContent = C.nom;
    a.appendChild(el("span", { class: "brand-text" }, [name, el("span", { class: "brand-tag", i18n: "tagline.logo" })]));
    return a;
  }

  // ---------- Réseaux sociaux ----------
  var SOC = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"]];
  function socialLinks(cls) {
    var box = el("span", { class: cls }), any = false;
    SOC.forEach(function (k) {
      var u = safeHttps((C.reseaux || {})[k[0]]); if (!u) return; any = true;
      var a = el("a", { href: u, target: "_blank", rel: "noopener noreferrer", "aria-label": k[1] }); a.innerHTML = icon(P[k[0]]); box.appendChild(a);
    });
    if (!isPlaceholderNumber()) {
      any = true;
      var w = el("a", { href: waLink(t("wa.hello")), "data-wa-hello": "1", target: "_blank", rel: "noopener noreferrer", "aria-label": "WhatsApp" }); w.innerHTML = icon(P.whatsapp); box.appendChild(w);
    }
    return any ? box : null;
  }

  // ---------- Barre du haut, en-tête, menu ----------
  var keyBound = false;
  function buildTopbar() {
    var left = el("span", { class: "tb-left" });
    function item(ic, node) { var s = el("span", { class: "tb-item" }), i = el("span", { class: "tb-ico" }); i.innerHTML = icon(P[ic]); s.appendChild(i); s.appendChild(node); left.appendChild(s); }
    if (C.telephone) item("call", el("a", { href: "tel:" + C.telephone.replace(/[^\d+]/g, ""), text: C.telephone }));
    if (C.email) item("mail", el("a", { href: "mailto:" + C.email, text: C.email }));
    if (C.ville) item("pin", el("span", { text: C.ville }));
    var soc = socialLinks("tb-social");
    if (!left.childNodes.length && !soc) return null;
    return el("div", { class: "topbar" }, [el("div", { class: "container container-wide topbar-inner" }, [left, soc])]);
  }

  function buildHeader() {
    var host = document.getElementById("site-header"); if (!host) return;
    host.textContent = "";
    var skip = el("a", { href: "#contenu", class: "skip", i18n: "skip" });
    skip.addEventListener("click", function (e) { e.preventDefault(); var m = document.getElementById("contenu"); if (m) m.focus(); });
    host.appendChild(skip);
    if (isPlaceholderNumber()) host.appendChild(el("div", { class: "notice-bar", role: "status", i18n: "notice.placeholder" }));
    var tb = buildTopbar(); if (tb) host.appendChild(tb);

    var nav = el("nav", { id: "main-nav", class: "nav", "aria-label": "Navigation principale" });
    NAV.forEach(function (p) {
      if (p[0] !== "services") { nav.appendChild(el("a", { href: href(p[0]), "data-view": p[0], i18n: p[1] })); return; }
      var wrap = el("div", { class: "has-sub" }), tog = el("button", { type: "button", class: "sub-toggle", "aria-expanded": "false", "data-i18n-aria": "nav.services" });
      tog.innerHTML = icon(P.chevron);
      var ul = el("ul", { class: "sub" });
      SERVICES.forEach(function (s) { ul.appendChild(el("li", {}, [el("a", { href: svcHref(s), i18n: "svc." + s.id })])); });
      wrap.appendChild(el("a", { href: href(p[0]), "data-view": p[0], i18n: p[1] })); wrap.appendChild(tog); wrap.appendChild(ul); nav.appendChild(wrap);
      tog.addEventListener("click", function () { var o = wrap.classList.toggle("open"); tog.setAttribute("aria-expanded", String(o)); });
    });
    var cta = el("a", { href: "#/reparation", class: "btn btn-gold btn-pill nav-cta" }, [el("span", { "data-ico": "wrench" }), el("span", { i18n: "nav.repair" })]);
    nav.appendChild(cta);
    var langBtn = el("button", { type: "button", class: "lang-btn", "data-i18n-aria": "lang.aria", i18n: "lang.switch" });
    var burger = el("button", { type: "button", class: "burger", "aria-expanded": "false", "aria-controls": "main-nav", "data-i18n-aria": "nav.menu" });
    burger.innerHTML = "<span></span><span></span><span></span>";
    host.appendChild(el("div", { class: "header-bar" }, [el("div", { class: "container container-wide header-inner" }, [brand(), nav, langBtn, burger])]));
    hydrate(host);

    function closeAll() {
      nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false");
      nav.querySelectorAll(".has-sub.open").forEach(function (w) { w.classList.remove("open"); var b = w.querySelector(".sub-toggle"); if (b) b.setAttribute("aria-expanded", "false"); });
    }
    burger.addEventListener("click", function () { var o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", String(o)); });
    nav.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a"); if (a) { closeAll(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } });
    host.querySelector(".brand").addEventListener("click", closeAll);
    langBtn.addEventListener("click", function () { var l = window.LANGS; setLang(l[(l.indexOf(lang) + 1) % l.length]); });
    if (!keyBound) { keyBound = true; document.addEventListener("keydown", function (e) { if (e.key === "Escape") { var n = document.getElementById("main-nav"); if (n) { n.classList.remove("open"); n.querySelectorAll(".has-sub.open").forEach(function (w) { w.classList.remove("open"); }); } var b = document.querySelector(".burger"); if (b) b.setAttribute("aria-expanded", "false"); } }); }
    updateNav();
  }

  // ---------- Pied de page ----------
  function buildFooter() {
    var host = document.getElementById("site-footer"); if (!host) return;
    host.textContent = "";
    var cols = el("div", { class: "container container-wide footer-grid" });

    var c1 = el("div"); c1.appendChild(brand("brand-footer"));
    c1.appendChild(el("p", { class: "muted f-desc", i18n: "brand.desc" })); c1.appendChild(el("p", { class: "tagline", i18n: "tagline" }));
    cols.appendChild(c1);

    var c2 = el("div"); c2.appendChild(el("h3", { i18n: "footer.links" })); var ul2 = el("ul");
    FOOT_LINKS.forEach(function (p) { ul2.appendChild(el("li", {}, [el("a", { href: href(p[0]), i18n: p[1] })])); });
    c2.appendChild(ul2); cols.appendChild(c2);

    var c3 = el("div"); c3.appendChild(el("h3", { i18n: "footer.contact" })); var ul3 = el("ul", { class: "f-contact" });
    function li(ic, node) { var l = el("li"), i = el("span", { class: "tb-ico" }); i.innerHTML = icon(P[ic]); l.appendChild(i); l.appendChild(node); ul3.appendChild(l); }
    li("whatsapp", el("a", { href: waLink(t("wa.hello")), "data-wa-hello": "1", target: "_blank", rel: "noopener noreferrer", i18n: "wa.button" }));
    if (C.telephone) li("call", el("a", { href: "tel:" + C.telephone.replace(/[^\d+]/g, ""), text: C.telephone }));
    if (C.email) li("mail", el("a", { href: "mailto:" + C.email, text: C.email }));
    if (C.ville) li("pin", el("span", { text: C.ville }));
    if (C.horaires) li("clock", el("span", { text: C.horaires }));
    c3.appendChild(ul3); cols.appendChild(c3);

    var soc = socialLinks("f-social");
    if (soc) { var c4 = el("div"); c4.appendChild(el("h3", { i18n: "footer.follow" })); c4.appendChild(soc); cols.appendChild(c4); }

    host.appendChild(cols);
    host.appendChild(el("div", { class: "container container-wide footer-bottom" }, [el("span", { id: "copyright" }), el("a", { href: "#/mentions", i18n: "footer.legal" })]));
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
  window.MDH = { t: t, el: el, icon: icon, P: P, hydrate: hydrate, waLink: waLink, safeHttps: safeHttps, rest: rest, hasDb: hasDb, SERVICES: SERVICES, svcHref: svcHref, CATEGORIES: CATEGORIES, applyI18n: applyI18n, lang: function () { return lang; }, current: function () { return current; } };
  buildHeader(); buildFooter();
  var started = false;
  function start() {
    if (started) return; started = true;
    hydrate(); applyI18n(); route();
    document.dispatchEvent(new CustomEvent("mdh:ready"));
    fetchSettings(); setInterval(fetchSettings, C.rafraichissementMs || 120000);
  }
  document.addEventListener("DOMContentLoaded", start);
  if (document.readyState === "complete") start();
})();
