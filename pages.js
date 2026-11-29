/* MAKODIGITALHUB — contenu propre à chaque page (cartes de services, contact, réalisations). */
(function () {
  "use strict";
  var C = window.CONFIG;
  function $(id) { return document.getElementById(id); }

  function renderServices() {
    var host = $("svc-cards"); if (!host) return;
    host.textContent = "";
    MDH.SERVICES.forEach(function (s) {
      var card = MDH.el("article", { class: "card", id: s.id });
      var ic = MDH.el("div"); ic.innerHTML = MDH.icon(s.icon); card.appendChild(ic);
      card.appendChild(MDH.el("h2", { i18n: "svc." + s.id }));
      card.appendChild(MDH.el("p", { class: "muted", i18n: "svc." + s.id + ".d" }));
      var ul = MDH.el("ul");
      for (var i = 1; i <= s.items; i++) ul.appendChild(MDH.el("li", { i18n: "svc." + s.id + "." + i }));
      card.appendChild(ul);
      card.appendChild(MDH.el("a", { class: "btn btn-blue", href: "demande-reparation.html?service=" + s.id, i18n: "svc.request" }));
      host.appendChild(card);
    });
    MDH.applyI18n(host);
  }

  function renderContact() {
    var host = $("contact-info"); if (!host) return;
    host.textContent = "";
    function item(labelKey, node) {
      var li = MDH.el("li"); li.appendChild(MDH.el("strong", { i18n: labelKey })); li.appendChild(node); host.appendChild(li);
    }
    function txt(v) { return v ? MDH.el("span", { text: v }) : MDH.el("span", { class: "muted", i18n: "contact.tbc" }); }
    item("contact.phone", C.telephone ? MDH.el("a", { href: "tel:" + C.telephone.replace(/[^\d+]/g, ""), text: C.telephone }) : txt(""));
    var wa = MDH.el("a", { class: "btn btn-wa", href: MDH.waLink(MDH.t("wa.hello")), target: "_blank", rel: "noopener noreferrer", "data-wa-hello": "1", i18n: "wa.button" });
    item("contact.phone", wa); host.lastChild.firstChild.textContent = "WhatsApp"; host.lastChild.firstChild.removeAttribute("data-i18n");
    item("contact.email", C.email ? MDH.el("a", { href: "mailto:" + C.email, text: C.email }) : txt(""));
    var city = MDH.el("span"); city.appendChild(txt(C.ville));
    if (C.adresse) {
      city.appendChild(MDH.el("br"));
      city.appendChild(MDH.el("span", { text: C.adresse + " " }));
      city.appendChild(MDH.el("a", { href: "https://www.openstreetmap.org/search?query=" + encodeURIComponent(C.adresse), target: "_blank", rel: "noopener noreferrer", i18n: "contact.map" }));
    }
    item("contact.city", city);
    item("contact.hours", txt(C.horaires));
    var soc = C.reseaux || {}, box = MDH.el("span"), any = false;
    Object.keys(soc).forEach(function (k) {
      var u = MDH.safeHttps(soc[k]); if (!u) return; any = true;
      box.appendChild(MDH.el("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: k.charAt(0).toUpperCase() + k.slice(1) + " " }));
    });
    if (!any) box.appendChild(txt(""));
    item("contact.social", box);
    MDH.applyI18n(host);
  }

  function renderWork() {
    var host = $("work-cats"); if (!host) return;
    ["work.cat1", "work.cat2", "work.cat3"].forEach(function (k) { host.appendChild(MDH.el("span", { class: "chip", i18n: k })); host.appendChild(document.createTextNode(" ")); });
    MDH.applyI18n(host);
  }

  function renderActs() {
    var host = $("act-cards"); if (!host) return;
    [["it", MDH.SERVICES[0].icon, "services.html#it"], ["rep", MDH.SERVICES[1].icon, "services.html#mt"], ["shop", '<path d="M4 7h16l-1.5 11h-13zM9 7a3 3 0 0 1 6 0"/>', "boutique.html"]].forEach(function (a) {
      var card = MDH.el("article", { class: "card" }); var ic = MDH.el("div"); ic.innerHTML = MDH.icon(a[1]); card.appendChild(ic);
      card.appendChild(MDH.el("h3", { i18n: "act." + a[0] + ".t" }));
      card.appendChild(MDH.el("p", { class: "muted", i18n: "act." + a[0] + ".d" }));
      card.appendChild(MDH.el("a", { href: a[2], i18n: "nav." + (a[0] === "shop" ? "shop" : "services") }));
      host.appendChild(card);
    });
    MDH.applyI18n(host);
  }


  // Histoire de l'entreprise (texte saisi dans l'espace administrateur)
  function renderStory() {
    var box = $("story-box"); if (!box) return;
    var h = C.histoire || {}, txt = (MDH.lang() === "en" ? (h.en || h.fr) : (h.fr || h.en)) || "";
    if (!txt.trim()) return; // rien de saisi : on garde le message « à compléter »
    box.textContent = ""; box.removeAttribute("data-i18n"); box.className = "prose";
    txt.split(/\n{2,}/).forEach(function (para) { if (para.trim()) box.appendChild(MDH.el("p", { text: para.trim() })); });
  }

  // Galerie de réalisations (table "realisations" de Supabase)
  var workRows = null;
  function renderWorkGallery() {
    var host = $("work-gallery"); if (!host || !workRows) return;
    host.textContent = "";
    workRows.forEach(function (r) {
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
      host.appendChild(card);
    });
    var empty = $("work-empty"); if (empty) empty.classList.toggle("hidden", workRows.length > 0);
    MDH.applyI18n(host);
  }
  function loadWork() {
    if (!$("work-gallery") || !C.supabaseUrl || !C.supabaseCle) return;
    var h = { apikey: C.supabaseCle };
    if (C.supabaseCle.indexOf("sb_publishable_") !== 0) h.Authorization = "Bearer " + C.supabaseCle;
    fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/realisations?select=*&is_active=eq.true&order=created_at.desc&limit=60", { headers: h })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) { workRows = Array.isArray(rows) ? rows : []; renderWorkGallery(); })
      .catch(function () { /* en cas d'erreur, le message « espace prêt » reste affiché */ });
  }

  document.addEventListener("mdh:ready", function () { renderServices(); renderContact(); renderWork(); renderActs(); renderStory(); loadWork(); });
  document.addEventListener("mdh:settings", function () { renderContact(); renderStory(); });
  document.addEventListener("mdh:lang", function () { renderStory(); });
  // Les textes du contenu généré se mettent à jour à chaque changement de langue (applyI18n couvre tout le document).
})();
