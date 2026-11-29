/* MAKODIGITALHUB — code commun : langue, en-tête, pied de page, liens WhatsApp. */
(function () {
  "use strict";
  var C = window.CONFIG, D = window.I18N;

  // ---------- Langue ----------
  var lang = C.langueParDefaut || "fr";
  try {
    var saved = localStorage.getItem("mdh_lang");
    if (saved && D[saved]) lang = saved;
  } catch (e) { /* stockage indisponible : on garde la langue par défaut */ }

  function t(key, vars) {
    var s = (D[lang] && D[lang][key]) || D.fr[key] || key;
    if (vars) for (var k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  }

  // ---------- Outils sûrs ----------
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
  function waLink(message) {
    return "https://wa.me/" + encodeURIComponent(C.whatsapp) + "?text=" + encodeURIComponent(message);
  }
  function safeHttps(url) { return typeof url === "string" && /^https:\/\//i.test(url) ? url : ""; }

  // ---------- Services (données partagées) ----------
  var SERVICES = [
    { id: "it", items: 5, device: "pc",
      icon: '<path d="M4 5h16v10H4zM8 19h8M12 15v4"/>' },
    { id: "mt", items: 5, device: "pc",
      icon: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.3-.7-.7-2.3z"/>' },
    { id: "ph", items: 6, device: "phone",
      icon: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>' }
  ];
  var CATEGORIES = ["screens", "batteries", "chargers", "audio", "cases", "connectors", "it", "other"];

  function icon(path) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }
  var LOGO = '<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 22V10l7 8 7-8v12" fill="none" stroke="var(--gold)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- Navigation ----------
  var PAGES = [
    ["index.html", "nav.home"], ["services.html", "nav.services"], ["boutique.html", "nav.shop"],
    ["realisations.html", "nav.work"], ["a-propos.html", "nav.about"], ["contact.html", "nav.contact"]
  ];
  function currentFile() {
    var f = location.pathname.split("/").pop();
    return f || "index.html";
  }

  function buildHeader() {
    var host = document.getElementById("site-header");
    if (!host) return;
    host.textContent = "";
    var cur = currentFile();
    var links = PAGES.map(function (p) {
      var a = el("a", { href: p[0], i18n: p[1] });
      if (p[0] === cur) a.setAttribute("aria-current", "page");
      return a;
    });
    var nav = el("nav", { id: "main-nav", class: "nav", "aria-label": "Navigation principale" }, links);
    var cta = el("a", { href: "demande-reparation.html", class: "btn btn-gold nav-cta", i18n: "nav.repair" });
    nav.appendChild(cta);
    var langBtn = el("button", { type: "button", class: "lang-btn", id: "lang-btn", "data-i18n-aria": "lang.aria", i18n: "lang.switch" });
    var burger = el("button", { type: "button", class: "burger", id: "burger", "aria-expanded": "false", "aria-controls": "main-nav", "data-i18n-aria": "nav.menu" });
    burger.innerHTML = "<span></span><span></span><span></span>";
    var brand = el("a", { href: "index.html", class: "brand", "aria-label": C.nom });
    brand.innerHTML = LOGO + "<span class=\"brand-name\"></span>";
    brand.querySelector(".brand-name").textContent = C.nom;
    var bar = el("div", { class: "container header-inner" }, [brand, nav, langBtn, burger]);
    var skip = el("a", { href: "#contenu", class: "skip", i18n: "skip" });
    host.appendChild(skip);
    if (isPlaceholderNumber()) host.appendChild(el("div", { class: "notice-bar", role: "status", i18n: "notice.placeholder" }));
    host.appendChild(el("div", { class: "header-bar" }, [bar]));

    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) { if (e.target.tagName === "A") { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
    langBtn.addEventListener("click", function () {
      var langs = window.LANGS, next = langs[(langs.indexOf(lang) + 1) % langs.length];
      setLang(next);
    });
  }

  function buildFooter() {
    var host = document.getElementById("site-footer");
    if (!host) return;
    host.textContent = "";
    var cols = el("div", { class: "container footer-grid" });

    var c1 = el("div");
    var b = el("div", { class: "brand brand-footer" }); b.innerHTML = LOGO + "<span class=\"brand-name\"></span>";
    b.querySelector(".brand-name").textContent = C.nom;
    c1.appendChild(b);
    c1.appendChild(el("p", { class: "muted", i18n: "brand.desc" }));
    c1.appendChild(el("p", { class: "tagline", i18n: "tagline" }));
    cols.appendChild(c1);

    var c2 = el("div"); c2.appendChild(el("h3", { i18n: "footer.links" }));
    var ul2 = el("ul");
    PAGES.forEach(function (p) { ul2.appendChild(el("li", {}, [el("a", { href: p[0], i18n: p[1] })])); });
    c2.appendChild(ul2); cols.appendChild(c2);

    var c3 = el("div"); c3.appendChild(el("h3", { i18n: "footer.services" }));
    var ul3 = el("ul");
    SERVICES.forEach(function (s) { ul3.appendChild(el("li", {}, [el("a", { href: "services.html#" + s.id, i18n: "svc." + s.id })])); });
    ul3.appendChild(el("li", {}, [el("a", { href: "boutique.html", i18n: "nav.shop" })]));
    c3.appendChild(ul3); cols.appendChild(c3);

    var c4 = el("div"); c4.appendChild(el("h3", { i18n: "footer.contact" }));
    var ul4 = el("ul");
    ul4.appendChild(el("li", {}, [el("a", { href: waLink(t("wa.hello")), id: "footer-wa", target: "_blank", rel: "noopener noreferrer", i18n: "wa.button" })]));
    if (C.telephone) ul4.appendChild(el("li", {}, [el("a", { href: "tel:" + C.telephone.replace(/[^\d+]/g, ""), text: C.telephone })]));
    if (C.email) ul4.appendChild(el("li", {}, [el("a", { href: "mailto:" + C.email, text: C.email })]));
    if (C.ville) ul4.appendChild(el("li", { text: C.ville }));
    var soc = C.reseaux || {};
    Object.keys(soc).forEach(function (k) {
      var u = safeHttps(soc[k]);
      if (u) ul4.appendChild(el("li", {}, [el("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: k.charAt(0).toUpperCase() + k.slice(1) })]));
    });
    c4.appendChild(ul4); cols.appendChild(c4);

    var bottom = el("div", { class: "container footer-bottom" }, [
      el("span", { id: "copyright" }),
      el("a", { href: "mentions.html", i18n: "footer.legal" }),
      el("a", { href: "admin.html", class: "muted", text: "Admin", rel: "nofollow" })
    ]);
    host.appendChild(cols); host.appendChild(bottom);
  }

  // ---------- Application des textes ----------
  function applyI18n(root) {
    (root || document).querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = t(n.getAttribute("data-i18n")); });
    (root || document).querySelectorAll("[data-i18n-ph]").forEach(function (n) { n.setAttribute("placeholder", t(n.getAttribute("data-i18n-ph"))); });
    (root || document).querySelectorAll("[data-i18n-aria]").forEach(function (n) { n.setAttribute("aria-label", t(n.getAttribute("data-i18n-aria"))); });
    document.documentElement.lang = lang;
    var cr = document.getElementById("copyright");
    if (cr) cr.textContent = "© " + new Date().getFullYear() + " " + C.nom + ". " + t("footer.rights");
    var fw = document.getElementById("footer-wa");
    if (fw) fw.href = waLink(t("wa.hello"));
    document.querySelectorAll("[data-wa-hello]").forEach(function (a) { a.href = waLink(t("wa.hello")); });
  }

  function setLang(l) {
    lang = l;
    try { localStorage.setItem("mdh_lang", l); } catch (e) { /* ignoré */ }
    applyI18n();
    document.dispatchEvent(new CustomEvent("mdh:lang", { detail: l }));
  }


  // ---------- Réglages modifiables depuis l'espace administrateur ----------
  // Les valeurs de config.js servent de base ; celles saisies dans l'admin (table site_settings) les remplacent.
  var SKEYS = ["whatsapp", "telephone", "email", "ville", "adresse", "horaires", "facebook", "instagram", "tiktok", "youtube", "histoire_fr", "histoire_en"];
  function applySettings(d) {
    if (!d || typeof d !== "object") return;
    function str(k, max) { return typeof d[k] === "string" ? d[k].slice(0, max) : null; }
    var v;
    if ((v = str("whatsapp", 15)) !== null && /^\d{8,15}$/.test(v)) C.whatsapp = v;
    ["telephone", "ville", "adresse", "horaires"].forEach(function (k) { if ((v = str(k, 200)) !== null) C[k] = v; });
    if ((v = str("email", 120)) !== null && (v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) C.email = v;
    C.reseaux = C.reseaux || {};
    ["facebook", "instagram", "tiktok", "youtube"].forEach(function (k) { if ((v = str(k, 200)) !== null && (v === "" || safeHttps(v))) C.reseaux[k] = v; });
    C.histoire = { fr: str("histoire_fr", 2000) || "", en: str("histoire_en", 2000) || "" };
  }
  var cachedSettings = "";
  try { cachedSettings = localStorage.getItem("mdh_settings") || ""; if (cachedSettings) applySettings(JSON.parse(cachedSettings)); } catch (e) { cachedSettings = ""; }
  function fetchSettings() {
    if (!C.supabaseUrl || !C.supabaseCle) return;
    var h = { apikey: C.supabaseCle };
    if (C.supabaseCle.indexOf("sb_publishable_") !== 0) h.Authorization = "Bearer " + C.supabaseCle;
    fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/site_settings?select=data&id=eq.1", { headers: h })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        var data = rows && rows[0] && rows[0].data, txt = JSON.stringify(data || {});
        if (!data || txt === "{}" || txt === cachedSettings) return;
        try { localStorage.setItem("mdh_settings", txt); } catch (e) { /* ignoré */ }
        cachedSettings = txt; applySettings(data);
        buildHeader(); buildFooter(); applyI18n();
        document.dispatchEvent(new CustomEvent("mdh:settings"));
      }).catch(function () { /* hors ligne : on garde les valeurs déjà connues */ });
  }

  // ---------- Démarrage ----------
  window.MDH = { t: t, el: el, icon: icon, waLink: waLink, safeHttps: safeHttps, SERVICES: SERVICES, CATEGORIES: CATEGORIES, applyI18n: applyI18n, lang: function () { return lang; } };
  buildHeader(); buildFooter();
  var started = false;
  function start() {
    if (started) return; started = true;
    applyI18n();
    document.dispatchEvent(new CustomEvent("mdh:ready"));
    fetchSettings();
  }
  document.addEventListener("DOMContentLoaded", start);
  if (document.readyState === "complete") start();
})();
