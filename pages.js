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

  document.addEventListener("mdh:ready", function () { renderServices(); renderContact(); renderWork(); renderActs(); });
  // Les textes du contenu généré se mettent à jour à chaque changement de langue (applyI18n couvre tout le document).
})();
