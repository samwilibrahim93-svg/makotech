/* MAKOtech — contenu des pages : services, contact, profil, histoire, réalisations, matériel.
   Tout ce que le propriétaire saisit dans l'espace administrateur est affiché ici, en texte simple (sans HTML). */
(function () {
  "use strict";
  var C = window.CONFIG;
  function $(id) { return document.getElementById(id); }
  function t(k, v) { return MDH.t(k, v); }
  function show(id, yes) { var n = $(id); if (n) n.classList.toggle("hidden", !yes); }

  // ----- Accueil : photo principale (celle de l'admin, sinon l'image par défaut) et nom -----
  function renderHero() {
    var img = $("hero-img"); if (!img) return;
    img.setAttribute("src", C.heroPhoto || "assets/hero-default.jpg");
    img.setAttribute("alt", C.nom);
    var eb = $("hero-eyebrow"); if (eb) eb.textContent = C.nom;
  }

  // ----- Services : cartes de l'accueil (5) et fiches détaillées de la page Services -----
  function renderServices() {
    var host = $("svc-cards"); if (!host) return; host.textContent = "";
    MDH.SERVICES.forEach(function (s) {
      var card = MDH.el("article", { class: "card svc-detail", id: "svc-" + s.id }), ic = MDH.el("div"); ic.innerHTML = MDH.icon(s.icon); card.appendChild(ic);
      card.appendChild(MDH.el("h2", { i18n: "svc." + s.id }));
      card.appendChild(MDH.el("p", { class: "muted", i18n: "svc." + s.id + ".d" }));
      if (s.items) {
        var ul = MDH.el("ul"); for (var i = 1; i <= s.items; i++) ul.appendChild(MDH.el("li", { i18n: "svc." + s.id + "." + i }));
        card.appendChild(ul);
        card.appendChild(MDH.el("a", { class: "btn btn-blue btn-pill", href: "#/reparation/" + s.id, i18n: "svc.request" }));
      } else {
        card.appendChild(MDH.el("a", { class: "btn btn-blue btn-pill", href: MDH.svcHref(s), i18n: "svc.shop.cta" }));
      }
      host.appendChild(card);
    });
    MDH.applyI18n(host);
  }
  function renderActs() {
    var host = $("act-cards"); if (!host) return; host.textContent = "";
    MDH.SERVICES.forEach(function (s) {
      var card = MDH.el("article", { class: "svc-card" }), ic = MDH.el("div", { class: "svc-ico" }); ic.innerHTML = MDH.icon(s.icon); card.appendChild(ic);
      card.appendChild(MDH.el("h3", { i18n: "svc." + s.id }));
      card.appendChild(MDH.el("p", { i18n: "svc." + s.id + ".s" }));
      var a = MDH.el("a", { class: "more-link", href: MDH.svcHref(s) }, [MDH.el("span", { i18n: "svc.more" }), MDH.el("span", { "data-ico": "arrow" })]);
      card.appendChild(a); host.appendChild(card);
    });
    MDH.hydrate(host); MDH.applyI18n(host);
  }
  // Un lien du menu « Services » (#/services/net…) fait défiler jusqu'à la bonne fiche
  document.addEventListener("mdh:route", function (e) {
    var d = e.detail; if (!d || d.view !== "services" || !d.arg) return;
    var n = $("svc-" + d.arg); if (!n) return;
    requestAnimationFrame(function () { n.scrollIntoView({ block: "start" }); n.classList.add("flash"); setTimeout(function () { n.classList.remove("flash"); }, 1800); });
  });

  // ----- Coordonnées (page Contact + bloc « Nous trouver » de l'accueil). Une ligne vide n'est jamais affichée. -----
  function renderContactInto(id) {
    var host = $(id); if (!host) return; host.textContent = "";
    function item(labelKey, node) { var li = MDH.el("li"); li.appendChild(MDH.el("strong", { i18n: labelKey })); li.appendChild(node); host.appendChild(li); }
    item("contact.whatsapp", MDH.el("a", { class: "btn btn-wa", href: MDH.waLink(t("wa.hello")), target: "_blank", rel: "noopener noreferrer", "data-wa-hello": "1", i18n: "wa.button" }));
    if (C.telephone) item("contact.phone", MDH.el("a", { href: "tel:" + C.telephone.replace(/[^\d+]/g, ""), text: C.telephone }));
    if (C.email) item("contact.email", MDH.el("a", { href: "mailto:" + C.email, text: C.email }));
    if (C.ville || C.adresse) {
      var city = MDH.el("span"); if (C.ville) city.appendChild(MDH.el("span", { text: C.ville }));
      if (C.adresse) {
        if (C.ville) city.appendChild(MDH.el("br"));
        city.appendChild(MDH.el("span", { text: C.adresse + " " }));
        city.appendChild(MDH.el("a", { href: "https://www.openstreetmap.org/search?query=" + encodeURIComponent(C.adresse), target: "_blank", rel: "noopener noreferrer", i18n: "contact.map" }));
      }
      item("contact.city", city);
    }
    if (C.horaires) item("contact.hours", MDH.el("span", { text: C.horaires }));
    var soc = C.reseaux || {}, box = MDH.el("span", { class: "social" }), any = false;
    Object.keys(soc).forEach(function (k) {
      var u = MDH.safeHttps(soc[k]); if (!u) return; any = true;
      box.appendChild(MDH.el("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: k.charAt(0).toUpperCase() + k.slice(1) }));
    });
    if (any) item("contact.social", box);
    MDH.applyI18n(host);
  }
  function renderContact() { renderContactInto("contact-info"); renderContactInto("find-info"); }

  // ----- Profil du technicien et histoire (modifiables dans l'admin) -----
  function pick(o) { return (MDH.lang() === "en" ? (o.en || o.fr) : (o.fr || o.en)) || ""; }
  function renderProfile() {
    var p = C.profil || { nom: "", titre: "", photo: "", bio: { fr: "", en: "" } }, bio = pick(p.bio);
    var has = !!(p.nom || p.photo || bio || p.titre);
    ["profile-card", "home-profile"].forEach(function (id) {
      var host = $(id); if (!host) return; host.textContent = ""; if (!has) return;
      var card = MDH.el("div", { class: "profile" });
      if (p.photo) card.appendChild(MDH.el("img", { class: "avatar", src: p.photo, alt: p.nom || C.nom, width: "120", height: "120", loading: "lazy" }));
      else card.appendChild(MDH.el("div", { class: "avatar avatar-ph", "aria-hidden": "true", text: (p.nom || C.nom).charAt(0).toUpperCase() }));
      var txt = MDH.el("div");
      if (p.nom) txt.appendChild(MDH.el("h3", { text: p.nom }));
      if (p.titre) txt.appendChild(MDH.el("p", { class: "tagline", text: p.titre }));
      if (bio) bio.split(/\n{2,}/).forEach(function (para) { if (para.trim()) txt.appendChild(MDH.el("p", { text: para.trim() })); });
      card.appendChild(txt); host.appendChild(card);
    });
    show("profile-section", has); show("home-profile-section", has);
  }
  function renderStory() {
    var box = $("story-box"); if (!box) return; box.textContent = "";
    var txt = pick(C.histoire || { fr: "", en: "" });
    txt.split(/\n{2,}/).forEach(function (para) { if (para.trim()) box.appendChild(MDH.el("p", { text: para.trim() })); });
    show("story-section", !!txt.trim());
  }

  // ----- Réalisations et matériel (lus dans Supabase, mis à jour toutes les 2 minutes) -----
  var work = [], equip = [];
  function workCard(r) {
    var card = MDH.el("article", { class: "card work-card" }), ba = MDH.el("div", { class: "ba" });
    [["before_url", "work.before"], ["after_url", "work.after"]].forEach(function (x) {
      var u = MDH.safeHttps(r[x[0]]); if (!u) return;
      var fig = MDH.el("figure"); fig.appendChild(MDH.el("img", { src: u, alt: String(r.title || ""), loading: "lazy", width: "400", height: "300" }));
      fig.appendChild(MDH.el("figcaption", { i18n: x[1] })); ba.appendChild(fig);
    });
    if (ba.childNodes.length) card.appendChild(ba);
    var cat = { phone: "work.cat1", computer: "work.cat2", technical: "work.cat3" }[r.category];
    if (cat) card.appendChild(MDH.el("span", { class: "chip", i18n: cat }));
    card.appendChild(MDH.el("h3", { text: String(r.title || "").slice(0, 120) }));
    if (r.description) card.appendChild(MDH.el("p", { class: "muted", text: String(r.description).slice(0, 600) }));
    return card;
  }
  function equipCard(r) {
    var card = MDH.el("article", { class: "card equip-card" }), u = MDH.safeHttps(r.image_url);
    if (u) card.appendChild(MDH.el("img", { src: u, alt: String(r.name || ""), loading: "lazy", width: "400", height: "300" }));
    card.appendChild(MDH.el("h3", { text: String(r.name || "").slice(0, 120) }));
    if (r.description) card.appendChild(MDH.el("p", { class: "muted", text: String(r.description).slice(0, 600) }));
    return card;
  }
  // ----- Témoignages : uniquement de vrais avis saisis dans l'espace administrateur -----
  var testi = [];
  function testiCard(r) {
    var card = MDH.el("article", { class: "testi" }), name = String(r.author || "").slice(0, 80), u = MDH.safeHttps(r.photo_url);
    if (u) card.appendChild(MDH.el("img", { class: "avatar-sm", src: u, alt: name, width: "64", height: "64", loading: "lazy" }));
    else card.appendChild(MDH.el("div", { class: "avatar-sm avatar-ph", "aria-hidden": "true", text: (name || "?").charAt(0).toUpperCase() }));
    var body = MDH.el("div", { class: "testi-body" });
    body.appendChild(MDH.el("blockquote", { text: "“" + String(r.content || "").slice(0, 500) + "”" }));
    var who = MDH.el("div", { class: "who" }, [MDH.el("span", { text: name })]), n = Number(r.rating);
    if (n >= 1 && n <= 5) who.appendChild(MDH.el("span", { class: "stars", role: "img", "aria-label": n + " / 5", text: "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n) }));
    body.appendChild(who); card.appendChild(body);
    return card;
  }
  function renderTesti() {
    fill("testi-list", testi, testiCard); fill("home-testi", testi, testiCard, 3);
    show("testi-empty", testi.length === 0); show("home-testi-section", testi.length > 0);
    var g = $("testi-give"); if (g) g.href = MDH.waLink(t("wa.review"));
  }

  function fill(id, rows, builder, max) {
    var host = $(id); if (!host) return; host.textContent = "";
    rows.slice(0, max || rows.length).forEach(function (r) { host.appendChild(builder(r)); });
    MDH.applyI18n(host);
  }
  function renderRows() {
    fill("work-gallery", work, workCard); fill("home-work", work, workCard, 3);
    show("work-empty", work.length === 0); show("home-work-section", work.length > 0);
    fill("equip-gallery", equip, equipCard); fill("home-equip", equip, equipCard, 4);
    show("equip-section", equip.length > 0); show("home-equip-wrap", equip.length > 0);
  }
  function loadRows() {
    if (!MDH.hasDb()) return;
    MDH.rest("realisations?select=*&is_active=eq.true&order=created_at.desc&limit=60").then(function (r) { work = Array.isArray(r) ? r : []; renderRows(); }).catch(function () { /* on garde l'affichage actuel */ });
    MDH.rest("equipment?select=*&is_active=eq.true&order=created_at.desc&limit=60").then(function (r) { equip = Array.isArray(r) ? r : []; renderRows(); }).catch(function () { /* idem */ });
    MDH.rest("testimonials?select=*&is_active=eq.true&order=created_at.desc&limit=60").then(function (r) { testi = Array.isArray(r) ? r : []; renderTesti(); }).catch(function () { /* idem */ });
  }
  function renderChips() {
    var host = $("work-cats"); if (!host || host.childNodes.length) return;
    ["work.cat1", "work.cat2", "work.cat3"].forEach(function (k) { host.appendChild(MDH.el("span", { class: "chip", i18n: k })); host.appendChild(document.createTextNode(" ")); });
    MDH.applyI18n(host);
  }

  function renderAll() { renderHero(); renderServices(); renderActs(); renderContact(); renderProfile(); renderStory(); renderChips(); renderRows(); renderTesti(); }
  document.addEventListener("mdh:ready", function () { renderAll(); loadRows(); setInterval(loadRows, C.rafraichissementMs || 120000); });
  document.addEventListener("mdh:settings", function () { renderHero(); renderContact(); renderProfile(); renderStory(); renderTesti(); });
  document.addEventListener("mdh:lang", function () { renderProfile(); renderStory(); renderTesti(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) loadRows(); });
})();
